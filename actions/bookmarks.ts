'use server';

import { auth } from '@clerk/nextjs/server';
import { db, ensureTable } from '@/lib/db';

export interface BookmarkResult {
  success: boolean;
  alreadySaved?: boolean;
  error?: string;
}

export async function saveProblem(problemSlug: string): Promise<BookmarkResult> {
  let userId: string | null = null;
  
  try {
    const authResult = await auth();
    userId = authResult.userId;
    console.log('[saveProblem] auth ok for problem:', problemSlug);
  } catch (authError) {
    console.error('[saveProblem] auth() threw:', authError);
    return { success: false, error: 'Authentication failed' };
  }

  if (!userId) {
    console.error('[saveProblem] user not authenticated');
    return { success: false, error: 'Authentication required' };
  }

  try {
    await ensureTable();
    const id = crypto.randomUUID();
    console.log('[saveProblem] Inserting:', { id, problemSlug });
    await db.execute({
      sql: 'INSERT INTO saved_problems (id, user_id, problem_slug) VALUES (?, ?, ?)',
      args: [id, userId, problemSlug],
    });
    console.log('[saveProblem] Success!');
    return { success: true };
  } catch (error: any) {
    if (error.message?.includes('UNIQUE constraint failed')) {
      console.log('[saveProblem] Already saved');
      return { success: true, alreadySaved: true };
    }
    console.error('[saveProblem] DB error:', error.message || error);
    return { success: false, error: 'Database error: ' + (error.message || 'Unknown') };
  }
}

export async function getSavedProblems(): Promise<string[]> {
  const { userId } = await auth();

  if (!userId) {
    return [];
  }

  try {
    await ensureTable();
    const result = await db.execute({
      sql: 'SELECT problem_slug FROM saved_problems WHERE user_id = ? ORDER BY created_at DESC',
      args: [userId],
    });

    return result.rows.map((row: any) => row.problem_slug as string);
  } catch (error) {
    console.error('Get saved problems error:', error);
    return [];
  }
}

export async function isBookmarked(problemSlug: string): Promise<boolean> {
  const { userId } = await auth();

  if (!userId) return false;

  try {
    await ensureTable();
    const result = await db.execute({
      sql: 'SELECT id FROM saved_problems WHERE user_id = ? AND problem_slug = ? LIMIT 1',
      args: [userId, problemSlug],
    });
    return result.rows.length > 0;
  } catch {
    return false;
  }
}
