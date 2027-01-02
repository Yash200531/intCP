#!/usr/bin/env bash
# intCP PostgreSQL backup — PRIVILEGED script.
#
# Install on the VM at the root-owned location and call it from root's
# crontab by absolute path:
#   sudo install -D -o root -g root -m 0755 deploy/backup-db.sh \
#     /usr/local/lib/intcp/backup-db.sh
#   # crontab (root): 30 3 * * * /usr/local/lib/intcp/backup-db.sh
#
# Never run the copy inside a release ($BASE_DIR/current/deploy/...) from
# root cron: that copy lives in the app tree, and root must never execute
# a script that a lower-privileged account could modify. The release
# copy is kept identical for reference/installation only.
#
# Docker dependency review (D1 correction): this script no longer
# depends on docker-compose.yml or any .env file at backup time. It
# talks to the running PostgreSQL container directly
# (`docker exec`), using the POSTGRES_USER / POSTGRES_DB values already
# in the container's own environment. The only contract with
# docker-compose.yml is the fixed container_name `intcp-postgres`
# (override for tests only via INTCP_POSTGRES_CONTAINER). If the
# container is ever renamed in compose, update that one constant here
# and in deploy/vm-release.sh (candidate database creation).
#
# Writes a compressed custom-format dump (pg_dump -Fc, readable by
# pg_restore), chmod 600, deletes dumps older than RETENTION_DAYS.
# Restore drill (into a SCRATCH database first; never restore over
# production until the drill is verified):
#   docker exec intcp-postgres sh -c 'createdb -U "$POSTGRES_USER" intcp_restore_test'
#   docker exec -i intcp-postgres sh -c 'pg_restore -U "$POSTGRES_USER" -d intcp_restore_test' < BACKUP_FILE
#   docker exec intcp-postgres sh -c 'dropdb -U "$POSTGRES_USER" intcp_restore_test'

set -euo pipefail

CONTAINER="${INTCP_POSTGRES_CONTAINER:-intcp-postgres}"
BACKUP_DIR="${BACKUP_DIR:-/var/backups/intcp/postgres}"
RETENTION_DAYS="${RETENTION_DAYS:-14}"

# When run as root (the cron case), refuse if this script file itself is
# not root-owned and free of group/world write permission.
if [[ "$(id -u)" == "0" ]]; then
  script_path="$(readlink -f "$0")"
  script_owner="$(stat -c %U "$script_path")"
  script_perm="$(stat -c %a "$script_path")"
  [[ "$script_owner" == "root" ]] ||
    { echo "refusing: backup script not root-owned: $script_path" >&2; exit 1; }
  if (( (8#$script_perm & 8#022) != 0 )); then
    echo "refusing: backup script group/world writable: $script_path mode $script_perm" >&2
    exit 1
  fi
fi

command -v docker >/dev/null 2>&1 || { echo "docker not found" >&2; exit 1; }
docker inspect "$CONTAINER" >/dev/null 2>&1 ||
  { echo "postgres container not found/running: $CONTAINER" >&2; exit 1; }

mkdir -p "$BACKUP_DIR"
if [[ "$(id -u)" == "0" ]]; then
  chown root:root "$BACKUP_DIR" || true
  chmod 0700 "$BACKUP_DIR" || true
fi

stamp="$(date -u +%Y%m%dT%H%M%SZ)"
file="$BACKUP_DIR/intcp-$stamp.dump"
tmp_file="$file.tmp.$$"
trap 'rm -f "$tmp_file"' EXIT

docker exec -T "$CONTAINER" sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc' > "$tmp_file"
size="$(stat -c%s "$tmp_file")"
[[ "$size" -gt 0 ]] || { echo "backup dump is empty; refusing to keep it" >&2; exit 1; }
chmod 600 "$tmp_file"
mv "$tmp_file" "$file"
trap - EXIT

find "$BACKUP_DIR" -name 'intcp-*.dump' -type f -mtime "+$RETENTION_DAYS" -delete

echo "backup written: $file ($size bytes, container=$CONTAINER)"
