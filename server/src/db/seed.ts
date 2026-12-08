import { and, eq, isNull } from 'drizzle-orm';
import { db } from '../config/database';
import { categories } from './schema';

export const SYSTEM_CATEGORIES = [
  { name: 'Identity Documents', icon: 'badge', color: '#16A36A' },
  { name: 'Educational Documents', icon: 'graduation-cap', color: '#0F766E' },
  { name: 'Financial Documents', icon: 'wallet', color: '#15803D' },
  { name: 'Medical Documents', icon: 'heart-pulse', color: '#047857' },
  { name: 'Business Documents', icon: 'briefcase', color: '#166534' },
  { name: 'Legal Documents', icon: 'scale', color: '#14532D' },
  { name: 'Personal Documents', icon: 'user', color: '#16A36A' },
  { name: 'Other', icon: 'folder', color: '#758078' },
] as const;

export async function seedSystemCategories(): Promise<void> {
  for (const category of SYSTEM_CATEGORIES) {
    const existing = await db
      .select({ id: categories.id })
      .from(categories)
      .where(and(eq(categories.name, category.name), isNull(categories.userId)))
      .limit(1);
    if (existing.length > 0) continue;
    await db.insert(categories).values({
      name: category.name,
      icon: category.icon,
      color: category.color,
      isSystem: true,
      userId: null,
    });
  }
}
