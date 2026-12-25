# Deploying intCP

Production runs at [intcp.online](https://intcp.online) on an Oracle Cloud VM (Ubuntu, app in `/opt/intcp`, served by systemd as `intcp` behind Caddy on ports 80/443; the app itself listens on port 3000 locally).

## Normal deploy: push to main

The canonical deploy is automatic. Pushing to `main` triggers `.github/workflows/deploy.yml`, which:

1. Checks out the repo on an Ubuntu runner with Node 22.
2. Runs `npm ci` and `npm run build`.
3. Packs the source (excluding `.git`, `node_modules`, `.next`, every env file, dumps and old tarballs) and copies it to the VM over SSH (GitHub secret `ORACLE_SSH_KEY`, server `130.210.6.130`). The server-only `/opt/intcp/.env` is never in the tarball, and the deploy also copies it aside and restores it around the extract, so deploys cannot overwrite or delete VM secrets.
4. On the VM: replaces `/opt/intcp` contents (preserving `.env`), chowns them to `www-data`, runs `npm ci` and `npm run build` as `www-data`, restarts the `intcp` systemd service, and verifies `http://localhost:3000/` and `/login` respond. The app binds `127.0.0.1:3000` only (`npm run start`), so port 3000 is reachable solely through local Caddy on 80/443.

So the whole release flow is: pass lint/tsc/build locally, commit, push `main`, watch the Actions run, then verify [intcp.online](https://intcp.online).

The daily LeetCode-count sync (`.github/workflows/sync-leetcode-count.yml`, 09:00 IST) updates the homepage fallback in `app/page.tsx` when the live count changes and dispatches this same deploy workflow.

## Server layout

- `/opt/intcp` — deployed app source and build output
- `/opt/intcp/.env` — production secrets on the server only (e.g. `TINYFISH_API_KEY`). Never commit this file; `.env.local.example` in the repo lists the variable names.
- `deploy/Caddyfile` — Caddy config for intcp.online (HTTPS, security headers)
- `deploy/intcp.service` — systemd unit for the Next.js server
- `deploy/server-setup.sh` — one-time server provisioning (Node, Caddy, service, directories)

## Auth database (Phases 1-2 prep — not live yet)

Roadmap prep only: `docker-compose.yml` (Postgres 16 on `127.0.0.1:5432`, named volume `intcp-postgres-data`), `lib/auth.ts` + `lib/db.ts`, and the `/api/auth/*` catch-all route exist in the repo, but nothing is deployed yet and the database is not running on the VM.

Before first use on the VM:

1. Docker is confirmed on the VM (29.1.3 / Compose 2.40.3, verified 25 Dec 2026) — re-check with `docker --version && docker compose version` if a deploy host ever changes.
2. Generate secrets on the VM only (`openssl rand -hex 24` for the DB password — hex needs no URL-encoding — and `openssl rand -base64 32` for `BETTER_AUTH_SECRET`) and put `POSTGRES_*`, `DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL=https://intcp.online` in `/opt/intcp/.env` (chmod 600, owner `www-data`). Never commit these values. `DATABASE_URL` must point at `127.0.0.1:5432` with the same password. The exact step-by-step order is the Phase 7 checklist below — follow that, not this summary, for the first go-live.
3. Start the database: `docker compose up -d db` (data lives in the Docker volume, never under `/opt/intcp`, so tar-overwrite deploys cannot wipe it).
4. Create the Better Auth tables: `npm run auth:migrate` (generated SQL reference: `db/auth-schema.sql`).
5. Backups: `./deploy/backup-db.sh` (pg_dump -Fc, 14-day retention). Test a restore into a scratch database before relying on it, and copy dumps off the VM.


Mail (Phase 4 — built locally, not deployed yet):
- After `auth:migrate`, apply `db/mail-schema.sql` so the anti mail-bombing guard table `authMailSend` exists (per-email daily cap 3, progressive 60s-doubling cooldown, 5 mails/hour/IP by salted hash).
- Add the SMTP settings to `/opt/intcp/.env` (chmod 600): `SMTP_HOST=smtp.mail.me.com`, `SMTP_PORT=587`, `SMTP_USER=` the Apple ID email the app-specific password belongs to (iCloud SMTP authenticates as the Apple ID account, not the custom-domain From address), `SMTP_PASS=` an iCloud app-specific password for that Apple ID (never the Apple ID password), `SMTP_FROM=no-reply@intcp.online` (the visible sender). Replies to automated mail go to `help@intcp.online`.
- DNS is DONE and verified live (25 Dec 2026): MX `mx01/mx02.mail.icloud.com`, SPF TXT, `apple-domain` TXT, DKIM CNAMEs `sig1/sig2/sig3._domainkey` -> `sigN.dkim.intcp.online.at.icloudmailadmin.com`, and DMARC TXT `_dmarc` = `v=DMARC1; p=none; rua=mailto:help@intcp.online` (monitor only for now). Re-check anytime with `dig +short MX intcp.online` and `dig +short TXT _dmarc.intcp.online`. Tightening DMARC beyond `p=none` comes later, after real auth mail is proven (see the end of the Phase 7 checklist).
- Cleanup: `npm run auth:purge-unverified` (run on the VM with its env present) deletes unverified accounts older than 7 days, mail-guard rows older than 30 days and expired verification rows. Installing it as a daily cron is a deliberate Phase 7 step, not set up yet.

Strict hardening (Phase 5 — built locally, not deployed yet):
- After `db/mail-schema.sql`, apply `db/auth-hardening-schema.sql` (`authRateAttempt`, `authAuditLog`, `authFlag`). The app also creates these tables if missing on first guarded request, but applying the SQL first is the reviewed path. Exact IP+email limits (roadmap): sign-in 5/15min per IP+identifier, sign-up 3/hour per IP, reset/resend 3/hour per IP+email with generic success, reset-complete/change-password 5/15min per IP. Better Auth's built-in burst windows are pinned in `lib/auth.ts` customRules (3/10s credential endpoints, 3/60s mail endpoints). Same pattern for saved walkthroughs: apply `db/saved-problems-schema.sql` (`savedProblem`, per-user saves with cascade on user delete) — the app also creates it if missing on the first signed-in save/list request, so applying the SQL first is the reviewed path, not a hard prerequisite.
- Passwords: 12+ characters, letter + number, bundled common-password rejection (`lib/common-passwords.ts`), must not contain the email name on signup and must differ from the current password on change. Disposable/temp inbox domains are rejected on signup (`lib/disposable-emails.ts`).
- Multi-account flags: signup scoring (IP velocity/burst, plus-tag & gmail-dot aliases, canonical duplicate of an existing account, repeated verification failures) writes pending rows to `authFlag` at score >= 40; score >= 90 pauses further signups from that IP hash. Review queue (owner only, on the VM): `npm run auth:flags` lists pending flags; `npm run auth:flags -- <id>` marks one reviewed. Nothing is silently banned.
- Audit log: `authAuditLog` records signup/sign-in success+failure, reset requests, password resets/changes, verification outcomes and sign-out with the salted IP hash only — never passwords or tokens. The daily purge (`npm run auth:purge-unverified`) now also removes rate rows older than 7 days, audit rows older than 30 days and reviewed flags older than 90 days; pending flags never purge.
- Sessions: cookie cache is disabled, so sign-out and password-change/reset revocations take effect on the next request (no 5-minute lag). Each login mints a fresh session token. Verify cookies after deploy: `curl -sI https://intcp.online/login | grep -i x-frame` should show `DENY` (headers come from `next.config.ts`; Caddy only reverse-proxies).


## Phase 7 — first auth go-live on the VM (one step at a time)

Run these steps in order in the VM terminal, ONE step at a time: run it,
check the expected result, only then move on. Never paste secret values
into chat or git. If a terminal ever prints a secret value, stop and
regenerate (rotate) that secret before continuing. If a step already
shows the expected end state (for example the same env var already
exists), stop and ask before duplicating anything.

Window to know about: between the push (step 9) and the migrations
(steps 13-15) the homepage and walkthroughs stay up, but login/profile
may error because the database is not started yet. Work through steps
9-15 promptly in that window.

1. `docker --version && docker compose version`
   Expect Docker 29.1.3 + Compose 2.40.3 (already confirmed 25 Dec 2026).
2. `ls -l /opt/intcp/.env; sudo grep -c '^TINYFISH_API_KEY=' /opt/intcp/.env`
   Expect the file exists and count `1`. If count is 0, STOP — the
   existing TinyFish key must be located first; never overwrite this file.
3. `sudo cp -a /opt/intcp/.env /root/intcp-env-before-auth.bak && sudo ls -l /root/intcp-env-before-auth.bak`
   Expect the backup file listed. This is the pre-auth restore point.
4. `openssl rand -hex 24`
   Expect 48 hex characters, shown only on the VM. This is the DB
   password — keep the terminal open for step 6; never copy it to chat.
5. `openssl rand -base64 32`
   Expect a long base64 string. This is `BETTER_AUTH_SECRET`, also VM only.
6. `sudo nano /opt/intcp/.env` — append these lines (do NOT delete the
   existing `TINYFISH_API_KEY` line), filling in steps 4-5, then save
   (Ctrl-O, Enter, Ctrl-X):

   ```
   POSTGRES_USER=intcp
   POSTGRES_PASSWORD=<step 4 hex>
   POSTGRES_DB=intcp
   DATABASE_URL=postgres://intcp:<step 4 hex>@127.0.0.1:5432/intcp
   BETTER_AUTH_SECRET=<step 5 base64>
   BETTER_AUTH_URL=https://intcp.online
   ```

7. `sudo chown www-data:www-data /opt/intcp/.env && sudo chmod 600 /opt/intcp/.env && sudo ls -l /opt/intcp/.env`
   Expect owner `www-data` and `-rw-------`.
8. `sudo awk -F= 'NF{print $1}' /opt/intcp/.env`
   Expect only variable NAMES (`TINYFISH_API_KEY`, `POSTGRES_*`,
   `DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`) — no values.
   STOP here. Nothing on the live site has changed yet. The next step
   needs an explicit go-ahead to commit/push.
9. Commit and push `main` (this is the deploy — GitHub Actions ships the
   code, including `docker-compose.yml`, `db/*.sql` and `scripts/`).
   Watch the Actions run finish green. The workflow preserves the VM
   `.env` (excluded from the tarball and copied aside around extract).
10. `ls -l /opt/intcp/docker-compose.yml && ls /opt/intcp/db && ls -l /opt/intcp/.env`
    Expect the compose file, all three SQL files, and `.env` still present.
11. `cd /opt/intcp && sudo docker compose up -d db`
    Expect container `intcp-postgres` started. (`sudo` because only
    root/www-data can read the 600-permission `.env`.)
12. `cd /opt/intcp && sudo docker compose ps`
    Expect `db` healthy. If it says starting, wait ~30s and repeat only
    this step.
13. `cd /opt/intcp && sudo -u www-data HOME=/var/www bash -c 'set -a; . /opt/intcp/.env; set +a; npm run auth:migrate'`
    Expect success with no errors (core Better Auth tables created).
14. `cd /opt/intcp && sudo docker compose exec -T db sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -v ON_ERROR_STOP=1' < db/mail-schema.sql`
    Expect `CREATE TABLE` / `CREATE INDEX` output (authMailSend guard).
15. Same command with `db/auth-hardening-schema.sql` instead of the mail file.
    Expect `CREATE TABLE` / `CREATE INDEX` output (rate/audit/flag tables).
16. In a browser, while signed in with the Apple ID email you will use
    as `SMTP_USER`, create an iCloud app-specific password (Apple ID
    sign-in/security page — never the Apple ID password). iCloud SMTP
    authenticates as that Apple ID account; `no-reply@intcp.online` is
    only the From address. Then on the VM:
    `sudo nano /opt/intcp/.env` — append, save and exit:

    ```
    SMTP_HOST=smtp.mail.me.com
    SMTP_PORT=587
    SMTP_USER=<the Apple ID email from the browser step>
    SMTP_PASS=<the app-specific password from the browser step>
    SMTP_FROM=no-reply@intcp.online
    ```

17. `sudo chown www-data:www-data /opt/intcp/.env && sudo chmod 600 /opt/intcp/.env && sudo cp /opt/intcp/deploy/intcp.service /etc/systemd/system/intcp.service && sudo systemctl daemon-reload && sudo systemctl restart intcp`
    Expect no errors. This installs the updated unit (`EnvironmentFile`
    for `/opt/intcp/.env`); `npm run start` binds `127.0.0.1:3000` only.
18. `sudo systemctl --no-pager status intcp | head -20`
    Expect `active (running)`.
19. `curl -sf http://127.0.0.1:3000/ >/dev/null && echo homepage-ok && curl -s -o /dev/null -w 'profile:%{http_code}\n' http://127.0.0.1:3000/profile && curl -sf http://127.0.0.1:3000/login >/dev/null && echo login-ok`
    Expect `homepage-ok`, `profile:307`, `login-ok`.
20. Port 3000 must be via Caddy only:
    - `sudo ss -tlnp | grep ':3000'` — expect only `127.0.0.1:3000`, never `0.0.0.0:3000`.
    - `sudo iptables -L INPUT -n | grep 3000` — expect no output.
    - Outside check: on a phone with Wi-Fi OFF, open
      `http://130.210.6.130:3000` — expect failure/timeout, while
      `https://intcp.online` loads normally.
21. Backup + restore drill (scratch database only):
    - `cd /opt/intcp && sudo ./deploy/backup-db.sh` — expect `backup written: ... bytes`.
    - `sudo ls -lh /var/backups/intcp/postgres/` — expect one `.dump` file.
    - `cd /opt/intcp && sudo docker compose exec -T db sh -c 'createdb -U "$POSTGRES_USER" intcp_restore_test'` — expect no error.
    - `LATEST=$(sudo ls -t /var/backups/intcp/postgres/intcp-*.dump | head -1); echo "$LATEST"` — note the filename; `$LATEST` only lives in this terminal session.
    - `cd /opt/intcp && sudo docker compose exec -T db sh -c 'pg_restore -U "$POSTGRES_USER" -d intcp_restore_test' < "$LATEST"` — expect no errors.
    - `cd /opt/intcp && sudo docker compose exec -T db sh -c 'dropdb -U "$POSTGRES_USER" intcp_restore_test'` — expect no error.
22. Install the daily cron (once, root crontab — not the ubuntu one):
    - `sudo crontab -l` — expect no intCP lines. If intCP lines already exist, STOP (do not duplicate).
    - `(sudo crontab -l 2>/dev/null; cat /opt/intcp/deploy/intcp-crontab.example) | sudo crontab -`
    - `sudo crontab -l` — expect exactly two intCP lines (purge 03:15, backup 03:30).
23. Smoke-test the exact cron commands by hand:
    - `cd /opt/intcp && sudo -u www-data HOME=/var/www npm run auth:purge-unverified` — expect a counts-only line.
    - `cd /opt/intcp && sudo -u www-data HOME=/var/www npm run auth:flags` — expect `no pending flags` or a flag list, no error.
24. Restart checks:
    - `sudo systemctl restart intcp && curl -sf http://127.0.0.1:3000/ >/dev/null && echo service-restart-ok`
    - `cd /opt/intcp && sudo docker compose restart db && sudo docker compose ps` — expect `db` healthy again (repeat only `ps` if still starting).
    - `curl -s -o /dev/null -w 'profile:%{http_code}\n' http://127.0.0.1:3000/profile` — expect `profile:307` once the DB is back.
25. Real-mail launch test in a browser, with your own email (this is the go/no-go gate — auth is not live until this passes):
    - Sign up at `https://intcp.online/signup` with a strong 12+ character password. Expect `/verify-email` and a verification mail from `no-reply@intcp.online` within minutes (check spam too).
    - Click the verification link. Expect `/profile`, logged in.
    - Sign out, log in again (works), then Forgot password: reset mail arrives, reset completes, login with the new password works.
    - If mail does not arrive: `sudo journalctl -u intcp -n 50 --no-pager` (generic lines only, no tokens) and re-check step 8 shows every `SMTP_*` name. Never paste values anywhere. STOP here and report; do not announce auth as live.
26. `curl -sI https://intcp.online/login | grep -i x-frame`
    Expect `DENY`.

After step 25 passes, auth is live. Later, not launch blockers: copy
backup dumps off the VM on a routine, review flags with
`npm run auth:flags`, and tighten DMARC from `p=none` to quarantine/
reject once several days of real mail are clean. The footer/about
and Let's Talk contact email is `help@intcp.online` (delivery
verified 26 Dec 2026); `no-reply@intcp.online` is the automated
sender only.

The CI build has no server `.env`; `lib/auth.ts` therefore never falls back to a placeholder secret — auth requests only work where the real server env is present.

## Manual fallback: deploy/deploy.ps1

`deploy/deploy.ps1` is a Windows PowerShell alternative that builds locally, optionally commits/pushes, packs the source and deploys over SSH the same way the workflow does. It is not part of CI and needs two environment variables set first:

```powershell
$env:INTCP_SSH_KEY = "C:\path\to\your-ssh-key.key"
$env:INTCP_SERVER  = "ubuntu@your-server-ip"
.\deploy\deploy.ps1
```

Prefer the normal push-to-main flow; keep the script only as a manual fallback.

## Post-deploy verification

- [ ] `https://intcp.online` loads with a valid certificate (Caddy handles TLS).
- [ ] Homepage counts look right (walkthroughs/visualizations from site data; LeetCode count refreshes hourly).
- [ ] A walkthrough page loads with its animation and Further Reading results.
- [ ] `sudo systemctl status intcp` shows active on the VM; `sudo journalctl -u intcp -n 50` has no fresh errors.
- [ ] Security headers present (`curl -sI https://intcp.online | grep -i x-frame` → `DENY`).
- [ ] Guest `https://intcp.online/profile` redirects to `/login?next=%2Fprofile`, and that curl prints `307` on the VM (step 19/24).
- [ ] First real signup verification mail arrived and its link landed on `/profile` (Phase 7 step 25) before auth is announced live.

## Maintenance

- `sudo apt update && sudo apt upgrade -y` monthly on the VM.
- Rotate `TINYFISH_API_KEY` on the server (and nowhere else) if it ever appears outside the server's `.env`.
- Rollback = revert the offending commit on `main` and push; the workflow redeploys the previous version. Never force-push `main`.
