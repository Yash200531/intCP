-- Admin panel (lib/admin.ts). Apply after db/auth-schema.sql on the VM
-- with psql (see deploy/DEPLOY.md). The app also creates these tables
-- if missing on first use, so this file is the reviewed reference DDL.
--
-- Access: server env INTCP_ADMIN_EMAILS (comma-separated emails in
-- /opt/intcp/.env only). Unset = panel locked for everyone (fail closed).
-- IP addresses shown in the panel come only from "session"."ipAddress";
-- audit/flag tables here and elsewhere store salted ipHash values only.
-- Deleting a user cascades their sessions/accounts/saves/welcome rows,
-- keeps their block row (userId set null) so the email/username stays
-- blocked, and keeps the adminAuditLog snapshot row.

create table if not exists "adminBlockedUser" ("id" text not null primary key, "userId" text references "user"("id") on delete set null, "email" text not null, "username" text, "reason" text, "createdByEmail" text not null, "createdAt" timestamptz default CURRENT_TIMESTAMP not null);

create unique index if not exists "adminBlockedUser_email_key" on "adminBlockedUser" (lower("email"));

create unique index if not exists "adminBlockedUser_username_key" on "adminBlockedUser" (lower("username")) where "username" is not null;

create table if not exists "adminAuditLog" ("id" text not null primary key, "adminUserId" text, "adminEmail" text not null, "action" text not null, "targetUserId" text, "targetEmail" text, "targetUsername" text, "detail" text, "ipHash" text not null, "createdAt" timestamptz default CURRENT_TIMESTAMP not null);

create table if not exists "newsletterCampaign" ("id" text not null primary key, "subject" text not null, "bodyText" text not null, "audience" text not null default 'verified', "status" text not null default 'draft', "createdByEmail" text not null, "recipientCount" integer not null default 0, "sentCount" integer not null default 0, "failedCount" integer not null default 0, "createdAt" timestamptz default CURRENT_TIMESTAMP not null, "sentAt" timestamptz);

create table if not exists "newsletterRecipient" ("id" text not null primary key, "campaignId" text not null references "newsletterCampaign"("id") on delete cascade, "userId" text references "user"("id") on delete set null, "email" text not null, "status" text not null default 'pending', "errorCode" text, "sentAt" timestamptz, "createdAt" timestamptz default CURRENT_TIMESTAMP not null, unique ("campaignId", "email"));

create table if not exists "cookieBannerSettings" ("id" text not null primary key, "enabled" boolean not null default false, "title" text not null, "message" text not null, "acceptLabel" text not null, "essentialLabel" text not null, "updatedByEmail" text, "updatedAt" timestamptz default CURRENT_TIMESTAMP not null);

create table if not exists "announcementBannerSettings" ("id" text not null primary key, "enabled" boolean not null default true, "welcomeText" text not null, "announcements" text not null default '[]', "updatedByEmail" text, "updatedAt" timestamptz default CURRENT_TIMESTAMP not null);

insert into "announcementBannerSettings" (id, enabled, "welcomeText", announcements) values ('default', true, 'Welcome to intCP — walkthroughs, live Manim animations and collections, built in the open.', '[{"text":"Watch every Manim animation in one place — open Manim","href":"/manim"},{"text":"Run Java in the browser Playground — open Playground","href":"/playground"},{"text":"New walkthroughs drop daily — pick a pattern, follow the dry run, try it yourself.","href":null}]') on conflict (id) do nothing;

create index if not exists "adminAuditLog_createdAt_idx" on "adminAuditLog" ("createdAt");
create index if not exists "newsletterCampaign_createdAt_idx" on "newsletterCampaign" ("createdAt");
