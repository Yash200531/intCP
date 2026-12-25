-- Per-user saved walkthroughs (lib/saved-problems.ts). Apply after
-- db/auth-schema.sql on the VM with psql (see deploy/DEPLOY.md).
-- The app also creates this table if missing on first signed-in
-- save/list request, so this file is the reviewed reference DDL.
-- One row per (user, problem); deleting a user cascades to their saves.

create table if not exists "savedProblem" ("id" text not null primary key, "userId" text not null references "user"("id") on delete cascade, "problemSlug" text not null, "createdAt" timestamptz default CURRENT_TIMESTAMP not null, unique ("userId", "problemSlug"));

create index if not exists "savedProblem_userId_createdAt_idx" on "savedProblem" ("userId", "createdAt");
