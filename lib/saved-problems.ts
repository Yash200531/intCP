import { randomUUID } from "node:crypto";
import { dbPool } from "./db";

/**
 * Per-user saved walkthroughs (server-only).
 *
 * One row per (user, problem slug) in "savedProblem". Slugs are validated
 * against the problem catalog by the API route before they reach this
 * module, and the user id always comes from the verified session — never
 * from the request body — so nobody can save or list for someone else.
 *
 * The table is created if missing on first use (same belt-and-braces
 * pattern as ensureHardeningTables in lib/auth-guard.ts); the reviewed
 * reference DDL is db/saved-problems-schema.sql. The foreign key cascades
 * on user delete, so purging an unverified account removes its saves too.
 */

let ensurePromise: Promise<void> | null = null;

export interface SavedProblemEntry {
  slug: string;
  savedAt: Date;
}

export function ensureSavedTable(): Promise<void> {
  if (!ensurePromise) {
    ensurePromise = (async () => {
      await dbPool.query(
        'create table if not exists "savedProblem" ("id" text not null primary key, "userId" text not null references "user"("id") on delete cascade, "problemSlug" text not null, "createdAt" timestamptz default CURRENT_TIMESTAMP not null, unique ("userId", "problemSlug"))',
      );
      await dbPool.query(
        'create index if not exists "savedProblem_userId_createdAt_idx" on "savedProblem" ("userId", "createdAt")',
      );
    })().catch((error) => {
      ensurePromise = null;
      throw error;
    });
  }
  return ensurePromise;
}

export async function listSavedProblems(
  userId: string,
): Promise<SavedProblemEntry[]> {
  await ensureSavedTable();
  const result = await dbPool.query(
    'select "problemSlug" as slug, "createdAt" as "savedAt" from "savedProblem" where "userId" = $1 order by "createdAt" desc',
    [userId],
  );
  return result.rows as SavedProblemEntry[];
}

export async function setSavedProblem(
  userId: string,
  slug: string,
  saved: boolean,
): Promise<void> {
  await ensureSavedTable();
  if (saved) {
    await dbPool.query(
      'insert into "savedProblem" ("id", "userId", "problemSlug") values ($1, $2, $3) on conflict ("userId", "problemSlug") do nothing',
      [randomUUID(), userId, slug],
    );
  } else {
    await dbPool.query(
      'delete from "savedProblem" where "userId" = $1 and "problemSlug" = $2',
      [userId, slug],
    );
  }
}
