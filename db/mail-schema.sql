-- Phase 4 auth mail guard (lib/mail.ts). Apply after the Better Auth
-- schema on the VM with psql (see deploy/DEPLOY.md). One row per mail
-- actually reserved for sending; rows are purged after 30 days by
-- scripts/purge-unverified-users.mjs. IPs are stored only as a salted
-- SHA-256 hash (ipHash), never in plain text.

create table if not exists "authMailSend" ("id" text not null primary key, "email" text not null, "purpose" text not null, "ipHash" text not null, "createdAt" timestamptz default CURRENT_TIMESTAMP not null);

create index if not exists "authMailSend_email_purpose_created_idx" on "authMailSend" ("email", "purpose", "createdAt");

create index if not exists "authMailSend_ipHash_created_idx" on "authMailSend" ("ipHash", "createdAt");
