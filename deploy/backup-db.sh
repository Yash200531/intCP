#!/usr/bin/env bash
# intCP PostgreSQL backup (roadmap Phase 1).
#
# Usage (on the VM, from /opt/intcp):
#   ./deploy/backup-db.sh
# Optional: BACKUP_DIR=/some/dir RETENTION_DAYS=14 ./deploy/backup-db.sh
#
# Writes a compressed custom-format dump (pg_dump -Fc, readable by
# pg_restore), chmod 600, and deletes dumps older than RETENTION_DAYS.
# The default location is outside the app deploy tree so tar-overwrite
# deploys can never touch the backups. Copy dumps off the VM as well:
# the single VM is the main risk, not the load.
#
# Restore drill (into a SCRATCH database first; never restore over
# production until the drill is verified):
#   docker compose exec -T db sh -c 'createdb -U "$POSTGRES_USER" intcp_restore_test'
#   docker compose exec -T db pg_restore -U "$POSTGRES_USER" -d intcp_restore_test < BACKUP_FILE
#   docker compose exec -T db sh -c 'dropdb -U "$POSTGRES_USER" intcp_restore_test'

set -euo pipefail

cd "$(dirname "$0")/.."

BACKUP_DIR="${BACKUP_DIR:-/var/backups/intcp/postgres}"
RETENTION_DAYS="${RETENTION_DAYS:-14}"

mkdir -p "$BACKUP_DIR"
chmod 700 "$BACKUP_DIR" 2>/dev/null || true

stamp="$(date -u +%Y%m%dT%H%M%SZ)"
file="$BACKUP_DIR/intcp-$stamp.dump"

docker compose exec -T db sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc' > "$file"
chmod 600 "$file"

find "$BACKUP_DIR" -name 'intcp-*.dump' -type f -mtime "+$RETENTION_DAYS" -delete

echo "backup written: $file ($(stat -c%s "$file") bytes)"
