#!/usr/bin/env bash
# intCP — Oracle Cloud Ubuntu server setup
# Run as root on a fresh VM. Assumes the repo is cloned to /opt/intcp
# and a production .env file has been placed there (chmod 600).

set -euo pipefail

APP_DIR=/opt/intcp

echo "==> Node.js 22"
curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
apt-get install -y nodejs caddy

echo "==> Firewall (Oracle images ship an iptables REJECT rule)"
iptables -I INPUT 6 -m state --state NEW -p tcp --dport 80 -j ACCEPT
iptables -I INPUT 6 -m state --state NEW -p tcp --dport 443 -j ACCEPT
apt-get install -y iptables-persistent
netfilter-persistent save

echo "==> App user and permissions"
id -u www-data >/dev/null 2>&1 || useradd -r -s /usr/sbin/nologin www-data
chown -R www-data:www-data "$APP_DIR"
chmod 600 "$APP_DIR/.env"

echo "==> Build"
cd "$APP_DIR"
sudo -u www-data npm ci
sudo -u www-data npm run build

echo "==> systemd service"
cp deploy/intcp.service /etc/systemd/system/intcp.service
systemctl daemon-reload
systemctl enable --now intcp

echo "==> Caddy (automatic HTTPS for intcp.online)"
cp deploy/Caddyfile /etc/caddy/Caddyfile
systemctl restart caddy
systemctl enable caddy

echo "==> Done. Verify: https://intcp.online"
