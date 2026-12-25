#!/usr/bin/env bash
# intCP — one-command server setup (Oracle Cloud Ubuntu)
# Upload intcp-release.zip to the server, then run:
#   unzip intcp-release.zip && sudo bash server-setup.sh
#
# LEGACY one-time provisioning for a FRESH VM only (pre-auth). Do NOT
# re-run this on the live VM: it does not install Docker or the auth
# cron jobs, and re-running it can churn the running service. For the
# existing VM follow the Phase 7 checklist in deploy/DEPLOY.md instead.

set -euo pipefail

APP_DIR=/opt/intcp

echo "==> Node.js 22 + Caddy"
curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
apt-get install -y nodejs caddy

echo "==> Firewall (Oracle images ship an iptables REJECT rule)"
# Insert BEFORE the REJECT rule (find its line number first) and give www-data a writable HOME for npm
REJECT_LINE=$(iptables -L INPUT --line-numbers -n | awk '/REJECT/ {print $1; exit}')
REJECT_LINE=${REJECT_LINE:-5}
iptables -I INPUT "$REJECT_LINE" -m state --state NEW -p tcp --dport 80 -j ACCEPT
iptables -I INPUT "$REJECT_LINE" -m state --state NEW -p tcp --dport 443 -j ACCEPT
apt-get install -y iptables-persistent
netfilter-persistent save
mkdir -p /var/www && chown www-data:www-data /var/www

echo "==> App files"
mkdir -p "$APP_DIR"
# Copy everything from the current folder except the zip and this script
find . -maxdepth 1 -mindepth 1 ! -name 'intcp-release.zip' ! -name 'server-setup.sh' -exec cp -r {} "$APP_DIR" \;

echo "==> App user and permissions"
id -u www-data >/dev/null 2>&1 || useradd -r -s /usr/sbin/nologin www-data
chown -R www-data:www-data "$APP_DIR"

echo "==> Install deps and build"
cd "$APP_DIR"
sudo -u www-data npm ci
sudo -u www-data npm run build

echo "==> systemd service"
cp "$APP_DIR/deploy/intcp.service" /etc/systemd/system/intcp.service
systemctl daemon-reload
systemctl enable --now intcp

echo "==> Caddy — automatic HTTPS for intcp.online"
cp "$APP_DIR/deploy/Caddyfile" /etc/caddy/Caddyfile
systemctl restart caddy
systemctl enable caddy

echo ""
echo "==> DONE. Open https://intcp.online"
echo "    (Caddy fetches the certificate on first request — may take ~30s)"
