'use server';

import { auth } from '@clerk/nextjs/server';
import { db, ensureTable } from '@/lib/db';

// ─── SM-2 Algorithm Implementation ───────────────────────────────────────────
// Based on the SuperMemo SM-2 algorithm by Piotr Wozniak
// Reference: https://www.supermemo.com/en/archives1990-2015/english/ol/sm2

export interface ReviewResult {
  success: boolean;
  interval?: number;
  repetition?: number;
  easinessFactor?: number;
  nextReviewDate?: string;
  error?: string;
}

export interface ReviewRecord {
  problemId: string;
  repetition: number;
  interval: number;
  easinessFactor: number;
  nextReviewDate: string;
  updatedAt: string;
}

// Ensure the problem_reviews table exists
async function ensureReviewsTable() {
  try {
    await db.execute(`
      CREATE TABLE IF NOT EXISTS problem_reviews (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        problem_id TEXT NOT NULL,
        repetition INTEGER NOT NULL DEFAULT 0,
        interval INTEGER NOT NULL DEFAULT 0,
        easiness_factor REAL NOT NULL DEFAULT 2.5,
        next_review_date TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        UNIQUE(user_id, problem_id)
      )
    `);
  } catch {
    // Table may already exist
  }
}

/**
 * SM-2 Algorithm Core
 * 
 * Calculates the next review interval based on the user's confidence score (0-5):
 * - 0: Complete blackout
 * - 1: Incorrect; remembered upon seeing answer
 * - 2: Incorrect; answer seemed easy to recall
 * - 3: Correct with serious difficulty
 * - 4: Correct after hesitation
 * - 5: Perfect response
 */
function calculateSM2(
  score: number,
  prevRepetition: number,
  prevInterval: number,
  prevEF: number
): { repetition: number; interval: number; easinessFactor: number } {
  let repetition: number;
  let interval: number;
  let easinessFactor: number;

  // Calculate new Easiness Factor (E-Factor)
  // EF' = EF + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02))
  easinessFactor = prevEF + (0.1 - (5 - score) * (0.08 + (5 - score) * 0.02));

  // EF must never drop below 1.3
  if (easinessFactor < 1.3) {
    easinessFactor = 1.3;
  }

  if (score >= 3) {
    // Correct response — advance the schedule
    if (prevRepetition === 0) {
      interval = 1;
    } else if (prevRepetition === 1) {
      interval = 6;
    } else {
      interval = Math.round(prevInterval * easinessFactor);
    }
    repetition = prevRepetition + 1;
  } else {
    // Incorrect response — reset to beginning
    repetition = 0;
    interval = 1;
  }

  return { repetition, interval, easinessFactor };
}

/**
 * Log a review for a problem using the SM-2 algorithm.
 * 
 * @param problemId - The problem slug
 * @param confidenceScore - User's self-assessed score (0-5)
 */
export async function logReview(
  problemId: string,
  confidenceScore: number
): Promise<ReviewResult> {
  const { userId } = await auth();

  if (!userId) {
    return { success: false, error: 'Authentication required' };
  }

  if (confidenceScore < 0 || confidenceScore > 5) {
    return { success: false, error: 'Score must be between 0 and 5' };
  }

  try {
    await ensureTable();
    await ensureReviewsTable();

    // Fetch existing review record
    const existing = await db.execute({
      sql: 'SELECT repetition, interval, easiness_factor FROM problem_reviews WHERE user_id = ? AND problem_id = ? LIMIT 1',
      args: [userId, problemId],
    });

    let prevRepetition = 0;
    let prevInterval = 0;
    let prevEF = 2.5;

    if (existing.rows.length > 0) {
      const row = existing.rows[0] as any;
      prevRepetition = row.repetition;
      prevInterval = row.interval;
      prevEF = row.easiness_factor;
    }

    // Run SM-2 calculation
    const { repetition, interval, easinessFactor } = calculateSM2(
      confidenceScore,
      prevRepetition,
      prevInterval,
      prevEF
    );

    // Calculate next review date
    const now = new Date();
    const nextReview = new Date(now.getTime() + interval * 24 * 60 * 60 * 1000);
    const nextReviewDate = nextReview.toISOString();
    const updatedAt = now.toISOString();

    // Upsert into database
    await db.execute({
      sql: `INSERT INTO problem_reviews (id, user_id, problem_id, repetition, interval, easiness_factor, next_review_date, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(user_id, problem_id)
            DO UPDATE SET repetition = ?, interval = ?, easiness_factor = ?, next_review_date = ?, updated_at = ?`,
      args: [
        crypto.randomUUID(),
        userId,
        problemId,
        repetition,
        interval,
        easinessFactor,
        nextReviewDate,
        updatedAt,
        // ON CONFLICT update values
        repetition,
        interval,
        easinessFactor,
        nextReviewDate,
        updatedAt,
      ],
    });

    console.log(`[SM-2] user=${userId} problem=${problemId} score=${confidenceScore} → rep=${repetition} int=${interval}d ef=${easinessFactor.toFixed(2)}`);

    return {
      success: true,
      interval,
      repetition,
      easinessFactor: Math.round(easinessFactor * 100) / 100,
      nextReviewDate,
    };
  } catch (error: any) {
    console.error('[logReview] Error:', error.message || error);
    return { success: false, error: 'Failed to log review: ' + (error.message || 'Unknown') };
  }
}

/**
 * Get the user's review state for a specific problem.
 */
export async function getReviewState(
  problemId: string
): Promise<ReviewRecord | null> {
  const { userId } = await auth();

  if (!userId) return null;

  try {
    await ensureReviewsTable();
    const result = await db.execute({
      sql: 'SELECT problem_id, repetition, interval, easiness_factor, next_review_date, updated_at FROM problem_reviews WHERE user_id = ? AND problem_id = ? LIMIT 1',
      args: [userId, problemId],
    });

    if (result.rows.length === 0) return null;

    const row = result.rows[0] as any;
    return {
      problemId: row.problem_id,
      repetition: row.repetition,
      interval: row.interval,
      easinessFactor: row.easiness_factor,
      nextReviewDate: row.next_review_date,
      updatedAt: row.updated_at,
    };
  } catch {
    return null;
  }
}

/**
 * Get all problems due for review today for the current user.
 */
export async function getDueReviews(): Promise<ReviewRecord[]> {
  const { userId } = await auth();

  if (!userId) return [];

  try {
    await ensureReviewsTable();
    const now = new Date().toISOString();
    const result = await db.execute({
      sql: 'SELECT problem_id, repetition, interval, easiness_factor, next_review_date, updated_at FROM problem_reviews WHERE user_id = ? AND next_review_date <= ? ORDER BY next_review_date ASC',
      args: [userId, now],
    });

    return result.rows.map((row: any) => ({
      problemId: row.problem_id,
      repetition: row.repetition,
      interval: row.interval,
      easinessFactor: row.easiness_factor,
      nextReviewDate: row.next_review_date,
      updatedAt: row.updated_at,
    }));
  } catch {
    return [];
  }
}
