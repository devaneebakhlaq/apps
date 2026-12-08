import { and, asc, desc, eq, isNull, or } from 'drizzle-orm';
import { db } from '../config/database';
import { categories } from '../db/schema';
import { AppError } from '../utils/errors';

export async function listCategories(userId: string) {
  return db
    .select()
    .from(categories)
    .where(or(isNull(categories.userId), eq(categories.userId, userId)))
    .orderBy(desc(categories.isSystem), asc(categories.name));
}

export async function createCategory(userId: string, input: { name: string; icon?: string; color?: string }) {
  const [created] = await db
    .insert(categories)
    .values({
      userId,
      name: input.name.trim(),
      icon: input.icon ?? 'folder',
      color: input.color ?? '#16A36A',
      isSystem: false,
    })
    .returning();
  return created;
}

async function ownedCustomCategory(userId: string, categoryId: string) {
  const [category] = await db
    .select()
    .from(categories)
    .where(and(eq(categories.id, categoryId), eq(categories.userId, userId), eq(categories.isSystem, false)))
    .limit(1);
  if (!category) throw new AppError(404, 'NOT_FOUND', 'Category not found');
  return category;
}

export async function updateCategory(
  userId: string,
  categoryId: string,
  patch: { name?: string; icon?: string; color?: string },
) {
  await ownedCustomCategory(userId, categoryId);
  const [updated] = await db
    .update(categories)
    .set({
      name: patch.name?.trim(),
      icon: patch.icon,
      color: patch.color,
    })
    .where(eq(categories.id, categoryId))
    .returning();
  return updated;
}

export async function deleteCategory(userId: string, categoryId: string) {
  await ownedCustomCategory(userId, categoryId);
  await db.delete(categories).where(eq(categories.id, categoryId));
}
