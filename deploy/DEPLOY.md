# Deploying intCP

Production runs at [intcp.online](https://intcp.online) on an Oracle Cloud VM (Ubuntu, app in `/opt/intcp`, served by systemd as `intcp` behind Caddy on ports 80/443; the app itself listens on port 3000 locally).

## Normal deploy: push to main

The canonical deploy is automatic. Pushing to `main` triggers `.github/workflows/deploy.yml`, which:

1. Checks out the repo on an Ubuntu runner with Node 22.
2. Runs `npm ci` and `npm run build`.
3. Packs the source (excluding `.git`, `node_modules`, `.next` and old tarballs) and copies it to the VM over SSH (GitHub secret `ORACLE_SSH_KEY`, server `130.210.6.130`).
4. On the VM: replaces `/opt/intcp` contents, chowns them to `www-data`, runs `npm ci` and `npm run build` as `www-data`, restarts the `intcp` systemd service, and verifies `http://localhost:3000/` responds.

So the whole release flow is: pass lint/tsc/build locally, commit, push `main`, watch the Actions run, then verify [intcp.online](https://intcp.online).

The daily LeetCode-count sync (`.github/workflows/sync-leetcode-count.yml`, 09:00 IST) updates the homepage fallback in `app/page.tsx` when the live count changes and dispatches this same deploy workflow.

## Server layout

- `/opt/intcp` — deployed app source and build output
- `/opt/intcp/.env` — production secrets on the server only (e.g. `TINYFISH_API_KEY`). Never commit this file; `.env.local.example` in the repo lists the variable names.
- `deploy/Caddyfile` — Caddy config for intcp.online (HTTPS, security headers)
- `deploy/intcp.service` — systemd unit for the Next.js server
- `deploy/server-setup.sh` — one-time server provisioning (Node, Caddy, service, directories)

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

## Maintenance

- `sudo apt update && sudo apt upgrade -y` monthly on the VM.
- Rotate `TINYFISH_API_KEY` on the server (and nowhere else) if it ever appears outside the server's `.env`.
- Rollback = revert the offending commit on `main` and push; the workflow redeploys the previous version. Never force-push `main`.
