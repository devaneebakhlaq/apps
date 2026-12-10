import { and, eq, lt } from 'drizzle-orm';
import { db } from '../config/database';
import { env } from '../config/env';
import { documents } from '../db/schema';
import { AppError } from '../utils/errors';
import { applyExtraction, getOwnedDocument } from './document-query.service';
import { extractDocument, summarizeDocument } from './gemini.service';
import { createNotification, sendPush } from './notification.service';
import { getStorage } from './storage.service';

const queue: string[] = [];
let running = false;

export function enqueueDocumentProcessing(documentId: string): void {
  if (!queue.includes(documentId)) queue.push(documentId);
  void drainQueue();
}

async function drainQueue(): Promise<void> {
  if (running) return;
  running = true;
  try {
    while (queue.length > 0) {
      const documentId = queue.shift();
      if (!documentId) continue;
      await processDocumentById(documentId);
    }
  } finally {
    running = false;
  }
}

export async function processDocumentById(documentId: string): Promise<void> {
  const [document] = await db.select().from(documents).where(eq(documents.id, documentId)).limit(1);
  if (!document) return;
  if (document.processingStatus === 'processing') return;
  await db
    .update(documents)
    .set({ processingStatus: 'processing', processingError: null, updatedAt: new Date() })
    .where(eq(documents.id, documentId));
  try {
    const buffer = await getStorage().get(document.storageKey);
    const extraction = await extractDocument({ buffer, mimeType: document.mimeType });
    let summary: string | null = null;
    try {
      summary = await summarizeDocument({
        title: extraction.title,
        documentType: extraction.documentType,
        ownerName: extraction.ownerName,
        issuingAuthority: extraction.issuingAuthority,
        issueDate: extraction.issueDate,
        expiryDate: extraction.expiryDate,
        referenceNumber: extraction.referenceNumber,
        keyInformation: extraction.keyInformation,
        description: extraction.description,
      });
    } catch {
      summary = extraction.description;
    }
    await applyExtraction(documentId, extraction, summary);
    const docTitle = extraction.title || document.title;
    try {
      await createNotification({
        userId: document.userId,
        title: 'Document ready',
        message: `"${docTitle}" was scanned and details were extracted.`,
        type: 'processing_complete',
      });
      await sendPush(
        document.userId,
        'Document ready ✓',
        `${docTitle} — details extracted. Tap to review.`,
        { type: 'processing_complete', documentId },
        'processing',
      );
    } catch {
      // Push/notification errors must never fail document extraction
    }
  } catch (error) {
    const message = error instanceof AppError ? error.message : 'Document processing failed';
    await db
      .update(documents)
      .set({
        processingStatus: 'failed',
        processingError: message,
        updatedAt: new Date(),
      })
      .where(eq(documents.id, documentId));
    try {
      await createNotification({
        userId: document.userId,
        title: 'Extraction failed',
        message: `Could not read "${document.title}". Tap to retry.`,
        type: 'processing_failed',
      });
      await sendPush(
        document.userId,
        'Extraction failed',
        `Could not read "${document.title}". Tap to retry.`,
        { type: 'processing_failed', documentId },
        'processing',
      );
    } catch {
      // Ignore notification errors
    }
  }
}

export async function retryDocumentProcessing(userId: string, documentId: string) {
  const document = await getOwnedDocument(userId, documentId);
  if (document.processingStatus !== 'failed' && document.processingStatus !== 'uploaded') {
    throw new AppError(409, 'ALREADY_PROCESSED', 'Only failed or newly uploaded documents can be processed again');
  }
  if (env.isVercel) {
    await processDocumentById(documentId);
  } else {
    enqueueDocumentProcessing(documentId);
  }
  return { status: 'processing' as const };
}

export async function regenerateSummary(userId: string, documentId: string) {
  const document = await getOwnedDocument(userId, documentId);
  const summary = await summarizeDocument({
    title: document.title,
    documentType: document.documentType,
    ownerName: document.ownerName,
    issuingAuthority: document.issuingAuthority,
    issueDate: document.issueDate,
    expiryDate: document.expiryDate,
    referenceNumber: document.referenceNumber,
    keyInformation: document.keyInformation,
    description: document.description,
    extractedText: document.extractedText,
  });
  await db
    .update(documents)
    .set({ aiSummary: summary, updatedAt: new Date() })
    .where(eq(documents.id, documentId));
  return { summary };
}

export async function recoverStuckProcessing(): Promise<void> {
  const cutoff = new Date(Date.now() - 10 * 60 * 1000);
  await db
    .update(documents)
    .set({
      processingStatus: 'failed',
      processingError: 'Processing was interrupted. You can retry.',
      updatedAt: new Date(),
    })
    .where(and(eq(documents.processingStatus, 'processing'), lt(documents.updatedAt, cutoff)));
}
