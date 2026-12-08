import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { authMiddleware } from '../../middleware/auth.middleware';
import { validate } from '../../middleware/validate.middleware';
import { chatWithDocuments, listConversations, listMessages } from '../../services/assistant.service';
import { listDocuments, searchWithIntent } from '../../services/document-query.service';
import { interpretSearch } from '../../services/gemini.service';
import type { AuthedRequest } from '../../types/express';
import { isAppError } from '../../utils/errors';
import { parsePage, parsePageSize } from '../../utils/pagination';

const router = Router();
router.use(authMiddleware);

const aiLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
});

router.post(
  '/search',
  aiLimiter,
  validate(
    z.object({
      body: z.object({
        query: z.string().trim().min(1).max(300),
        page: z.coerce.number().int().positive().optional(),
        pageSize: z.coerce.number().int().positive().max(50).optional(),
      }),
    }),
  ),
  async (req, res, next) => {
    try {
      const userId = (req as AuthedRequest).user.id;
      const page = parsePage(req.body.page);
      const pageSize = parsePageSize(req.body.pageSize);
      try {
        const intent = await interpretSearch(req.body.query);
        const results = await searchWithIntent(userId, intent, page, pageSize);
        res.json({ intent, fallback: false, ...results });
      } catch (error) {
        if (isAppError(error) && error.code === 'AI_NOT_CONFIGURED') {
          throw error;
        }
        // Fall back to full-text search when structured query parsing fails.
        const results = await listDocuments(userId, {
          q: req.body.query,
          expiryStatus: 'any',
          page,
          pageSize,
        });
        res.json({ intent: null, fallback: true, ...results });
      }
    } catch (error) {
      next(error);
    }
  },
);

router.post(
  '/chat',
  aiLimiter,
  validate(
    z.object({
      body: z.object({
        message: z.string().trim().min(1).max(2000),
        conversationId: z.string().uuid().optional(),
      }),
    }),
  ),
  async (req, res, next) => {
    try {
      const result = await chatWithDocuments((req as AuthedRequest).user.id, req.body);
      res.json(result);
    } catch (error) {
      next(error);
    }
  },
);

router.get('/conversations', async (req, res, next) => {
  try {
    res.json({ data: await listConversations((req as AuthedRequest).user.id) });
  } catch (error) {
    next(error);
  }
});

router.get(
  '/conversations/:id/messages',
  validate(z.object({ params: z.object({ id: z.string().uuid() }) })),
  async (req, res, next) => {
    try {
      res.json(await listMessages((req as AuthedRequest).user.id, String(req.params.id)));
    } catch (error) {
      next(error);
    }
  },
);

export default router;
