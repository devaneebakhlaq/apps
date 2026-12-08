import { Router } from 'express';
import { z } from 'zod';
import { env } from '../../config/env';
import { authMiddleware } from '../../middleware/auth.middleware';
import { handleUpload, uploadPages, uploadSingle } from '../../middleware/upload.middleware';
import { validate } from '../../middleware/validate.middleware';
import {
  processDocumentById,
  regenerateSummary,
  retryDocumentProcessing,
} from '../../services/document-processing.service';
import {
  documentStats,
  getOwnedDocument,
  listDocuments,
  removeDocument,
  saveScannedPages,
  saveUploadedFile,
  updateDocument,
} from '../../services/document-query.service';
import { getStorage } from '../../services/storage.service';
import type { AuthedRequest } from '../../types/express';
import { AppError } from '../../utils/errors';
import { parsePage, parsePageSize } from '../../utils/pagination';
import { verifyDownloadTicket } from '../../utils/tokens';

const router = Router();

const optionalDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .nullable()
  .optional();

// Serves local storage objects only with a short-lived HMAC-signed token.
router.get(
  '/signed',
  validate(z.object({ query: z.object({ token: z.string().min(10) }) })),
  async (req, res, next) => {
    try {
      const token = String(req.query.token);
      let ticket;
      try {
        ticket = verifyDownloadTicket(token, env.downloadTokenSecret);
      } catch {
        throw new AppError(401, 'INVALID_DOWNLOAD_TOKEN', 'Download link is invalid or expired');
      }
      const bytes = await getStorage().get(ticket.key);
      const safeFileName = ticket.fileName.replace(/["\r\n]/g, '');
      res.setHeader('Content-Type', ticket.mimeType);
      res.setHeader('Content-Disposition', `inline; filename="${safeFileName}"`);
      res.setHeader('Cache-Control', 'private, no-store');
      res.send(bytes);
    } catch (error) {
      next(error);
    }
  },
);

router.use(authMiddleware);

router.get('/stats', async (req, res, next) => {
  try {
    res.json(await documentStats((req as AuthedRequest).user.id));
  } catch (error) {
    next(error);
  }
});

router.get(
  '/',
  validate(
    z.object({
      query: z.object({
        q: z.string().trim().max(200).optional(),
        categoryId: z.string().uuid().optional(),
        documentType: z.string().trim().max(120).optional(),
        ownerName: z.string().trim().max(120).optional(),
        issuingAuthority: z.string().trim().max(160).optional(),
        expiryStatus: z.enum(['expired', 'expiring_soon', 'valid', 'any']).optional(),
        expiringWithinDays: z.coerce.number().int().positive().max(3650).optional(),
        issueFrom: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
        issueTo: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
        page: z.coerce.number().int().positive().optional(),
        pageSize: z.coerce.number().int().positive().max(50).optional(),
      }),
    }),
  ),
  async (req, res, next) => {
    try {
      const q = req.query as Record<string, unknown>;
      const expiringDays =
        q.expiringWithinDays !== undefined ? Number(q.expiringWithinDays) : undefined;
      const result = await listDocuments((req as AuthedRequest).user.id, {
        q: typeof q.q === 'string' && q.q ? q.q : undefined,
        categoryId: typeof q.categoryId === 'string' ? q.categoryId : undefined,
        documentType: typeof q.documentType === 'string' ? q.documentType : undefined,
        ownerName: typeof q.ownerName === 'string' ? q.ownerName : undefined,
        issuingAuthority: typeof q.issuingAuthority === 'string' ? q.issuingAuthority : undefined,
        expiryStatus: q.expiryStatus as 'expired' | 'expiring_soon' | 'valid' | 'any' | undefined,
        expiringWithinDays:
          typeof expiringDays === 'number' && Number.isFinite(expiringDays) && expiringDays > 0
            ? expiringDays
            : undefined,
        issueFrom: typeof q.issueFrom === 'string' ? q.issueFrom : undefined,
        issueTo: typeof q.issueTo === 'string' ? q.issueTo : undefined,
        page: parsePage(q.page),
        pageSize: parsePageSize(q.pageSize),
      });
      res.json(result);
    } catch (error) {
      next(error);
    }
  },
);

router.post(
  '/upload',
  handleUpload(uploadSingle),
  validate(
    z.object({
      body: z.object({
        title: z
          .string()
          .trim()
          .max(160)
          .optional()
          .transform((v) => (v && v.length > 0 ? v : undefined)),
        categoryId: z
          .string()
          .optional()
          .nullable()
          .transform((v) => (v && v.length > 0 && v !== 'null' ? v : null))
          .pipe(z.string().uuid().nullable()),
      }),
    }),
  ),
  async (req, res, next) => {
    try {
      if (!req.file) {
        throw new AppError(400, 'MISSING_FILE', 'Select a PDF, JPG, or PNG file to upload');
      }
      const document = await saveUploadedFile({
        userId: (req as AuthedRequest).user.id,
        fileName: req.file.originalname,
        declaredMime: req.file.mimetype,
        buffer: req.file.buffer,
        categoryId: req.body.categoryId ?? null,
        title: req.body.title,
      });
      res.status(201).json({ document });
    } catch (error) {
      next(error);
    }
  },
);

router.post(
  '/scan',
  handleUpload(uploadPages),
  validate(
    z.object({
      body: z.object({
        title: z
          .string()
          .trim()
          .max(160)
          .optional()
          .transform((v) => (v && v.length > 0 ? v : undefined)),
        categoryId: z
          .string()
          .optional()
          .nullable()
          .transform((v) => (v && v.length > 0 && v !== 'null' ? v : null))
          .pipe(z.string().uuid().nullable()),
      }),
    }),
  ),
  async (req, res, next) => {
    try {
      const files = Array.isArray(req.files) ? req.files : [];
      if (files.length === 0) {
        throw new AppError(400, 'MISSING_FILE', 'Add at least one scanned image page');
      }
      const document = await saveScannedPages({
        userId: (req as AuthedRequest).user.id,
        title: req.body.title,
        categoryId: req.body.categoryId ?? null,
        pages: files.map((file) => ({
          fileName: file.originalname,
          declaredMime: file.mimetype,
          buffer: file.buffer,
        })),
      });
      res.status(201).json({ document });
    } catch (error) {
      next(error);
    }
  },
);

router.get(
  '/:id',
  validate(z.object({ params: z.object({ id: z.string().uuid() }) })),
  async (req, res, next) => {
    try {
      const document = await getOwnedDocument((req as AuthedRequest).user.id, String(req.params.id));
      res.json({ document });
    } catch (error) {
      next(error);
    }
  },
);

router.get(
  '/:id/download',
  validate(z.object({ params: z.object({ id: z.string().uuid() }) })),
  async (req, res, next) => {
    try {
      const document = await getOwnedDocument((req as AuthedRequest).user.id, String(req.params.id));
      const signed = await getStorage().createDownloadUrl({
        key: document.storageKey,
        fileName: document.fileName,
        mimeType: document.mimeType,
      });
      res.json({
        ...signed,
        fileName: document.fileName,
        mimeType: document.mimeType,
      });
    } catch (error) {
      next(error);
    }
  },
);

router.patch(
  '/:id',
  validate(
    z.object({
      params: z.object({ id: z.string().uuid() }),
      body: z.object({
        title: z.string().trim().min(1).max(160).optional(),
        documentType: z.string().trim().max(120).nullable().optional(),
        categoryId: z.string().uuid().nullable().optional(),
        issueDate: optionalDate,
        expiryDate: optionalDate,
        issuingAuthority: z.string().trim().max(160).nullable().optional(),
        ownerName: z.string().trim().max(160).nullable().optional(),
        referenceNumber: z.string().trim().max(120).nullable().optional(),
        notes: z.string().trim().max(5000).nullable().optional(),
        description: z.string().trim().max(2000).nullable().optional(),
        confirmExtraction: z.boolean().optional(),
      }),
    }),
  ),
  async (req, res, next) => {
    try {
      const document = await updateDocument((req as AuthedRequest).user.id, String(req.params.id), req.body);
      res.json({ document });
    } catch (error) {
      next(error);
    }
  },
);

router.delete(
  '/:id',
  validate(z.object({ params: z.object({ id: z.string().uuid() }) })),
  async (req, res, next) => {
    try {
      await removeDocument((req as AuthedRequest).user.id, String(req.params.id));
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  },
);

router.post(
  '/:id/process',
  validate(z.object({ params: z.object({ id: z.string().uuid() }) })),
  async (req, res, next) => {
    try {
      const userId = (req as AuthedRequest).user.id;
      const existing = await getOwnedDocument(userId, String(req.params.id));
      if (existing.processingStatus === 'processing') {
        throw new AppError(409, 'ALREADY_PROCESSING', 'Document is already being processed');
      }
      await processDocumentById(existing.id);
      const updated = await getOwnedDocument(userId, existing.id);
      res.json({ document: updated });
    } catch (error) {
      next(error);
    }
  },
);

router.post(
  '/:id/retry',
  validate(z.object({ params: z.object({ id: z.string().uuid() }) })),
  async (req, res, next) => {
    try {
      const userId = (req as AuthedRequest).user.id;
      const existing = await getOwnedDocument(userId, String(req.params.id));
      if (existing.processingStatus !== 'failed') {
        throw new AppError(409, 'RETRY_NOT_ALLOWED', 'Only failed documents can be retried');
      }
      const result = await retryDocumentProcessing(userId, existing.id);
      res.status(202).json(result);
    } catch (error) {
      next(error);
    }
  },
);

router.post(
  '/:id/summary',
  validate(z.object({ params: z.object({ id: z.string().uuid() }) })),
  async (req, res, next) => {
    try {
      const result = await regenerateSummary((req as AuthedRequest).user.id, String(req.params.id));
      res.json(result);
    } catch (error) {
      next(error);
    }
  },
);

export default router;
