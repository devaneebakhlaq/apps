import { and, asc, count, desc, eq, gte, ilike, inArray, lte, or, sql, type SQL } from 'drizzle-orm';
import { PDFDocument } from 'pdf-lib';
import { db } from '../config/database';
import { MAX_PDF_PAGES } from '../config/limits';
import { categories, documents, type FieldConfidence, type ImportantDate } from '../db/schema';
import { AppError } from '../utils/errors';
import { assertAllowedDocument } from '../utils/file-signature';
import type { SearchIntent } from './extraction.schema';
import { buildStorageKey, getStorage } from './storage.service';

export type DocumentFilters = {
  q?: string;
  categoryId?: string;
  documentType?: string;
  ownerName?: string;
  issuingAuthority?: string;
  expiryStatus?: 'expired' | 'expiring_soon' | 'valid' | 'any';
  expiringWithinDays?: number;
  issueFrom?: string;
  issueTo?: string;
  page: number;
  pageSize: number;
};

function likePattern(value: string): string {
  return `%${value.replace(/[\\%_]/g, '\\$&')}%`;
}

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function plusDaysIso(days: number): string {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function buildDocumentConditions(userId: string, filters: Omit<DocumentFilters, 'page' | 'pageSize'>): SQL | undefined {
  const conditions: SQL[] = [eq(documents.userId, userId)];
  if (filters.categoryId) conditions.push(eq(documents.categoryId, filters.categoryId));
  if (filters.documentType) conditions.push(ilike(documents.documentType, likePattern(filters.documentType)));
  if (filters.ownerName) conditions.push(ilike(documents.ownerName, likePattern(filters.ownerName)));
  if (filters.issuingAuthority) {
    conditions.push(ilike(documents.issuingAuthority, likePattern(filters.issuingAuthority)));
  }
  if (filters.issueFrom) conditions.push(gte(documents.issueDate, filters.issueFrom));
  if (filters.issueTo) conditions.push(lte(documents.issueDate, filters.issueTo));
  if (filters.expiryStatus === 'expired') {
    conditions.push(sql`${documents.expiryDate} < ${todayIso()}`);
  } else if (filters.expiryStatus === 'expiring_soon') {
    conditions.push(sql`${documents.expiryDate} >= ${todayIso()} AND ${documents.expiryDate} <= ${plusDaysIso(30)}`);
  } else if (filters.expiryStatus === 'valid') {
    conditions.push(sql`${documents.expiryDate} > ${plusDaysIso(30)}`);
  }
  if (filters.expiringWithinDays) {
    conditions.push(
      sql`${documents.expiryDate} >= ${todayIso()} AND ${documents.expiryDate} <= ${plusDaysIso(filters.expiringWithinDays)}`,
    );
  }
  if (filters.q) {
    const pattern = likePattern(filters.q);
    conditions.push(
      or(
        sql`search_vector @@ plainto_tsquery('english', ${filters.q})`,
        ilike(documents.title, pattern),
        ilike(documents.ownerName, pattern),
        ilike(documents.issuingAuthority, pattern),
        ilike(documents.referenceNumber, pattern),
        ilike(documents.documentType, pattern),
      )!,
    );
  }
  return and(...conditions);
}

export async function listDocuments(userId: string, filters: DocumentFilters) {
  const where = buildDocumentConditions(userId, filters);
  const [{ total }] = await db.select({ total: count() }).from(documents).where(where);
  const rows = await db
    .select({
      id: documents.id,
      title: documents.title,
      documentType: documents.documentType,
      categoryId: documents.categoryId,
      categoryName: categories.name,
      fileName: documents.fileName,
      mimeType: documents.mimeType,
      fileSize: documents.fileSize,
      issueDate: documents.issueDate,
      expiryDate: documents.expiryDate,
      issuingAuthority: documents.issuingAuthority,
      ownerName: documents.ownerName,
      processingStatus: documents.processingStatus,
      extractionConfirmed: documents.extractionConfirmed,
      createdAt: documents.createdAt,
    })
    .from(documents)
    .leftJoin(categories, eq(documents.categoryId, categories.id))
    .where(where)
    .orderBy(desc(documents.createdAt))
    .limit(filters.pageSize)
    .offset((filters.page - 1) * filters.pageSize);
  return { data: rows, page: filters.page, pageSize: filters.pageSize, total: Number(total) };
}

export async function documentStats(userId: string) {
  const [row] = await db
    .select({
      total: count(),
      expiringSoon: sql<number>`count(*) filter (where ${documents.expiryDate} >= ${todayIso()} and ${documents.expiryDate} <= ${plusDaysIso(30)})`,
      expired: sql<number>`count(*) filter (where ${documents.expiryDate} < ${todayIso()})`,
    })
    .from(documents)
    .where(eq(documents.userId, userId));
  return {
    total: Number(row?.total ?? 0),
    expiringSoon: Number(row?.expiringSoon ?? 0),
    expired: Number(row?.expired ?? 0),
  };
}

export async function getOwnedDocument(userId: string, documentId: string) {
  const [row] = await db
    .select()
    .from(documents)
    .where(and(eq(documents.id, documentId), eq(documents.userId, userId)))
    .limit(1);
  if (!row) throw new AppError(404, 'NOT_FOUND', 'Document not found');
  return row;
}

async function assertCategoryAccess(userId: string, categoryId: string | null | undefined) {
  if (!categoryId) return;
  const [category] = await db.select().from(categories).where(eq(categories.id, categoryId)).limit(1);
  if (!category || (category.userId && category.userId !== userId)) {
    throw new AppError(400, 'INVALID_CATEGORY', 'Category is not available');
  }
}

export async function saveUploadedFile(input: {
  userId: string;
  fileName: string;
  declaredMime?: string;
  buffer: Buffer;
  categoryId?: string | null;
  title?: string;
}) {
  const checked = assertAllowedDocument({
    fileName: input.fileName,
    declaredMime: input.declaredMime,
    buffer: input.buffer,
  });
  if (checked.mimeType === 'application/pdf') {
    let pageCount = 0;
    try {
      const pdf = await PDFDocument.load(input.buffer, { ignoreEncryption: true });
      pageCount = pdf.getPageCount();
    } catch {
      pageCount = 0;
    }
    if (pageCount > MAX_PDF_PAGES) {
      throw new AppError(
        422,
        'TOO_MANY_PAGES',
        `PDF has ${pageCount} pages. Max ${MAX_PDF_PAGES} pages allowed.`,
      );
    }
  }
  await assertCategoryAccess(input.userId, input.categoryId);
  const documentId = crypto.randomUUID();
  const storageKey = buildStorageKey(input.userId, documentId, checked.extension);
  await getStorage().put(storageKey, input.buffer, checked.mimeType);
  const [created] = await db
    .insert(documents)
    .values({
      id: documentId,
      userId: input.userId,
      categoryId: input.categoryId ?? null,
      title: input.title?.trim() || input.fileName.replace(/\.[^.]+$/, ''),
      fileName: input.fileName,
      mimeType: checked.mimeType,
      fileSize: input.buffer.length,
      storageKey,
      processingStatus: 'uploaded',
    })
    .returning();
  return created;
}

export async function saveScannedPages(input: {
  userId: string;
  title?: string;
  categoryId?: string | null;
  pages: Array<{ fileName: string; declaredMime?: string; buffer: Buffer }>;
}) {
  if (input.pages.length === 0) throw new AppError(400, 'INVALID_FILE', 'Add at least one scanned page');
  const checked = input.pages.map((page) => ({
    ...assertAllowedDocument(page),
    buffer: page.buffer,
  }));
  if (checked.some((page) => page.mimeType === 'application/pdf')) {
    throw new AppError(400, 'INVALID_FILE', 'Scans must be images. Upload PDFs separately.');
  }
  const pdf = await PDFDocument.create();
  for (const page of checked) {
    const image =
      page.mimeType === 'image/png' ? await pdf.embedPng(page.buffer) : await pdf.embedJpg(page.buffer);
    const sheet = pdf.addPage([image.width, image.height]);
    sheet.drawImage(image, { x: 0, y: 0, width: image.width, height: image.height });
  }
  const bytes = Buffer.from(await pdf.save());
  const title = input.title?.trim() || 'Scanned document';
  return saveUploadedFile({
    userId: input.userId,
    fileName: `${title}.pdf`,
    declaredMime: 'application/pdf',
    buffer: bytes,
    categoryId: input.categoryId,
    title,
  });
}

export async function updateDocument(
  userId: string,
  documentId: string,
  patch: {
    title?: string;
    documentType?: string | null;
    categoryId?: string | null;
    issueDate?: string | null;
    expiryDate?: string | null;
    issuingAuthority?: string | null;
    ownerName?: string | null;
    referenceNumber?: string | null;
    notes?: string | null;
    description?: string | null;
    confirmExtraction?: boolean;
  },
) {
  await getOwnedDocument(userId, documentId);
  if (patch.categoryId) await assertCategoryAccess(userId, patch.categoryId);
  const [updated] = await db
    .update(documents)
    .set({
      title: patch.title,
      documentType: patch.documentType,
      categoryId: patch.categoryId,
      issueDate: patch.issueDate,
      expiryDate: patch.expiryDate,
      issuingAuthority: patch.issuingAuthority,
      ownerName: patch.ownerName,
      referenceNumber: patch.referenceNumber,
      notes: patch.notes,
      description: patch.description,
      extractionConfirmed: patch.confirmExtraction ? true : undefined,
      updatedAt: new Date(),
    })
    .where(and(eq(documents.id, documentId), eq(documents.userId, userId)))
    .returning();
  return updated;
}

export async function removeDocument(userId: string, documentId: string) {
  const document = await getOwnedDocument(userId, documentId);
  await db.delete(documents).where(and(eq(documents.id, documentId), eq(documents.userId, userId)));
  await getStorage().delete(document.storageKey).catch(() => undefined);
}

export async function applyExtraction(
  documentId: string,
  extraction: {
    title: string | null;
    documentType: string | null;
    ownerName: string | null;
    issuingAuthority: string | null;
    issueDate: string | null;
    expiryDate: string | null;
    referenceNumber: string | null;
    importantDates: ImportantDate[];
    keyInformation: string[];
    description: string | null;
    extractedText: string | null;
    confidence: FieldConfidence | null;
  },
  summary: string | null,
) {
  await db
    .update(documents)
    .set({
      title: extraction.title ?? undefined,
      documentType: extraction.documentType,
      ownerName: extraction.ownerName,
      issuingAuthority: extraction.issuingAuthority,
      issueDate: extraction.issueDate,
      expiryDate: extraction.expiryDate,
      referenceNumber: extraction.referenceNumber,
      importantDates: extraction.importantDates,
      keyInformation: extraction.keyInformation,
      description: extraction.description,
      extractedText: extraction.extractedText,
      confidence: extraction.confidence,
      aiSummary: summary,
      processingStatus: 'completed',
      processingError: null,
      extractionConfirmed: false,
      updatedAt: new Date(),
    })
    .where(eq(documents.id, documentId));
}

export async function searchWithIntent(userId: string, intent: SearchIntent, page: number, pageSize: number) {
  let categoryId: string | undefined;
  if (intent.categoryName) {
    const [category] = await db
      .select({ id: categories.id })
      .from(categories)
      .where(ilike(categories.name, intent.categoryName))
      .orderBy(asc(categories.isSystem))
      .limit(1);
    categoryId = category?.id;
  }
  return listDocuments(userId, {
    q: intent.keywords ?? undefined,
    categoryId,
    documentType: intent.documentType ?? undefined,
    ownerName: intent.ownerName ?? undefined,
    issuingAuthority: intent.issuingAuthority ?? undefined,
    expiryStatus: intent.expiryStatus ?? 'any',
    expiringWithinDays: intent.expiringWithinDays ?? undefined,
    page,
    pageSize,
  });
}

export async function loadAssistantContext(userId: string, question: string) {
  const matched = await listDocuments(userId, { q: question, page: 1, pageSize: 8, expiryStatus: 'any' });
  const matchedIds = matched.data.map((item) => item.id);

  const selectedIds = [...matchedIds];
  if (selectedIds.length < 8) {
    const recent = await db
      .select({ id: documents.id })
      .from(documents)
      .where(eq(documents.userId, userId))
      .orderBy(asc(documents.expiryDate), desc(documents.createdAt))
      .limit(8);
    for (const row of recent) {
      if (!selectedIds.includes(row.id) && selectedIds.length < 8) {
        selectedIds.push(row.id);
      }
    }
  }

  if (selectedIds.length === 0) return [];

  const rows = await db
    .select({
      id: documents.id,
      title: documents.title,
      documentType: documents.documentType,
      ownerName: documents.ownerName,
      issuingAuthority: documents.issuingAuthority,
      referenceNumber: documents.referenceNumber,
      issueDate: documents.issueDate,
      expiryDate: documents.expiryDate,
      categoryName: categories.name,
      aiSummary: documents.aiSummary,
      description: documents.description,
      keyInformation: documents.keyInformation,
      importantDates: documents.importantDates,
      extractedText: documents.extractedText,
    })
    .from(documents)
    .leftJoin(categories, eq(documents.categoryId, categories.id))
    .where(and(eq(documents.userId, userId), inArray(documents.id, selectedIds)));

  return rows.map((document) => ({
    id: document.id,
    title: document.title,
    documentType: document.documentType,
    ownerName: document.ownerName,
    issuingAuthority: document.issuingAuthority,
    referenceNumber: document.referenceNumber,
    issueDate: document.issueDate,
    expiryDate: document.expiryDate,
    categoryName: document.categoryName,
    aiSummary: document.aiSummary,
    description: document.description,
    keyInformation: document.keyInformation,
    importantDates: document.importantDates,
    extractedTextSnippet: document.extractedText ? document.extractedText.slice(0, 1200) : null,
  }));
}
