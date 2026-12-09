import bcrypt from 'bcryptjs';
import { and, eq, gt, isNull } from 'drizzle-orm';
import { db } from '../config/database';
import { env } from '../config/env';
import { passwordResetTokens, refreshTokens, users } from '../db/schema';
import { signAccessToken } from '../middleware/auth.middleware';
import { AppError } from '../utils/errors';
import { hashSecret, newSecret } from '../utils/tokens';
import { isResendConfigured, sendPasswordResetEmail } from './email.service';

const RESET_TTL_MS = 30 * 60 * 1000;

export type PublicUser = {
  id: string;
  fullName: string;
  email: string;
  avatarUrl: string | null;
  timezone: string;
  notificationsEnabled: boolean;
  createdAt: Date;
};

function toPublicUser(user: typeof users.$inferSelect): PublicUser {
  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    avatarUrl: user.avatarUrl,
    timezone: user.timezone,
    notificationsEnabled: user.notificationsEnabled,
    createdAt: user.createdAt,
  };
}

async function issueSession(userId: string) {
  const refreshToken = newSecret();
  const expiresAt = new Date(Date.now() + env.jwtRefreshTtlDays * 24 * 60 * 60 * 1000);
  await db.insert(refreshTokens).values({
    userId,
    tokenHash: hashSecret(refreshToken),
    expiresAt,
  });
  return {
    accessToken: signAccessToken(userId),
    refreshToken,
    expiresAt: expiresAt.toISOString(),
  };
}

export async function registerUser(input: { fullName: string; email: string; password: string; timezone?: string }) {
  const email = input.email.toLowerCase();
  const existing = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
  if (existing.length > 0) throw new AppError(409, 'EMAIL_IN_USE', 'An account with that email already exists');
  const passwordHash = await bcrypt.hash(input.password, 12);
  const [user] = await db
    .insert(users)
    .values({
      fullName: input.fullName.trim(),
      email,
      passwordHash,
      timezone: input.timezone?.trim() || 'UTC',
    })
    .returning();
  const session = await issueSession(user.id);
  return { user: toPublicUser(user), ...session };
}

export async function loginUser(input: { email: string; password: string }) {
  const email = input.email.toLowerCase();
  const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);
  if (!user) throw new AppError(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect');
  const matches = await bcrypt.compare(input.password, user.passwordHash);
  if (!matches) throw new AppError(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect');
  const session = await issueSession(user.id);
  return { user: toPublicUser(user), ...session };
}

export async function refreshSession(refreshToken: string) {
  const tokenHash = hashSecret(refreshToken);
  const [existing] = await db
    .select()
    .from(refreshTokens)
    .where(and(eq(refreshTokens.tokenHash, tokenHash), isNull(refreshTokens.revokedAt), gt(refreshTokens.expiresAt, new Date())))
    .limit(1);
  if (!existing) throw new AppError(401, 'UNAUTHORIZED', 'Refresh token is invalid');
  await db.update(refreshTokens).set({ revokedAt: new Date() }).where(eq(refreshTokens.id, existing.id));
  const session = await issueSession(existing.userId);
  const [user] = await db.select().from(users).where(eq(users.id, existing.userId)).limit(1);
  if (!user) throw new AppError(401, 'UNAUTHORIZED', 'Account not found');
  return { user: toPublicUser(user), ...session };
}

export async function logoutSession(refreshToken: string) {
  await db
    .update(refreshTokens)
    .set({ revokedAt: new Date() })
    .where(eq(refreshTokens.tokenHash, hashSecret(refreshToken)));
}

export async function getMe(userId: string) {
  const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  if (!user) throw new AppError(401, 'UNAUTHORIZED', 'Account not found');
  return toPublicUser(user);
}

export async function requestPasswordReset(email: string) {
  if (!isResendConfigured()) {
    throw new AppError(503, 'EMAIL_NOT_CONFIGURED', 'Password reset email is not configured');
  }
  const [user] = await db.select().from(users).where(eq(users.email, email.toLowerCase())).limit(1);
  if (!user) return;
  await db
    .update(passwordResetTokens)
    .set({ usedAt: new Date() })
    .where(and(eq(passwordResetTokens.userId, user.id), isNull(passwordResetTokens.usedAt)));
  const token = newSecret();
  await db.insert(passwordResetTokens).values({
    userId: user.id,
    tokenHash: hashSecret(token),
    expiresAt: new Date(Date.now() + RESET_TTL_MS),
  });
  await sendPasswordResetEmail(user.email, token);
}

export async function resetPassword(token: string, password: string) {
  const [row] = await db
    .select()
    .from(passwordResetTokens)
    .where(
      and(
        eq(passwordResetTokens.tokenHash, hashSecret(token)),
        isNull(passwordResetTokens.usedAt),
        gt(passwordResetTokens.expiresAt, new Date()),
      ),
    )
    .limit(1);
  if (!row) throw new AppError(400, 'INVALID_RESET_TOKEN', 'This reset link is invalid or has expired');
  const passwordHash = await bcrypt.hash(password, 12);
  await db.update(users).set({ passwordHash, updatedAt: new Date() }).where(eq(users.id, row.userId));
  await db.update(passwordResetTokens).set({ usedAt: new Date() }).where(eq(passwordResetTokens.id, row.id));
  await db.update(refreshTokens).set({ revokedAt: new Date() }).where(eq(refreshTokens.userId, row.userId));
}

export { toPublicUser };
