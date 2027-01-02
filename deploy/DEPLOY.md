# Deploying intCP

Production runs at [intcp.online](https://intcp.online) on an Oracle Cloud VM (Ubuntu, app in `/opt/intcp`, served by systemd as `intcp` behind Caddy on ports 80/443; the app itself listens on port 3000 locally).

## Normal deploy: push to main

The canonical deploy is automatic. Pushing to `main` triggers `.github/workflows/deploy.yml`, which:

1. Checks out the repo on an Ubuntu runner with Node 22.
2. Runs `npm ci` and `npm run build`.
3. Packs the source (excluding `.git`, `node_modules`, `.next`, every env file, dumps and old tarballs) and copies it to the VM over SSH (GitHub secret `ORACLE_SSH_KEY`, server `130.210.6.130`), together with `deploy/vm-release.sh`. Server secrets live in `/opt/intcp/shared/.env` on the VM only — never in the tarball, never in the repo.
4. On the VM (root-owned `/usr/local/lib/intcp/vm-release.sh`, installed by the workflow from the reviewed repo copy — the home-directory staging copy is deleted after install and never executed): tarball members are validated before extraction (no absolute names, no `..` components, no device/fifo members, no absolute or `..`-escaping link targets) and extraction never preserves tar owners/permissions; the tarball is then extracted to an isolated `releases/<full-sha>.staging` directory and dependencies plus the Next.js build run there as the dedicated unprivileged candidate user `intcp-cand` (never `www-data`) while the active release keeps serving. Candidate validation on `127.0.0.1:3100` is isolated, not just GET-only (Rev2): both the candidate build and the candidate server run as the dedicated `intcp-cand` user (separate from `www-data`, never in its group, clean environment with no production variables inherited). The identity check also refuses any candidate user with sudo rights or membership of `sudo`/`wheel`/`docker`/`lxd`/`adm`/`operator`. `npm ci` and `npm run build` each run as `intcp-cand` inside a **root-managed transient systemd unit/cgroup** (Rev4): root generates the unit name itself (never read from any candidate-writable file), starts it with `systemd-run --remain-after-exit --no-block` (without the pipe options - real systemd 257+ rejects that combination, Rev5; and deliberately WITHOUT `--collect` - Rev6 VM evidence on systemd 259 showed `--collect` unloads a failed unit before its exit status can be read, after which a missing unit reports inactive/dead success defaults) + `KillMode=control-group`, with output routed by systemd itself via `StandardOutput/StandardError=append:<build-log>`, and polls its exit status via `systemctl show` parsed by property name using the real systemd 259 numeric representations (`ExecMainCode=0` while running, `ExecMainCode=1` once exited with `ExecMainStatus` = the exit code; unknown/incomplete/missing-unit statuses always fail closed), capturing the systemd-reported `ControlGroup` **while the unit is running** (it is empty after exit) with a hard poll bound (`BUILD_MAX_POLLS`, ~900s per build command by default; a timeout fails closed), and after the command exits stops the unit from root, resets its failed state (`reset-failed`) and positively verifies removal (exact `LoadState=not-found` from a successful show with rc=0, plus cgroup `cgroup.procs` readable-empty or the cgroup dir gone; empty/other LoadState, show communication failures and missing/unreadable cgroup data fail closed - Rev7); any background child still in the cgroup is terminated by that unit stop, failing closed if the cgroup cannot be emptied, so no build child can survive into finalization or cleanup. The candidate gets a restricted env file (`root:intcp-cand` mode `0640`, ephemeral `BETTER_AUTH_SECRET`, no SMTP credentials, mail discarded via loopback capture, no production secrets) and a **separate disposable PostgreSQL instance** with independently generated credentials that exists only for the validation run — production database credentials are never reused, and there is no database-override setting (one would be refused). On the VM docker path the container's `POSTGRES_USER` is a separate bootstrap superuser used only for initialisation; it creates a restricted candidate application role (`NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS`, random password from the same run, never the bootstrap password) that owns only the disposable database, with `PUBLIC` connect revoked on the disposable, maintenance and template databases inside that instance. The candidate cache is disposable and bind-mounted over the production cache path inside the candidate's namespace, so candidate cache writes never touch the production cache. The candidate systemd unit also makes both production env files, deploy state, backups and privileged scripts inaccessible and hides other users' `/proc` entries (`ProtectProc=invisible`). Cleanup (process/unit, env file, per-run dirs, disposable DB instance) is verified and loud: any cleanup failure fails the run even if the HTTP checks passed. So validation cannot write production data, read production secrets, or send mail. After validation the staging directory is finalized **immutable** — root-owned, dirs `0555`, files `0444`/`0555`, with a `.release-complete` marker carrying the commit SHA and commit time — then renamed to `releases/<full-sha>`. Switching flips the `current` symlink atomically (root-owned layout: `/opt/intcp`, `releases/`, `shared/`, the deploy lock and state files are all root-owned, so neither `www-data` nor the candidate user can replace the pointer, state, or scripts), restarts `intcp`, waits for readiness, and verifies loopback, **running-process identity** (`/proc/<pid>/cwd` must resolve to the intended release — health 200 alone is not proof), and canonical checks. Canonical checks force IPv4 (`curl -4`): for an established release, a connectivity-only failure (no HTTP response at all) after loopback + running identity already passed is logged as **unverified-network** and does not by itself cause a rollback, while a definite HTTP non-200 canonical response still does. For the **first** activation, VM-local unverified-network is not enough to declare the migration healthy (Rev4): the new release keeps serving with loopback + identity verified, but no last-known-good is recorded and the run exits pending (`FIRST ACTIVATION PENDING EXTERNAL CANONICAL VERIFICATION`) until `https://intcp.online/api/health` and `https://intcp.online/` verify successfully from **outside** the VM and the operator reruns `--activate-only` with `INTCP_EXTERNAL_CANONICAL_VERIFIED=1`. On any other failure it automatically switches back to the recorded previous release and re-verifies loopback + identity + canonical recovery. If there is no previous release at all (first-ever activation), there is nothing to roll back to and no last-known-good is claimed: on **any** activation failure — including pre-switch failures such as candidate startup/validation or runtime-cache checks, which can happen after the new unit was installed — the deployer instead restores and verifies the legacy in-place tree with the preserved legacy systemd unit (copied aside during migration preparation) and the production env file. `deploy-state.env` (in `shared/`) explicitly records current / previous / last-known-good SHAs after every verified activation; retention keeps those three by identity. Activation of an older commit over a newer active release is refused (superseded-run protection; intentional rollback needs `INTCP_ALLOW_ROLLBACK=1`), and a root-owned `/opt/intcp/.deploy-freeze` file refuses deploys by the new workflow/script during the migration window — the legacy tar-overwrite workflow ignores this file, so the migration must also disable that workflow on GitHub and verify no runs are active or queued (see "D1 migration race prevention" below). The app binds `127.0.0.1:3000` only (`npm run start`), reachable through the Cloudflare Tunnel (80/443 stay closed at the host and OCI layers). Manual modes on the VM: `--prepare-only` (build/validate/finalize, no switch, no restart), `--activate-only`, `--retention-dry-run`. Rollback at any time: flip `current` back to the previous release directory (or re-activate it with `INTCP_ALLOW_ROLLBACK=1`), restart `intcp`, and re-verify loopback + canonical.

So the whole release flow is: pass lint/tsc/build locally, commit, push `main`, watch the Actions run, then verify [intcp.online](https://intcp.online).

The daily LeetCode-count sync (`.github/workflows/sync-leetcode-count.yml`, 09:00 IST) updates the homepage fallback in `app/page.tsx` when the live count changes and dispatches this same deploy workflow.

Concurrency, stated exactly: the deploy workflow's concurrency group runs one job at a time with at most one pending run queued. A newer pending run replaces an older pending one (the older is cancelled while queued and never starts — it does not deploy late). A run that has already started additionally passes two latest-`main` guards (right after checkout and again immediately before activation); a superseded SHA stops there instead of activating. On the VM, the deploy flock serializes execution, the freeze file refuses activation/deploys during migration (approved manual `--prepare-only` excepted), and activating a release whose commit time is older than the active release's is refused unless it is an explicit rollback (`INTCP_ALLOW_ROLLBACK=1`).

## Server layout

- `/opt/intcp/releases/<full-commit-sha>` — immutable staged releases (source + `node_modules` + `.next`), built in isolation, then finalized root-owned read-only with a `.release-complete` marker; never edited in place. `/opt/intcp`, `releases/`, and `shared/` are root-owned `0755` so the app user cannot modify or replace releases.
- `/opt/intcp/current` — root-owned symlink to the active release; the systemd unit's `WorkingDirectory`
- `/opt/intcp/shared/.env` — production secrets on the server only (e.g. `TINYFISH_API_KEY`), shared by all releases, owned `root:www-data` mode `0640` (**production env: group is always `www-data`, never `intcp-cand`** — the deployer verifies this fail-closed on every prod run and never chowns this file to the candidate group). The candidate user is deliberately not in the `www-data` group and cannot read this file (the candidate unit additionally lists it under `InaccessiblePaths`). It is a different file from the per-run disposable candidate env (`root:intcp-cand` `0640`, ephemeral values only, removed after each validation). Never commit this file; `.env.local.example` in the repo lists the variable names.
- `/opt/intcp/shared/deploy-state.env` — root-owned record of `current_sha` / `previous_sha` / `last_known_good_sha`, updated only after a verified activation (or verified rollback).
- `/opt/intcp/shared/cache/<sha>` — the one writable runtime path per release (`www-data`-owned), reached through each release's `.next/cache` symlink. Candidate validation never writes here: its disposable cache is bind-mounted over this path inside the candidate namespace.
- `/var/lib/intcp-candidate/{home,cache}/<run>` — per-run candidate `HOME` and disposable cache (candidate-owned, removed after validation; removal is verified and failures are loud). The dedicated system user `intcp-cand` is created at migration time; production itself keeps running as `www-data`.
- `/opt/intcp/.deploy-freeze` — when present (root-owned), `vm-release.sh` refuses activation and normal deploys; during the freeze only the approved manual preparation is allowed (root-run `--prepare-only` with `INTCP_ALLOW_DURING_FREEZE=1`, plus the manual preparation steps in the migration sequence below). Used as the controlled freeze for the initial migration; remove it deliberately to resume deploys.
- `/usr/local/lib/intcp/vm-release.sh` and `/usr/local/lib/intcp/backup-db.sh` — root-owned (`0755`, owner `root`) privileged scripts. Root cron backup calls the installed copy by absolute path; never execute the copies inside a release as root. `backup-db.sh` talks to the `intcp-postgres` container directly (`docker exec`) and does not depend on any compose file or `.env` at backup time.
- `deploy/Caddyfile` — Caddy config for intcp.online (HTTPS, security headers)
- `deploy/intcp.service` — systemd unit for the Next.js server
- `deploy/server-setup.sh` — one-time server provisioning (Node, Caddy, service, directories)

## D1 candidate isolation: configured vs independently tested (Rev4)

Two different evidence levels — never conflate them:

**Independently tested locally** (`scripts/vm-release-regression.sh`, sections 12-13, on a disposable test rig):
- A real separate Linux user (`intcp-cand-test`, created for the test) is used for probes against simulated production resources: reading the shared/legacy prod env files, the production process's `/proc/<pid>/environ`, writing inside a finalized release, replacing `current`, writing deploy state, modifying/deleting a privileged-script copy, and reading backups are all **denied**; reading a candidate-group env file (`0640` model) succeeds as positive control. The test candidate user is also verified to be in no privileged group (`sudo`/`wheel`/`docker`/`lxd`/`adm`/`operator`).
- Candidate PostgreSQL credentials (SCRAM password, role exists only in the candidate instance) connect to the candidate instance and are **denied** by the production instance; the candidate role is not superuser, and no candidate database is ever created in the production instance. Rev3 adds: the candidate role's five privilege attributes are all `f` (`NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS`), it is denied `CONNECT` on the candidate instance's `postgres` maintenance database, and it cannot create databases or roles (it can use its own owned disposable database).
- The exact docker bootstrap sequence used on the VM was exercised against a real `postgres:16-alpine` container on the local computer (docker installed there for the test): separate bootstrap superuser init, restricted role creation, owned disposable database, `PUBLIC`/`postgres`-db connect revokes, role-attribute verification `f,f,f,f,f`, candidate connect + table creation in its own database, and denial of the maintenance database, `CREATE DATABASE` and `CREATE ROLE`; the container was then removed and verified gone. This does **not** exercise the script's VM systemd/root layout — see below.
- Build isolation (Rev4): every prepare run drives `npm ci`/`npm run build` through a harness **fake systemd-run/systemctl control plane** implementing the same contract as production (root-generated transient unit name, remain-after-exit cgroup pid list, unit stop kills the whole cgroup, empty-cgroup verification); a prepare run with a test hook that spawns a background sleeper during the candidate build proves the sleeper is terminated by the unit stop after the build command exits and verified gone, the fake unit/cgroup is cleaned, and no `sleep 300` process remains. Interruption (SIGTERM) during a build likewise leaves no fake build unit behind. The real systemd path (bus, cgroup v2, `KillMode=control-group` enforcement on the VM) is configured-only until Gate 2 exercises it there — this sandbox has systemd binaries but no running bus, so a real `systemd-run` could not be executed locally.
- First-activation pre-switch failure (Rev4): in a fresh legacy-only rig, an injected candidate-startup failure (before any switch) triggers the same verified legacy fallback — current symlink absent, no deploy-state fabricated, legacy tree serving with pid cwd = legacy tree.
- First-activation external canonical gate (Rev4): with the canonical base pointed at a closed port, a first activation switches and serves (loopback + identity verified) but is left **pending** — no last-known-good recorded; only after a rerun with operator-supplied external verification (`INTCP_EXTERNAL_CANONICAL_VERIFIED=1`, still requiring loopback + identity on that run) is success recorded. A definite HTTP 503 on first activation falls back to legacy instead.
- Tarball safety: crafted tarballs (a symlink escaping to a victim directory followed by a file through it, and a `../` member) are refused before extraction; the victim file and deploy state are unchanged and staging is cleaned.
- First-ever activation: in a legacy-only rig with no `current` symlink and no deploy state, an injected switch failure after the flip triggers the legacy fallback — the flipped symlink is removed, the legacy in-place tree is restarted and verified by loopback + serving-process identity, no last-known-good is recorded, and no deploy-state file is fabricated. (Rev4 extends this to pre-switch failures and adds the pending-external-canonical state above.)
- Canonical handling: with the canonical base pointed at a closed port (connectivity-only, no HTTP response) a good release still activates (unverified-network accepted after loopback + identity); with a canonical stub returning a definite HTTP 503 the activation rolls back and re-verifies.
- Production-vs-candidate env contract (Gate 2): a simulated production shared env set to `root:www-data 0640` is stat-verified as exactly that, is **denied** to the actual candidate test UID, and is a positive control readable by `www-data`; the deployer script contains `validate_prod_env_ownership()` (prod fail-closed on any drift) and chowns only the disposable candidate env file to the candidate group — never the production shared env.
- All pre-existing regression checks are rerun, plus: an injected cleanup failure fails the run loud and fail-closed (validation treated as failed, current unchanged), and a production-targeting `INTCP_CANDIDATE_DATABASE_URL` override is refused.

**Configured only (pending Gate 2 read-only VM verification)** — implemented in `deploy/vm-release.sh` but not executable on a local rig:
- The production systemd-run candidate unit (`User=intcp-cand`, `InaccessiblePaths`, `ProtectProc=invisible`, cache `BindPaths`, `env -i` build identity) and the Rev4 systemd-run **build** units (transient remain-after-exit unit per build command, `KillMode=control-group`, status poll via `systemctl show`, cgroup-empty verification via `/sys/fs/cgroup/.../cgroup.procs`) — the contract is exercised against the harness fake control plane locally; the real bus/cgroup execution on the VM is Gate 2 verification (systemd version, `systemd-run` availability, cgroup hierarchy, one real candidate build).
- The disposable docker PostgreSQL lifecycle **on the VM** (container start/stop as root against the production container's image, port `55433` publish, verified removal after each run). The bootstrap SQL/role pattern itself was exercised in a real local docker container (above); the VM lifecycle wrapper was not.
- Creation of the `intcp-cand` user and root-owned layout changes on the VM; sudo-rights refusal for that user; preserved-legacy-unit reinstall (`install` + `daemon-reload`) — the fallback logic is tested in the test-mode rig, the systemd unit operations are configured only.

Remaining limitations: activate-mode candidate cache redirection relies on the bind mount (first Gate 2 candidate run must confirm Next.js validation succeeds under it; if it does not, validation fails closed rather than writing the production cache); the local rig uses loopback test clusters and a fake systemd control plane (simulated systemd execution, NOT real runtime verification), not the VM's docker/systemd path - real `systemd-run` argument-shape compatibility on the VM's systemd 259 is the prepared compatibility test below, pending separate approval; the legacy-workflow race (next section) cannot be fixed from the VM side and needs the operator sequence below.

## D1 migration race prevention (legacy workflow)

The `.deploy-freeze` file and the VM flock stop the **new** deployer. The legacy tar-overwrite workflow (the one in production commit `6901c80`) ignores the freeze file entirely: on any push to `main` it overwrites `/opt/intcp` in place. Creating the freeze file alone therefore does **not** make the initial migration safe. The migration sequence, in this exact order:

1. **Gate 2 read-only inspection first** (separately approved; no changes in this step): `systemctl cat intcp` (record the legacy unit's `WorkingDirectory`, `ExecStart` and env-file path), `ls -la /opt/intcp` + `stat` ownership/modes for the base dir, `shared/.env`, the legacy env file and the backup directory (names/modes only, never values), docker availability + production container image (`docker ps` must show the `intcp-postgres` match), `/usr/bin/time` availability, listeners on ports 3000/3100/55433, and confirmation of exactly what the legacy in-place layout is (tree at `/opt/intcp` itself, legacy unit, legacy env) so the first-activation fallback has a verified target. The root crontab output was already collected in an earlier gate — do not request it again.
2. **Final review and explicit approval**: review the exact Rev5 patch (hash, paths, test results, configured-vs-tested limits) and record explicit approval to proceed to migration preparation. Nothing in steps 3-6 happens without it.
3. **Disable the legacy deployment workflow and verify no active or queued runs**: first verify no deploy runs are active or queued (`gh run list --workflow deploy.yml --status in_progress`, `gh run list --workflow deploy.yml --status queued`, and the same for `sync-leetcode-count.yml`, which dispatches the deploy workflow; expect empty lists — cancel a queued run only with the owner's explicit OK, then re-check). Then disable the deploy workflow on GitHub (`gh workflow disable deploy.yml`, or Actions tab → Deploy to Oracle Cloud → Disable workflow), verify with `gh workflow list --all` that it shows disabled, and re-check that no runs are active or queued. While disabled, pushes trigger no deploy. Only now may the reviewed patch be merged/pushed (step 4's preparation uses it; because the workflow is disabled, the push starts nothing — verify no run started).
4. **Migration preparation** (separate explicit approval; not part of Gate 2 inspection): create the freeze file (`sudo touch /opt/intcp/.deploy-freeze`, root-owned — from this moment, while the freeze is active, ONLY the approved manual preparation in this step is allowed: these manual operator steps plus a root-run `--prepare-only` with `INTCP_ALLOW_DURING_FREEZE=1`. Activation, normal deploys and the automated workflow stay refused until the freeze is deliberately removed at step 5), create the `intcp-cand` system user (`sudo useradd --system --shell /usr/sbin/nologin intcp-cand`; must not be in `www-data` or any privileged group, and must have no sudo rights), create `/var/lib/intcp-candidate/{home,cache}` (`root:intcp-cand` `0755`), **preserve the legacy unit** before touching it (`sudo cp /etc/systemd/system/intcp.service /etc/systemd/system/intcp.service.legacy-d1`, root-owned, non-writable — the first-activation fallback reinstalls exactly this copy), **securely copy the legacy production env into the shared location before anything else, preserving the original** (`sudo install -d -o root -g root -m 0755 /opt/intcp/shared`, then `sudo test ! -e /opt/intcp/shared/.env`, then `sudo install -o root -g www-data -m 0640 /opt/intcp/.env /opt/intcp/shared/.env` — a copy, never a move; afterwards `sudo stat -c '%U:%G %a %n' /opt/intcp/shared/.env /opt/intcp/.env` must show the shared file as `root www-data 640` and the legacy original still `www-data www-data 600`: the legacy original remains untouched. Group is `www-data`, **never** `intcp-cand`; the candidate's per-run disposable env is a separate file the deployer creates as `root:intcp-cand 0640` and removes), install `vm-release.sh` (root-owned `/usr/local/lib/intcp/vm-release.sh`), install the root-owned privileged copies `backup-db.sh` and `intcp-crontab.example` under `/usr/local/lib/intcp/` and migrate the root crontab only part-way per the subsection below (during preparation ONLY the backup job's path changes to the root-owned copy; the purge job keeps its collected legacy working directory — its switch to `/opt/intcp/current` happens only after the first activation is recorded; existing jobs/schedules preserved; the collected crontab output is reused, not requested again), and prepare the first staged release from the running commit in `--prepare-only` mode **while the freeze file is still present, as the approved manual preparation**: `sudo env INTCP_RELEASE_SHA=<full-sha> INTCP_ALLOW_DURING_FREEZE=1 /usr/local/lib/intcp/vm-release.sh --prepare-only <tarball>` (builds and candidate-validates as `intcp-cand` against a disposable PostgreSQL instance; no switch, no restart, legacy tree and legacy unit untouched). Install the new `intcp.service` only at activation (step 5), immediately before `--activate-only`, so the saved legacy unit + tree remain the fallback until the flip.
5. **Controlled activation**: remove the freeze file deliberately (`sudo rm /opt/intcp/.deploy-freeze`), install the new unit, activate manually with `--activate-only`, and verify loopback + running identity + canonical + deploy-state. Canonical checks force IPv4; for this first activation a VM-local connectivity-only canonical failure does **not** roll back, but it also does **not** declare the migration healthy: the run reports `FIRST ACTIVATION PENDING EXTERNAL CANONICAL VERIFICATION` with no last-known-good recorded. External verification is then required — from outside the VM confirm `https://intcp.online/api/health` and `https://intcp.online/` return HTTP 200 — and only then record the activation with `sudo env INTCP_RELEASE_SHA=<full-sha> INTCP_EXTERNAL_CANONICAL_VERIFIED=1 /usr/local/lib/intcp/vm-release.sh --activate-only` (it re-verifies loopback + running identity before recording), and **only after the first activation is recorded** switch the purge cron job's working directory to `/opt/intcp/current` per the crontab subsection below (its step 5) — never before the active release exists. If this first activation fails at any stage with no previous release symlink — including pre-switch candidate startup/validation failures — the deployer runs the legacy fallback (preserved unit + legacy tree + production env, verified by loopback + identity, no last-known-good claimed) — see the rollback plan. The operator then also restores the proper legacy cron configuration (`sudo crontab /usr/local/lib/intcp/crontab.legacy-d1`, verified with `sudo crontab -l`: purge back on its legacy working directory, backup still on the root-owned installed copy), and the workflow stays disabled.
6. **Workflow re-enablement**: re-enable the workflow (`gh workflow enable deploy.yml`) only after step 5 verifies **and** the first activation is recorded (external canonical verification completed, last-known-good in deploy-state). If step 5 is still pending external verification, the workflow stays disabled. Watch the first automated run before trusting push-to-deploy again.

Never push to `main` during steps 3-5 except the reviewed patch merge in step 3 (with the workflow disabled, verified in step 3).

### Root crontab migration (safe, D1)

The VM's root crontab output was already collected during Gate 2 inspection — do **not** request it again; work from that collected output. The two existing intCP maintenance jobs and their schedules are preserved exactly (purge `15 3 * * *` as www-data; backup `30 3 * * *`). Rev5 timing is explicit: during migration preparation only the backup job's execution path changes (to the root-owned installed copy); the purge job keeps its collected legacy working directory until the first activation is recorded, and switches to `/opt/intcp/current` only after that. `deploy/intcp-crontab.example` shows the FINAL post-activation lines — do not install it wholesale before activation.

1. Install the reviewed privileged copies root-owned first, from a trusted reviewed checkout (never by copying out of the running release tree): `sudo install -D -o root -g root -m 0755 deploy/backup-db.sh /usr/local/lib/intcp/backup-db.sh` and `sudo install -D -o root -g root -m 0644 deploy/intcp-crontab.example /usr/local/lib/intcp/intcp-crontab.example`. Verify with `stat -c '%U:%G %a %n' /usr/local/lib/intcp/backup-db.sh` → `root root 755`. Root cron must **never** execute `backup-db.sh` (or any privileged script) from `/opt/intcp/current` or the legacy tree — those are app-user-writable.
2. Save the collected crontab verbatim, root-only, before changing anything: `sudo install -d -o root -g root -m 0755 /usr/local/lib/intcp`, `sudo sh -c 'crontab -l > /usr/local/lib/intcp/crontab.pre-d1'`, `sudo chmod 0600 /usr/local/lib/intcp/crontab.pre-d1`. This preserves the collected output exactly as the restore reference.
3. During preparation (freeze active, legacy tree still serving), build the legacy-safe crontab from the collected output at `/usr/local/lib/intcp/crontab.legacy-d1` (owner `root`, mode `0644`): keep every existing line (intCP and unrelated jobs alike) verbatim, change ONLY the backup line's path to the absolute root-owned installed copy `/usr/local/lib/intcp/backup-db.sh` (keeping `30 3 * * *`), and leave the purge line's working directory exactly as collected (the legacy directory). Then install it with `sudo crontab /usr/local/lib/intcp/crontab.legacy-d1` and verify with `sudo crontab -l`: all previously collected lines intact, exactly the two intCP maintenance lines at `03:15`/`03:30`, purge still on the legacy working directory. (If the collected crontab has no intCP lines yet, build `crontab.legacy-d1` from the reviewed example but with the purge line's directory as the legacy `/opt/intcp`, not `/opt/intcp/current`.)
4. Smoke-test the backup by hand via the installed path only: `sudo /usr/local/lib/intcp/backup-db.sh` (expect `backup written: ... bytes`). Do not smoke-test any release-tree copy as root.
5. **Only after the first activation is recorded** (migration step 5 completed: active release exists, loopback + running identity verified, external canonical verification done, last-known-good recorded) switch the purge job's working directory: build `/usr/local/lib/intcp/crontab.current-d1` from `crontab.legacy-d1` changing only the purge line to `cd /opt/intcp/current && sudo -u www-data ... npm run auth:purge-unverified` (keeping `15 3 * * *`; root's shell only cds and sudo's, it never executes release files as root), install it with `sudo crontab /usr/local/lib/intcp/crontab.current-d1`, and verify with `sudo crontab -l`. Never switch the purge directory while `/opt/intcp/current` does not exist, while activation is pending external verification, or after a failed first activation.
6. If the first activation fails and the legacy fallback is serving (or the migration is aborted before a recorded activation), restore the proper legacy cron configuration: `sudo crontab /usr/local/lib/intcp/crontab.legacy-d1`, then verify with `sudo crontab -l` that the purge line is back on its legacy working directory, the backup line still calls the root-owned installed copy, and both schedules are intact. Established-release rollbacks to a previous release do NOT need this restore (the `current` symlink still exists, so `cd /opt/intcp/current` stays correct); the `crontab.legacy-d1` restore is specifically for legacy-tree fallback.

`vm-release.sh` itself never reads or edits the crontab; cron migration and restore are explicit operator steps (preparation step 3 here, post-activation step 5 here, failure restore step 6 here).

### Rev7 systemd-run real-runtime retest (prepared — separate approval required, NOT executed)

This supersedes the Rev6 retest procedure (and the earlier Rev5 `intcp-compat-test` procedure) in earlier revisions. The Rev6 disposable test was executed on the VM's systemd 259 under separate approval; independent review of the Rev6 cleanup code found one targeted flaw: cleanup verification accepted an empty `LoadState` or any value other than `loaded` as successful removal, and unavailable cgroup information could be read as verified-empty. Rev7 fixes exactly that in `stop_build_unit_and_verify()`: removal passes ONLY on a positive LoadState=not-found from a successful show (rc=0, line present, exact value) together with verified cgroup emptiness (`cgroup.procs` exists, is readable and is empty, or the cgroup dir is absent together with that positive not-found). Empty/other `LoadState`, show communication failures and missing/unreadable cgroup data fail closed with distinct logs (`cleanup verification unavailable/communication failure` vs `cgroup cleanup verification unavailable`) after bounded attempts. The procedure below is **prepared only and has NOT been executed**; run it only after a separate explicit approval for these exact disposable units, before migration approval is requested. Run the commands one at a time, exactly as written. It touches no intCP service, database, credentials, env files, cron or firewall. Parse every `show` output by property NAME and capture its exit status separately — exactly as the Rev7 code does — never a `--value`-only success.

Pre-checks (before AND after the whole retest):

```
systemctl is-active intcp
systemctl list-units --type=service --no-legend | grep -i cloudflar
curl -4 -sS -o /dev/null -w '%{http_code}\n' --max-time 15 https://intcp.online/api/health
```

Step 0 — read-only missing-unit probe FIRST (confirms the Rev7 assumption on real systemd 259; this unit name is never created):

```
sudo systemctl show intcp-ai-rev7-probe-missing --property=LoadState; echo rc=$?
sudo systemctl show intcp-ai-rev7-probe-missing --property=LoadState --value; echo rc=$?
sudo systemctl show intcp-ai-rev7-probe-missing --property=ActiveState,SubState,ExecMainCode,ExecMainStatus,LoadState; echo rc=$?
```

Rev7 assumes `LoadState=not-found` with rc=0. Record the actual rc and output. If the probe shows rc!=0, empty output, or any LoadState other than exactly `not-found`, STOP: do not treat the unit as removed, do not proceed to claim cleanup verified — Rev7 as written will fail closed, and the assumption must be corrected in a further targeted revision before migration.

Exit-0 unit (numeric parsing + positive cleanup):

```
sudo install -o www-data -g www-data -m 0600 /dev/null /tmp/intcp-ai-rev7-ok1.log
sudo /usr/bin/systemd-run --unit=intcp-ai-rev7-ok1 --remain-after-exit --no-block -q \
  -p User=www-data -p Group=www-data -p KillMode=control-group -p TimeoutStopSec=15s \
  -p StandardOutput=append:/tmp/intcp-ai-rev7-ok1.log \
  -p StandardError=append:/tmp/intcp-ai-rev7-ok1.log \
  -- /bin/sh -c 'echo rev7-ok-stdout; echo rev7-ok-stderr >&2; exit 0'
sudo systemctl show intcp-ai-rev7-ok1 --property=ActiveState,SubState,MainPID,Result,ExecMainCode,ExecMainStatus,ControlGroup; echo rc=$?
sudo cat /tmp/intcp-ai-rev7-ok1.log
sudo systemctl stop intcp-ai-rev7-ok1
sudo systemctl reset-failed intcp-ai-rev7-ok1
sudo systemctl show intcp-ai-rev7-ok1 --property=LoadState; echo rc=$?
sudo test ! -e /sys/fs/cgroup/system.slice/intcp-ai-rev7-ok1.service && echo CG-GONE || sudo cat /sys/fs/cgroup/system.slice/intcp-ai-rev7-ok1.service/cgroup.procs
sudo rm -f /tmp/intcp-ai-rev7-ok1.log
```

Expected (259): before stop, `ActiveState=active`, `SubState=exited`, `MainPID=0`, `Result=success`, `ExecMainCode=1`, `ExecMainStatus=0`, `ControlGroup=` empty; log holds both lines. Cleanup passes ONLY if the LoadState show returns rc=0 with exactly `LoadState=not-found` AND (`CG-GONE` or a readable empty `cgroup.procs`).

Exit-7 unit (failed status retained without `--collect`, then explicit cleanup):

```
sudo install -o www-data -g www-data -m 0600 /dev/null /tmp/intcp-ai-rev7-fail7.log
sudo /usr/bin/systemd-run --unit=intcp-ai-rev7-fail7 --remain-after-exit --no-block -q \
  -p User=www-data -p Group=www-data -p KillMode=control-group -p TimeoutStopSec=15s \
  -p StandardOutput=append:/tmp/intcp-ai-rev7-fail7.log \
  -p StandardError=append:/tmp/intcp-ai-rev7-fail7.log \
  -- /bin/sh -c 'echo rev7-fail-stdout; echo rev7-fail-stderr >&2; sleep 1; exit 7'
sudo systemctl show intcp-ai-rev7-fail7 --property=ActiveState,SubState,MainPID,Result,ExecMainCode,ExecMainStatus,ControlGroup; echo rc=$?
sudo cat /tmp/intcp-ai-rev7-fail7.log
sudo systemctl stop intcp-ai-rev7-fail7
sudo systemctl reset-failed intcp-ai-rev7-fail7
sudo systemctl show intcp-ai-rev7-fail7 --property=LoadState; echo rc=$?
sudo test ! -e /sys/fs/cgroup/system.slice/intcp-ai-rev7-fail7.service && echo CG-GONE || sudo cat /sys/fs/cgroup/system.slice/intcp-ai-rev7-fail7.service/cgroup.procs
sudo rm -f /tmp/intcp-ai-rev7-fail7.log
```

Expected: `ActiveState=failed`, `SubState=failed`, `Result=exit-code`, `ExecMainCode=1`, `ExecMainStatus=7`, retained loaded until stop + `reset-failed`; then the same positive-removal rule as above (rc=0, exactly `LoadState=not-found`, CG-GONE or readable-empty procs). Never read missing-unit inactive/dead/success/code-0 defaults, an empty LoadState, or a failed show as success.

Background-child unit (cgroup captured while running, descendant killed on stop):

```
sudo install -o www-data -g www-data -m 0600 /dev/null /tmp/intcp-ai-rev7-bg1.log
sudo /usr/bin/systemd-run --unit=intcp-ai-rev7-bg1 --remain-after-exit --no-block -q \
  -p User=www-data -p Group=www-data -p KillMode=control-group -p TimeoutStopSec=15s \
  -p StandardOutput=append:/tmp/intcp-ai-rev7-bg1.log \
  -p StandardError=append:/tmp/intcp-ai-rev7-bg1.log \
  -- /bin/sh -c 'echo rev7-bg-start; sleep 300 & p=$!; echo rev7-bg-child:$p; wait $p; echo rev7-bg-end:$?'
sudo systemctl show intcp-ai-rev7-bg1 --property=ActiveState,SubState,MainPID,Result,ExecMainCode,ExecMainStatus,ControlGroup; echo rc=$?
cg=$(sudo systemctl show intcp-ai-rev7-bg1 -p ControlGroup --value); echo CG:$cg; sudo cat /sys/fs/cgroup$cg/cgroup.procs
sudo systemctl stop intcp-ai-rev7-bg1
sudo systemctl reset-failed intcp-ai-rev7-bg1
sudo systemctl show intcp-ai-rev7-bg1 --property=LoadState; echo rc=$?
sudo test ! -e /sys/fs/cgroup/system.slice/intcp-ai-rev7-bg1.service && echo CG-GONE || sudo cat /sys/fs/cgroup/system.slice/intcp-ai-rev7-bg1.service/cgroup.procs
sudo rm -f /tmp/intcp-ai-rev7-bg1.log
```

Expected: while running, `ControlGroup=/system.slice/intcp-ai-rev7-bg1.service` with main PID and `sleep 300` child in `cgroup.procs`; after stop, child dead, and the same positive-removal rule (rc=0 + `LoadState=not-found` + CG-GONE/readable-empty).

Bounded-timeout unit (attempt cap, then stop/verify — never wait for the sleeper):

```
sudo install -o www-data -g www-data -m 0600 /dev/null /tmp/intcp-ai-rev7-timeout1.log
sudo /usr/bin/systemd-run --unit=intcp-ai-rev7-timeout1 --remain-after-exit --no-block -q \
  -p User=www-data -p Group=www-data -p KillMode=control-group -p TimeoutStopSec=15s \
  -p StandardOutput=append:/tmp/intcp-ai-rev7-timeout1.log \
  -p StandardError=append:/tmp/intcp-ai-rev7-timeout1.log \
  -- /bin/sh -c 'echo rev7-timeout-start; sleep 300'
for i in $(seq 1 6); do sudo systemctl show intcp-ai-rev7-timeout1 --property=ActiveState,SubState,MainPID,ExecMainCode,ExecMainStatus,ControlGroup; echo rc=$?; sleep 0.5; done
sudo systemctl stop intcp-ai-rev7-timeout1
sudo systemctl reset-failed intcp-ai-rev7-timeout1
sudo systemctl show intcp-ai-rev7-timeout1 --property=LoadState; echo rc=$?
sudo test ! -e /sys/fs/cgroup/system.slice/intcp-ai-rev7-timeout1.service && echo CG-GONE || sudo cat /sys/fs/cgroup/system.slice/intcp-ai-rev7-timeout1.service/cgroup.procs
sudo rm -f /tmp/intcp-ai-rev7-timeout1.log
```

Expected: all 6 bounded polls report running (`ExecMainCode=0`); the cap stops the wait (production code caps at `BUILD_MAX_POLLS` and fails closed) and the explicit stop kills the sleeper; cleanup again only pass on positive `LoadState=not-found` rc=0 plus CG-GONE/readable-empty procs.

Final verify + pre-checks again (intCP active, both tunnels active, health 200):

```
systemctl list-units --all --no-legend | grep intcp-ai-rev7 || echo NO_REV7_UNITS_LEFT
ls /tmp/intcp-ai-rev7-*.log 2>&1
systemctl is-active intcp; systemctl list-units --type=service --no-legend | grep -i cloudflar
curl -4 -sS -o /dev/null -w '%{http_code}\n' --max-time 15 https://intcp.online/api/health
```

Pass rule for every unit: `LoadState` show rc=0 AND exactly `LoadState=not-found` AND (cgroup dir gone OR `cgroup.procs` readable and empty). Anything else — empty/other LoadState, rc!=0, missing/unreadable procs, leftover unit/process/log — is a FAIL: stop, report the actual output, and do not claim cleanup or migration readiness. This retest has NOT been executed yet; simulated harness execution is not real runtime verification. Stop after the retest and await explicit migration approval.

## D1 migration rollback plan

- **Abort before activation:** production layout untouched (legacy in-place tree still serving; the legacy unit is still installed because the new unit is only installed at activation). Remove the freeze file, re-enable the legacy workflow, optionally delete `/var/lib/intcp-candidate` leftovers and the unused `intcp-cand` user. Nothing else to undo (if preparation installed the step-3 cron change, `crontab.legacy-d1` is already the proper legacy configuration; reinstall and verify it if any other cron edit was made).
- **First-activation pending external canonical:** if activation switched successfully (loopback + running identity verified) but VM-local canonical gave no HTTP response, the release keeps serving and **nothing is rolled back**, but the migration is not healthy and no last-known-good is recorded. Verify `https://intcp.online/api/health` and `https://intcp.online/` from outside the VM; on HTTP 200 record it with `sudo env INTCP_RELEASE_SHA=<full-sha> INTCP_EXTERNAL_CANONICAL_VERIFIED=1 /usr/local/lib/intcp/vm-release.sh --activate-only`. If external checks fail definitively, treat it as a first-activation failure (next bullet).
- **First-ever activation failure (no previous release symlink) — any stage, including pre-switch:** there is no rollback target and no last-known-good is claimed. `vm-release.sh` automatically runs the legacy fallback: it removes a `current` symlink flipped to the failed release (link only), reinstalls the preserved legacy unit (`/etc/systemd/system/intcp.service.legacy-d1`, copied during migration preparation step 4) if the installed unit no longer targets the legacy tree, restarts `intcp`, and verifies the legacy in-place tree (`/opt/intcp` itself) by loopback health + serving-process identity (`/proc/<pid>/cwd`) + production env presence. Deploy-state is intentionally not advanced. Then restore the proper legacy cron configuration (`sudo crontab /usr/local/lib/intcp/crontab.legacy-d1`; verify with `sudo crontab -l` that purge is on its legacy working directory and backup is on the root-owned installed copy) — the purge directory switch to `/opt/intcp/current` must never have happened for a failed first activation. If the fallback itself fails, the log says manual intervention is required — restore the preserved unit, restart, and verify the same way by hand; keep origin ports closed throughout.
- **Activation verifies badly:** `vm-release.sh` auto-rolls back once to the recorded previous release and re-verifies. Manual path: `sudo env INTCP_RELEASE_SHA=<previous-sha> INTCP_ALLOW_ROLLBACK=1 /usr/local/lib/intcp/vm-release.sh --activate-only`, then re-check loopback, canonical health/home, running-process identity (`/proc/<pid>/cwd`), and that `deploy-state.env` records the previous release as last-known-good.
- **Abort the whole migration after activation:** disable the new workflow on GitHub, reinstall the previous `intcp.service`, flip `current` back to the pre-migration release (or restore the legacy in-place tree confirmed by the Gate 2 read-only inspection in step 1 and the preserved legacy unit from preparation step 4), restart `intcp`, re-verify loopback + canonical, then re-enable the legacy workflow. Production commit `6901c80` code remains available as a staged release throughout; R1/R2 protections, the Cloudflare Tunnel and the closed-origin firewall are not changed by any step above.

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
    - Install the root-owned copy first (trusted checkout, never from the running release tree): `sudo install -D -o root -g root -m 0755 deploy/backup-db.sh /usr/local/lib/intcp/backup-db.sh`, then `sudo /usr/local/lib/intcp/backup-db.sh` — expect `backup written: ... bytes`. Root must never execute a backup script from `/opt/intcp` (app-user-writable); the root cron job calls the installed absolute path only (see "Root crontab migration" above).
    - `sudo ls -lh /var/backups/intcp/postgres/` — expect one `.dump` file.
    - `cd /opt/intcp && sudo docker compose exec -T db sh -c 'createdb -U "$POSTGRES_USER" intcp_restore_test'` — expect no error.
    - `LATEST=$(sudo ls -t /var/backups/intcp/postgres/intcp-*.dump | head -1); echo "$LATEST"` — note the filename; `$LATEST` only lives in this terminal session.
    - `cd /opt/intcp && sudo docker compose exec -T db sh -c 'pg_restore -U "$POSTGRES_USER" -d intcp_restore_test' < "$LATEST"` — expect no errors.
    - `cd /opt/intcp && sudo docker compose exec -T db sh -c 'dropdb -U "$POSTGRES_USER" intcp_restore_test'` — expect no error.
22. Install the daily cron (once, root crontab — not the ubuntu one):
    - `sudo crontab -l` — expect no intCP lines. If intCP lines already exist, STOP (do not duplicate).
    - Install the reviewed example root-owned first (`sudo install -D -o root -g root -m 0644 deploy/intcp-crontab.example /usr/local/lib/intcp/intcp-crontab.example`), then `(sudo crontab -l 2>/dev/null; sudo cat /usr/local/lib/intcp/intcp-crontab.example) | sudo crontab -` (preserve every existing line; do not duplicate — if intCP lines already exist, migrate only the backup path per "Root crontab migration" above; on an already-live legacy VM being migrated do NOT install the example wholesale before activation — there the purge line keeps its legacy working directory until the first activation is recorded, per that subsection)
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
