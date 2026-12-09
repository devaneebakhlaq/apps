import bcrypt from 'bcryptjs';
import { eq, sql } from 'drizzle-orm';
import { db } from '../config/database';
import { documents, users } from '../db/schema';
import { AppError } from '../utils/errors';
import { getMe, toPublicUser } from './auth.service';
import { getStorage } from './storage.service';

export async function updateProfile(
  userId: string,
  patch: { fullName?: string; timezone?: string; notificationsEnabled?: boolean; avatarUrl?: string | null },
) {
  const [updated] = await db
    .update(users)
    .set({
      fullName: patch.fullName?.trim(),
      timezone: patch.timezone?.trim(),
      notificationsEnabled: patch.notificationsEnabled,
      avatarUrl: patch.avatarUrl,
      updatedAt: new Date(),
    })
    .where(eq(users.id, userId))
    .returning();
  if (!updated) throw new AppError(404, 'NOT_FOUND', 'Account not found');
  return toPublicUser(updated);
}

export async function changePassword(userId: string, currentPassword: string, newPassword: string) {
  const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  if (!user) throw new AppError(404, 'NOT_FOUND', 'Account not found');
  const matches = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!matches) throw new AppError(400, 'INVALID_PASSWORD', 'Current password is incorrect');
  const passwordHash = await bcrypt.hash(newPassword, 12);
  await db.update(users).set({ passwordHash, updatedAt: new Date() }).where(eq(users.id, userId));
}

export async function storageUsage(userId: string) {
  const [row] = await db
    .select({
      documents: sql<number>`count(*)`,
      bytes: sql<number>`coalesce(sum(${documents.fileSize}), 0)`,
    })
    .from(documents)
    .where(eq(documents.userId, userId));
  return { documents: Number(row?.documents ?? 0), bytes: Number(row?.bytes ?? 0) };
}

export async function deleteAccount(userId: string, password: string) {
  const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  if (!user) throw new AppError(404, 'NOT_FOUND', 'Account not found');
  const matches = await bcrypt.compare(password, user.passwordHash);
  if (!matches) throw new AppError(400, 'INVALID_PASSWORD', 'Password is incorrect');
  const files = await db.select({ storageKey: documents.storageKey }).from(documents).where(eq(documents.userId, userId));
  await db.delete(users).where(eq(users.id, userId));
  const storage = getStorage();
  await Promise.all(files.map((file) => storage.delete(file.storageKey).catch(() => undefined)));
}

export { getMe };
