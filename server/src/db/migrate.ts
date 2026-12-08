import { migrate } from 'drizzle-orm/neon-serverless/migrator';
import path from 'path';
import { pool, db } from '../config/database';
import { seedSystemCategories } from './seed';

async function ensureSearchVector(): Promise<void> {
  await pool.query(`
    ALTER TABLE documents
    ADD COLUMN IF NOT EXISTS search_vector tsvector
    GENERATED ALWAYS AS (
      to_tsvector(
        'english',
        coalesce(title, '') || ' ' ||
        coalesce(document_type, '') || ' ' ||
        coalesce(owner_name, '') || ' ' ||
        coalesce(issuing_authority, '') || ' ' ||
        coalesce(reference_number, '') || ' ' ||
        coalesce(extracted_text, '') || ' ' ||
        coalesce(ai_summary, '') || ' ' ||
        coalesce(description, '')
      )
    ) STORED
  `);
  await pool.query(`
    CREATE INDEX IF NOT EXISTS documents_search_idx ON documents USING GIN (search_vector)
  `);
}

async function main(): Promise<void> {
  const migrationsFolder = path.join(__dirname, '../../drizzle');
  await migrate(db, { migrationsFolder });
  await ensureSearchVector();
  await seedSystemCategories();
  await pool.end();
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : 'Migration failed';
  console.error(message);
  process.exit(1);
});
