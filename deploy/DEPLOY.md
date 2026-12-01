# Deploying intCP to Oracle Cloud on intcp.online

## What must be done in web consoles (you, ~15 min)

1. **Clerk production instance** (https://dashboard.clerk.com)
   - Create a Production instance (don't just flip the dev one).
   - Add `intcp.online` under Application → Domains.
   - Copy the `pk_live_...` and `sk_live_...` keys — you'll put them in the
     server's `.env` (step 6 below).

2. **Oracle Cloud instance** (https://cloud.oracle.com)
   - Compute → Create Instance: VM.Standard.A1.Flex, 2 OCPU / 4 GB RAM,
     Ubuntu 24.04, your SSH public key. Note the Public IP.
   - VCN → Security List → Add Ingress Rules: TCP 80 and 443 from
     `0.0.0.0/0`. Keep 22 limited to your own IP.

3. **DNS** (your registrar, where intcp.online is managed)
   - A record: `intcp.online` → the instance Public IP.

4. **Private GitHub repo**
   - Create a private repo, then from the project folder on your PC:
     ```
     git remote add origin git@github.com:<you>/intcp.git
     git push -u origin master
     ```
   - `.env` is gitignored and was verified never committed — safe.

## On the server (SSH in as `ubuntu`)

5. Clone and add production secrets:
   ```
   sudo mkdir -p /opt/intcp
   sudo chown $USER /opt/intcp
   git clone git@github.com:<you>/intcp.git /opt/intcp
   sudo nano /opt/intcp/.env     # production keys below
   ```

   `.env` contents (production):
   ```
   NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_live_...
   CLERK_SECRET_KEY=sk_live_...
   NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in
   NEXT_PUBLIC_CLERK_SIGN_UP_URL=/sign-up
   TURSO_DATABASE_URL=libsql://intcp-db-yash200531.aws-ap-south-1.turso.io
   TURSO_AUTH_TOKEN=<rotate the token at app.turso.tech first>
   ```

6. Run the setup script:
   ```
   cd /opt/intcp
   sudo bash deploy/server-setup.sh
   ```

## Post-deploy verification checklist

- [ ] `https://intcp.online` loads with a valid certificate (Caddy handles it)
- [ ] `curl -sI https://intcp.online | grep -i x-frame` → `DENY`
- [ ] Signed out: `/progress` redirects to `/sign-in`
- [ ] Sign in works (Clerk production domain configured)
- [ ] Save a problem → persists (Turso reachable)
- [ ] `sudo systemctl status intcp` shows active
- [ ] `sudo journalctl -u intcp -n 50` — no errors, no userIds in logs

## Maintenance

- `sudo apt update && sudo apt upgrade -y` monthly
- Turso: `turso db shell intcp-db ".dump" > backup.sql` periodically
- Rotate the Turso token if it ever appears anywhere outside the server
