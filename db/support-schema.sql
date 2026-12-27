-- Support inbox (lib/inbox.ts): one thread per user conversation with
-- intCP support. A thread optionally carries playground-failure context
-- (truncated error text only - never the user's code) and an open/investigating/resolved
-- status the admin can toggle, plus an owner star rating once resolved. Messages are plain text; userReadAt /
-- adminReadAt drive each side's unread counts.
--
-- Apply after the Better Auth schema on the VM with psql (see
-- deploy/DEPLOY.md), same reviewed path as db/saved-problems-schema.sql.
-- The app also creates these tables if missing on first inbox use
-- (ensureSupportTables in lib/inbox.ts), so applying this SQL first is
-- the reviewed path, not a hard deploy prerequisite. Every statement is
-- idempotent (if not exists), so re-applying is safe.

create table if not exists "supportThread" ("id" text not null primary key, "userId" text not null references "user"("id") on delete cascade, "subject" text not null, "source" text, "failureContext" text, "status" text not null default 'open', "rating" integer, "notifyOnReply" boolean not null default false, "userReadAt" timestamptz, "adminReadAt" timestamptz, "createdAt" timestamptz default CURRENT_TIMESTAMP not null, "updatedAt" timestamptz default CURRENT_TIMESTAMP not null);

create table if not exists "supportMessage" ("id" text not null primary key, "threadId" text not null references "supportThread"("id") on delete cascade, "senderUserId" text references "user"("id") on delete set null, "senderRole" text not null, "body" text not null, "createdAt" timestamptz default CURRENT_TIMESTAMP not null);

create index if not exists "supportThread_userId_updatedAt_idx" on "supportThread" ("userId", "updatedAt");

create index if not exists "supportThread_status_updatedAt_idx" on "supportThread" ("status", "updatedAt");

create index if not exists "supportMessage_threadId_createdAt_idx" on "supportMessage" ("threadId", "createdAt");

create index if not exists "supportMessage_senderUserId_createdAt_idx" on "supportMessage" ("senderUserId", "createdAt");

-- Follow-up: owner star rating (1-5) once resolved, and the investigating
-- status value ('open' | 'investigating' | 'resolved' in "status").
alter table "supportThread" add column if not exists "rating" integer;

-- Follow-up: owner bell opt-in per thread (default off). While on,
-- team reply/resolution copy emails carrying the reply text go to the
-- thread owner; while off no such copy is sent. The generic resolved
-- mail still always goes out on resolve.
alter table "supportThread" add column if not exists "notifyOnReply" boolean not null default false;
