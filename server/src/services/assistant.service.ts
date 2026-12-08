import { and, desc, eq } from 'drizzle-orm';
import { db } from '../config/database';
import { aiConversations, aiMessages, notifications } from '../db/schema';
import { AppError } from '../utils/errors';
import { sanitizeDocumentReferences } from '../utils/references';
import { answerFromDocuments, assertGeminiConfigured } from './gemini.service';
import { loadAssistantContext } from './document-query.service';

export async function listNotifications(userId: string) {
  return db
    .select()
    .from(notifications)
    .where(eq(notifications.userId, userId))
    .orderBy(desc(notifications.createdAt))
    .limit(100);
}

export async function markNotificationRead(userId: string, notificationId: string) {
  const [row] = await db
    .update(notifications)
    .set({ isRead: true })
    .where(and(eq(notifications.id, notificationId), eq(notifications.userId, userId)))
    .returning();
  if (!row) throw new AppError(404, 'NOT_FOUND', 'Notification not found');
  return row;
}

export async function chatWithDocuments(userId: string, input: { message: string; conversationId?: string }) {
  assertGeminiConfigured();
  let conversationId = input.conversationId;
  if (conversationId) {
    const [existing] = await db
      .select()
      .from(aiConversations)
      .where(and(eq(aiConversations.id, conversationId), eq(aiConversations.userId, userId)))
      .limit(1);
    if (!existing) throw new AppError(404, 'NOT_FOUND', 'Conversation not found');
  } else {
    const [created] = await db
      .insert(aiConversations)
      .values({ userId, title: input.message.slice(0, 80) })
      .returning();
    conversationId = created.id;
  }

  await db.insert(aiMessages).values({
    conversationId,
    role: 'user',
    content: input.message,
    documentReferences: [],
  });

  const context = await loadAssistantContext(userId, input.message);
  let answer = 'I could not find that in your documents.';
  let documentIds: string[] = [];
  if (context.length > 0) {
    const result = await answerFromDocuments({ question: input.message, documents: context });
    documentIds = sanitizeDocumentReferences(
      context.map((document) => document.id),
      result.documentIds,
    );
    answer = result.answer;
  }

  const [message] = await db
    .insert(aiMessages)
    .values({
      conversationId,
      role: 'assistant',
      content: answer,
      documentReferences: documentIds,
    })
    .returning();

  return { conversationId, message };
}

export async function listConversations(userId: string) {
  return db
    .select()
    .from(aiConversations)
    .where(eq(aiConversations.userId, userId))
    .orderBy(desc(aiConversations.createdAt));
}

export async function listMessages(userId: string, conversationId: string) {
  const [conversation] = await db
    .select()
    .from(aiConversations)
    .where(and(eq(aiConversations.id, conversationId), eq(aiConversations.userId, userId)))
    .limit(1);
  if (!conversation) throw new AppError(404, 'NOT_FOUND', 'Conversation not found');
  const messages = await db
    .select()
    .from(aiMessages)
    .where(eq(aiMessages.conversationId, conversationId))
    .orderBy(aiMessages.createdAt);
  return { conversation, messages };
}
