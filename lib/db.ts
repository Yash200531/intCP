import { createClient } from '@libsql/client';

export const db = createClient({
  url: process.env.TURSO_DATABASE_URL!,
  authToken: process.env.TURSO_AUTH_TOKEN!,
});

// Ensure the saved_problems table exists (runs lazily on first query)
let tableInitialized = false;

export async function ensureTable() {
  if (tableInitialized) return;
  try {
    await db.execute(`
      CREATE TABLE IF NOT EXISTS saved_problems (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        problem_slug TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(user_id, problem_slug)
      )
    `);
    tableInitialized = true;
  } catch (error) {
    // Table might already exist or DB is read-only — safe to continue
    console.error('Table init error (non-fatal):', error);
    tableInitialized = true;
  }
}
