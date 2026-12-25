-- Phase 5 strict hardening (lib/auth-guard.ts). Apply after
-- db/mail-schema.sql on the VM with psql (see deploy/DEPLOY.md).
-- The app also creates these tables if missing (ensureHardeningTables),
-- so this file is the reviewed reference DDL. IPs exist only as salted
-- hashes (ipHash); passwords/tokens are never stored here.
-- Rows: authRateAttempt purged after 7 days, authAuditLog after 30 days
-- (scripts/purge-unverified-users.mjs). authFlag rows stay pending until
-- Yash reviews them (scripts/auth-flags.mjs) - no silent bans.

create table if not exists "authRateAttempt" ("id" text not null primary key, "purpose" text not null, "identifier" text not null, "ipHash" text not null, "createdAt" timestamptz default CURRENT_TIMESTAMP not null);

create table if not exists "authAuditLog" ("id" text not null primary key, "event" text not null, "identifier" text, "email" text, "ipHash" text not null, "userId" text, "status" integer, "createdAt" timestamptz default CURRENT_TIMESTAMP not null);

create table if not exists "authFlag" ("id" text not null primary key, "email" text, "username" text, "ipHash" text not null, "score" integer not null, "reasons" text not null, "status" text not null default 'pending', "createdAt" timestamptz default CURRENT_TIMESTAMP not null, "reviewedAt" timestamptz);

create index if not exists "authRateAttempt_purpose_identifier_created_idx" on "authRateAttempt" ("purpose", "identifier", "createdAt");

create index if not exists "authRateAttempt_purpose_ipHash_created_idx" on "authRateAttempt" ("purpose", "ipHash", "createdAt");

create index if not exists "authAuditLog_event_created_idx" on "authAuditLog" ("event", "createdAt");

create index if not exists "authFlag_status_score_idx" on "authFlag" ("status", "score");
