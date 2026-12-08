import { and, asc, eq, lte, sql } from 'drizzle-orm';
import { db } from '../config/database';
import { documents, notifications, reminders, users } from '../db/schema';
import { AppError } from '../utils/errors';
import { reminderInstant, REMINDER_PRESETS, type PresetReminderType } from '../utils/reminder-dates';
import { sendPush } from './notification.service';

export async function listReminders(userId: string, upcomingOnly: boolean) {
  const conditions = [eq(reminders.userId, userId)];
  if (upcomingOnly) {
    conditions.push(eq(reminders.status, 'pending'));
  }
  return db
    .select({
      id: reminders.id,
      documentId: reminders.documentId,
      documentTitle: documents.title,
      reminderDate: reminders.reminderDate,
      reminderType: reminders.reminderType,
      status: reminders.status,
      sentAt: reminders.sentAt,
      expiryDate: documents.expiryDate,
    })
    .from(reminders)
    .innerJoin(documents, eq(reminders.documentId, documents.id))
    .where(and(...conditions))
    .orderBy(asc(reminders.reminderDate));
}

async function ownedDocument(userId: string, documentId: string) {
  const [document] = await db
    .select()
    .from(documents)
    .where(and(eq(documents.id, documentId), eq(documents.userId, userId)))
    .limit(1);
  if (!document) throw new AppError(404, 'NOT_FOUND', 'Document not found');
  return document;
}

export async function createPresetReminders(userId: string, documentId: string, types: PresetReminderType[]) {
  const document = await ownedDocument(userId, documentId);
  if (!document.expiryDate) throw new AppError(400, 'MISSING_EXPIRY', 'Set an expiry date before adding reminders');
  const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  const timezone = user?.timezone ?? 'UTC';
  const created = [];
  for (const type of types) {
    const preset = REMINDER_PRESETS.find((item) => item.type === type);
    if (!preset) continue;
    const reminderDate = reminderInstant({
      expiryDate: document.expiryDate,
      daysBefore: preset.daysBefore,
      timezone,
    });
    const [row] = await db
      .insert(reminders)
      .values({
        userId,
        documentId,
        reminderDate,
        reminderType: type,
        status: 'pending',
      })
      .onConflictDoNothing()
      .returning();
    if (row) created.push(row);
  }
  return created;
}

export async function createCustomReminder(userId: string, documentId: string, reminderDate: Date) {
  await ownedDocument(userId, documentId);
  const [row] = await db
    .insert(reminders)
    .values({
      userId,
      documentId,
      reminderDate,
      reminderType: 'custom',
      status: 'pending',
    })
    .returning();
  return row;
}

export async function updateReminder(userId: string, reminderId: string, reminderDate: Date) {
  const [row] = await db
    .update(reminders)
    .set({ reminderDate, reminderType: 'custom' })
    .where(and(eq(reminders.id, reminderId), eq(reminders.userId, userId), eq(reminders.status, 'pending')))
    .returning();
  if (!row) throw new AppError(404, 'NOT_FOUND', 'Reminder not found');
  return row;
}

export async function deleteReminder(userId: string, reminderId: string) {
  const [row] = await db
    .delete(reminders)
    .where(and(eq(reminders.id, reminderId), eq(reminders.userId, userId)))
    .returning();
  if (!row) throw new AppError(404, 'NOT_FOUND', 'Reminder not found');
}

export async function dispatchDueReminders(): Promise<number> {
  return db.transaction(async (tx) => {
    const lock = await tx.execute(sql`select pg_try_advisory_xact_lock(84215045) as locked`);
    const locked = Boolean((lock.rows[0] as { locked?: boolean } | undefined)?.locked);
    if (!locked) return [] as Array<{ userId: string; message: string }>;
    const due = await tx
      .select({
        id: reminders.id,
        userId: reminders.userId,
        documentId: reminders.documentId,
        title: documents.title,
        expiryDate: documents.expiryDate,
        notificationsEnabled: users.notificationsEnabled,
      })
      .from(reminders)
      .innerJoin(documents, eq(reminders.documentId, documents.id))
      .innerJoin(users, eq(reminders.userId, users.id))
      .where(and(eq(reminders.status, 'pending'), lte(reminders.reminderDate, new Date())));

    const pushes: Array<{ userId: string; message: string }> = [];
    for (const reminder of due) {
      const message = reminder.expiryDate
        ? `${reminder.title} expires on ${reminder.expiryDate}.`
        : `${reminder.title} has a reminder due.`;
      await tx.insert(notifications).values({
        userId: reminder.userId,
        title: 'Document expiry reminder',
        message,
        type: 'expiry',
      });
      await tx
        .update(reminders)
        .set({ status: 'sent', sentAt: new Date() })
        .where(eq(reminders.id, reminder.id));
      if (reminder.notificationsEnabled) pushes.push({ userId: reminder.userId, message });
    }
    return pushes;
  }).then(async (pushes) => {
    for (const push of pushes) {
      await sendPush(push.userId, 'Document expiry reminder', push.message);
    }
    return pushes.length;
  });
}
