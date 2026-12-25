-- One-time welcome mail tracking (lib/mail.ts). Apply after the
-- Better Auth schema on the VM with psql (see deploy/DEPLOY.md).
-- The app also creates this table if missing on first use, so this
-- file is the reviewed reference DDL. One row per welcomed user;
-- the unique userId is what guarantees the welcome is sent once.
-- Deleting a user cascades to their welcome row.

create table if not exists "welcomeMailSend" ("id" text not null primary key, "userId" text not null references "user"("id") on delete cascade, "email" text not null, "createdAt" timestamptz default CURRENT_TIMESTAMP not null, unique ("userId"));
