import { Pool } from '@neondatabase/serverless';
import { drizzle, type NeonDatabase } from 'drizzle-orm/neon-serverless';
import * as schema from './schema';

export type Database = NeonDatabase<typeof schema>;

const globalForDb = globalThis as unknown as {
  neonPool?: Pool;
  drizzleDb?: Database;
};

function getDatabaseUrl(): string {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) {
    throw new Error('DATABASE_URL environment variable is not configured');
  }
  return url;
}

export function getDb(): Database {
  if (globalForDb.drizzleDb) {
    return globalForDb.drizzleDb;
  }

  const pool = new Pool({
    connectionString: getDatabaseUrl(),
    max: 5,
  });

  const db = drizzle(pool, { schema });
  globalForDb.neonPool = pool;
  globalForDb.drizzleDb = db;

  return db;
}

export async function closeDb(): Promise<void> {
  if (globalForDb.neonPool) {
    await globalForDb.neonPool.end();
    globalForDb.neonPool = undefined;
    globalForDb.drizzleDb = undefined;
  }
}
