import { neonConfig, Pool } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-serverless';
import ws from 'ws';
import * as schema from '../db/schema';
import { assertNeonDatabaseUrl, env } from './env';

neonConfig.webSocketConstructor = ws;

function resolveConnectionString(): string {
	const raw = process.env.DATABASE_URL?.trim();

	if (!raw) {
		if (!env.isVercel) {
			throw new Error('Missing required environment variable DATABASE_URL');
		}
		console.error('DATABASE_URL is missing; API is running in degraded mode on Vercel.');
		return 'postgresql://invalid:invalid@127.0.0.1:5432/invalid';
	}

	try {
		assertNeonDatabaseUrl(raw);
		return raw;
	} catch (error) {
		if (!env.isVercel) throw error;
		const message = error instanceof Error ? error.message : 'Invalid DATABASE_URL';
		console.error(`${message}; API is running in degraded mode on Vercel.`);
		return 'postgresql://invalid:invalid@127.0.0.1:5432/invalid';
	}
}

export const pool = new Pool({ connectionString: resolveConnectionString() });

export const db = drizzle(pool, { schema });

export type Database = typeof db;
export type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0];
