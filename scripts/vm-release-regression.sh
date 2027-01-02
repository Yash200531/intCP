#!/usr/bin/env bash
# D1 vm-release regression harness (local only).
#
# Exercises deploy/vm-release.sh in TEST_MODE against a fake base dir,
# a dummy previous release, a fake service controller (tiny node
# server on the app port), and a disposable local PostgreSQL (prod
# test DB seeded with a keepme row; candidate DBs must be separate,
# created, and dropped). No production system is touched.
#
# Coverage: freeze refusal; candidate-startup failure cleanup
# (staging removed, candidate env/DB/port cleaned, previous release
# still serving); prepare-only does NOT switch or restart; finalized
# release immutability (not writable); activate-only switching with
# running-identity verification; deploy-state last-known-good;
# already-active retry with slow restart readiness; broken-release
# auto-rollback with canonical (simulated loopback) recovery;
# older-commit activation refusal; symlink switch-failure injection
# (before-mv and after-mv) with rollback; interrupted prepare cleanup
# (SIGTERM during build); retention identity classification;
# backup-db.sh against a stub docker (protected-copy logic, no
# compose dependency); production secret markers never appear in logs.
# Rev2 (section 12): separate disposable candidate PG instance with
# SCRAM-authenticated candidate credentials; actual candidate-UID
# probes (sudo -u intcp-cand-test) against simulated production
# resources must be denied; cleanup-failure injection must fail loud;
# production-targeting DB override must be refused.
# Rev3 (section 13): restricted candidate role attributes + denied
# maintenance DB / CREATE DATABASE / CREATE ROLE; privileged-group
# probe for the actual candidate test user; build process-group
# survivor termination (test hook); crafted-tarball refusal;
# first-ever activation legacy fallback in a legacy-only rig;
# canonical IPv4 unverified-network acceptance vs definite-HTTP
# rollback; DEPLOY.md migration-order assertions.
# Rev4 (sections 13-14): candidate builds run through a fake
# SYSTEMD-RUN/SYSTEMCTL control plane (root-managed transient unit +
# simulated cgroup; the script never trusts a candidate-writable
# process-group identifier): sleeper-grandchild termination via unit
# stop, interruption unit cleanup; first-activation legacy fallback
# on PRE-SWITCH failure (candidate startup); first-activation
# canonical connectivity-only stays PENDING external verification
# (not healthy, no last-known-good) until an operator-supplied
# external verification is recorded; definite-HTTP first-activation
# failure falls back to legacy.
# Rev6 (section 17): actual systemd 259 VM evidence - numeric
# ExecMainCode (0 running, 1 exited with ExecMainStatus=exit code),
# --collect+failure status-vanish race, missing-unit inactive/dead
# success defaults, empty ControlGroup after exit, failed-unit
# retention without --collect. The fake control plane now mirrors
# those representations; deployer build units drop --collect,
# capture the cgroup while running, poll with a hard bound, then
# stop + reset-failed + LoadState-gone verification. Still a
# simulation - real runtime re-verification is the separately
# approved disposable VM test in DEPLOY.md, never claimed here.
# Rev7 (section 18): cleanup verification is positive-only - exact
# LoadState=not-found with show rc=0 plus cgroup.procs readable-empty
# or cgroup dir gone; empty/other LoadState, show communication
# failures and missing/unreadable cgroup.procs fail closed with
# distinct logs. The fake assumes a removed unit emits
# LoadState=not-found with rc=0 (ASSUMPTION to confirm on the VM
# probe in DEPLOY.md). Still simulated, never real runtime.
set -uo pipefail

REPO_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
TESTDIR="$(mktemp -d /tmp/intcp-vm-release-test.XXXXXX)"
BASE="$TESTDIR/base"
APP_PORT="${TEST_APP_PORT:-3300}"
CAND_PORT="${TEST_CAND_PORT:-3310}"
PGPORT="${TEST_PGPORT:-55498}"
PASS=0
FAIL=0
RUNN=0
LOGS=()
PGBIN=""
LAST_LOG=""

case "$TESTDIR" in
  /tmp/intcp-vm-release-test.*) ;;
  *) echo "refusing unsafe TESTDIR: $TESTDIR" >&2; exit 1 ;;
esac

cleanup_harness() {
  if [[ -f "$BASE/fake.pid" ]]; then
    kill "$(cat "$BASE/fake.pid")" 2>/dev/null || true
  fi
  # Fake-systemd leftovers (should already be stopped/removed): kill
  # any recorded cgroup pids and test sleepers so nothing survives.
  if [[ -n "${FAKE_SYSTEMD_ROOT:-}" && -d "${FAKE_SYSTEMD_ROOT:-/nonexistent}/cgroup" ]]; then
    local _f _pid
    while IFS= read -r _f; do
      [[ -f "$_f" ]] || continue
      while IFS= read -r _pid; do
        [[ "$_pid" =~ ^[0-9]+$ ]] && kill -9 "$_pid" 2>/dev/null || true
      done < "$_f"
    done < <(find "$FAKE_SYSTEMD_ROOT/cgroup" -name cgroup.procs 2>/dev/null)
  fi
  pkill -f '^sleep 300$' >/dev/null 2>&1 || true
  if [[ -n "$PGBIN" && -d "$TESTDIR/pgdata" ]]; then
    "$PGBIN/pg_ctl" -D "$TESTDIR/pgdata" -m fast stop >/dev/null 2>&1 || true
  fi
  if [[ -n "$PGBIN" && -d "$TESTDIR/pgdata-cand" ]]; then
    "$PGBIN/pg_ctl" -D "$TESTDIR/pgdata-cand" -m fast stop >/dev/null 2>&1 || true
  fi
  if [[ "${CAND_TEST_USER_CREATED:-0}" == "1" ]]; then
    sudo userdel "$CAND_TEST_USER" >/dev/null 2>&1 || true
  fi
  if [[ "${KEEP_TESTDIR:-}" != "1" ]]; then
    chmod -R u+w "$TESTDIR" 2>/dev/null || true # finalized releases are read-only by design
    rm -rf "$TESTDIR"
  else
    echo "kept TESTDIR=$TESTDIR"
  fi
}
trap cleanup_harness EXIT

pass() { PASS=$((PASS + 1)); printf 'PASS %s\n' "$1"; }
fail() { FAIL=$((FAIL + 1)); printf 'FAIL %s\n' "$1"; }
check() { # $1 label, rest = command expected to succeed
  local label="$1"; shift
  if "$@" >/dev/null 2>&1; then pass "$label"; else fail "$label"; fi
}
assert_eq() { # $1 label $2 expected $3 actual
  if [[ "$2" == "$3" ]]; then pass "$1"; else fail "$1 (expected=$2 actual=$3)"; fi
}
assert_contains() { # $1 label $2 file $3 needle
  if grep -Fq "$3" "$2" 2>/dev/null; then pass "$1"; else fail "$1 (needle missing in $2: $3)"; fi
}
assert_not_contains() { # $1 label $2 file $3 needle
  if grep -Fq "$3" "$2" 2>/dev/null; then fail "$1 (forbidden needle present: $3)"; else pass "$1"; fi
}

http_code() {
  curl -sS --max-time 5 -o /dev/null -w '%{http_code}' "http://127.0.0.1:$APP_PORT/api/health" 2>/dev/null || echo 000
}
current_of() { basename "$(readlink -f "$BASE/current" 2>/dev/null || echo none)"; }
cand_port_listening() {
  ss -ltn 2>/dev/null | grep -q "[:.]$CAND_PORT[[:space:]]" && echo yes || echo no
}
candidate_leftovers_clean() {
  [[ "$(cand_port_listening)" == "no" ]] || return 1
  local f
  for f in "$BASE"/shared/.candidate-env.*; do
    [[ -e "$f" ]] && return 1
  done
  return 0
}
prod_db_intact() {
  local n
  n="$(psql "$PROD_DB_URL" -tAc 'SELECT count(*) FROM keepme' 2>/dev/null | tr -d '[:space:]')"
  [[ "$n" == "1" ]]
}
fake_units_empty() {
  [[ -z "$(ls -A "$FAKE_SYSTEMD_ROOT/units" 2>/dev/null)" ]]
}
candidate_dbs_absent() { # $1 LIKE pattern, $2 optional admin URL (default: candidate instance)
  local n url="${2:-$CAND_ADMIN_URL}"
  n="$(psql "$url" -tAc "SELECT count(*) FROM pg_database WHERE datname LIKE '$1'" 2>/dev/null | tr -d '[:space:]')"
  [[ "$n" == "0" ]]
}

# ---------- disposable postgres ----------
PGBIN="$(dirname "$(command -v initdb 2>/dev/null || ls /usr/lib/postgresql/*/bin/initdb 2>/dev/null | head -n1)")"
[[ -n "$PGBIN" && -x "$PGBIN/initdb" ]] || { echo "postgres binaries not found" >&2; exit 1; }
CAND_PGPORT="${TEST_CAND_PGPORT:-55598}"
HARNESS_PG_PW="$(head -c 18 /dev/urandom | od -An -tx1 | tr -d ' \n')"
CAND_ADMIN_PW="$(head -c 18 /dev/urandom | od -An -tx1 | tr -d ' \n')"
CAND_PG_PW="$(head -c 18 /dev/urandom | od -An -tx1 | tr -d ' \n')"
printf '%s\n' "$HARNESS_PG_PW" > "$TESTDIR/pg-harness.pw"; chmod 600 "$TESTDIR/pg-harness.pw"
printf '%s\n' "$CAND_ADMIN_PW" > "$TESTDIR/pg-cand-admin.pw"; chmod 600 "$TESTDIR/pg-cand-admin.pw"
mkdir -p "$BASE/releases" "$BASE/shared/cache" "$BASE/shared/logs" "$TESTDIR/pgsock" "$TESTDIR/pgsock-cand"
"$PGBIN/initdb" -D "$TESTDIR/pgdata" -U harness -A scram-sha-256 --pwfile="$TESTDIR/pg-harness.pw" >/dev/null 2>&1 || { echo "initdb failed" >&2; exit 1; }
"$PGBIN/pg_ctl" -D "$TESTDIR/pgdata" -l "$TESTDIR/pg.log" \
  -o "-k $TESTDIR/pgsock -p $PGPORT -h 127.0.0.1 -F" start >/dev/null 2>&1 ||
  { echo "pg start failed" >&2; cat "$TESTDIR/pg.log" >&2; exit 1; }
# Rev2: SEPARATE disposable candidate PostgreSQL instance (own data
# dir, own superuser, own port, SCRAM auth). The candidate role and
# its password exist ONLY here; production instance has neither.
"$PGBIN/initdb" -D "$TESTDIR/pgdata-cand" -U cand_admin -A scram-sha-256 --pwfile="$TESTDIR/pg-cand-admin.pw" >/dev/null 2>&1 || { echo "cand initdb failed" >&2; exit 1; }
"$PGBIN/pg_ctl" -D "$TESTDIR/pgdata-cand" -l "$TESTDIR/pg-cand.log" \
  -o "-k $TESTDIR/pgsock-cand -p $CAND_PGPORT -h 127.0.0.1 -F" start >/dev/null 2>&1 ||
  { echo "cand pg start failed" >&2; cat "$TESTDIR/pg-cand.log" >&2; exit 1; }
MAINT_DB_URL="postgresql://harness:$HARNESS_PG_PW@127.0.0.1:$PGPORT/postgres"
PROD_DB_URL="postgresql://harness:$HARNESS_PG_PW@127.0.0.1:$PGPORT/intcp_prod_test"
CAND_ADMIN_URL="postgresql://cand_admin:$CAND_ADMIN_PW@127.0.0.1:$CAND_PGPORT/postgres"
psql "$MAINT_DB_URL" -q -c 'CREATE DATABASE intcp_prod_test' >/dev/null
psql "$PROD_DB_URL" -q -c 'CREATE TABLE keepme(x int); INSERT INTO keepme VALUES (1)' >/dev/null
psql "$CAND_ADMIN_URL" -q -c "CREATE ROLE intcp_cand LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS PASSWORD '$CAND_PG_PW'" >/dev/null
pass "setup: disposable postgres + seeded prod test DB"
pass "setup: separate disposable candidate postgres instance + candidate role"

# ---------- fake service (tiny server + control) ----------
cat > "$TESTDIR/fake-server.js" <<'EOFJS'
const http = require('http');
const fs = require('fs');
const path = require('path');
const port = Number(process.env.FAKE_PORT);
const broken = fs.existsSync(path.join(process.cwd(), '.fail-production'));
http.createServer((req, res) => {
  const p = (req.url || '').split('?')[0];
  if (p === '/api/health') {
    res.writeHead(broken ? 500 : 200, { 'Content-Type': 'application/json' });
    res.end(broken ? '{"status":"down"}' : '{"status":"ok"}');
  } else if (p === '/' || p === '/login') {
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end('<html><body>ok</body></html>');
  } else {
    res.writeHead(404); res.end('nf');
  }
}).listen(port, '127.0.0.1');
EOFJS
cat > "$TESTDIR/fake-control" <<'EOFCTL'
#!/usr/bin/env bash
# $1 = restart. Kills the old fake pid, optional delay, starts fresh
# from $INTCP_BASE_DIR/current (physical release dir = process cwd).
pidfile="$FAKE_PID_FILE"
if [[ -f "$pidfile" ]]; then
  old="$(cat "$pidfile" 2>/dev/null || true)"
  if [[ "$old" =~ ^[0-9]+$ ]]; then
    kill "$old" 2>/dev/null || true
    for i in $(seq 1 20); do kill -0 "$old" 2>/dev/null || break; sleep 0.2; done
    kill -9 "$old" 2>/dev/null || true
  fi
fi
sleep "${FAKE_RESTART_DELAY:-0}"
cd "$INTCP_BASE_DIR/current" || exit 1
FAKE_PORT="$FAKE_PORT" setsid node "$FAKE_SERVER_JS" >>"$FAKE_LOG" 2>&1 9>&- &
echo $! > "$pidfile"
EOFCTL
chmod +x "$TESTDIR/fake-control"

# ---------- fake systemd control plane (Rev4 build isolation) ----------
# Simulates the root-managed systemd-run/systemctl contract the
# deployer uses for candidate builds: a transient remain-after-exit
# unit with a cgroup pid list. The unit name is generated by the
# deployer (root script); this fake only records/controls it. The
# test hook sleeper (INTCP_TEST_BUILD_SPAWN_BG) is spawned by the
# fake supervisor inside the simulated cgroup, like a background
# child npm could spawn.
FAKE_SYSTEMD_ROOT="$TESTDIR/fake-systemd"
mkdir -p "$FAKE_SYSTEMD_ROOT/units" "$FAKE_SYSTEMD_ROOT/cgroup/fake.slice" "$FAKE_SYSTEMD_ROOT/bin"
cat > "$FAKE_SYSTEMD_ROOT/bin/systemd-run" <<'EOFRUN'
#!/usr/bin/env bash
set -uo pipefail
root="${INTCP_FAKE_SYSTEMD_ROOT:?INTCP_FAKE_SYSTEMD_ROOT unset}"
unit=""; wd=""; outspec=""; errspec=""
pipeflag=0; ptyflag=0; noblockflag=0; collectflag=0
declare -a envs=() orig_args=("$@")
while [[ $# -gt 0 ]]; do
  case "$1" in
    --unit=*) unit="${1#--unit=}";;
    --unit) shift; unit="${1:-}";;
    --pipe|-P) pipeflag=1;;
    --pty|-t) ptyflag=1;;
    --no-block) noblockflag=1;;
    --collect) collectflag=1;;
    -p) shift; case "${1:-}" in
          WorkingDirectory=*) wd="${1#WorkingDirectory=}";;
          StandardOutput=*) outspec="${1#StandardOutput=}";;
          StandardError=*) errspec="${1#StandardError=}";;
        esac;;
    -E) shift; envs+=("${1:-}");;
    --) shift; break;;
    -*) ;;
    *) break;;
  esac
  shift
done
# Rev5: mirror real systemd (257+) argument validation exactly, so
# the harness can never again pass with a combination real systemd
# rejects at startup.
if [[ ( $pipeflag == 1 || $ptyflag == 1 ) && $noblockflag == 1 ]]; then
  echo "--pty/--pipe is not compatible with --no-block." >&2; exit 1
fi
[[ -n "$unit" && $# -gt 0 ]] || { echo "fake systemd-run: bad args" >&2; exit 1; }
udir="$root/units/$unit"
cgdir="$root/cgroup/fake.slice/$unit.service"
mkdir -p "$udir" "$cgdir"
printf '%s\n' "${orig_args[@]}" > "$udir/systemd-run.args"
printf 'running\n' > "$udir/substate"
# Rev6/259: ExecMainCode is numeric 0 while running (was empty).
printf '0\n' > "$udir/execmaincode"
printf '%s\n' "$collectflag" > "$udir/collect"
# Rev6 hang hook: supervisor runs sleep 300 instead of the command
# so the deployer's bounded-poll timeout path can be exercised.
if [[ "${INTCP_TEST_BUILD_HANG:-0}" == "1" ]]; then printf '1\n' > "$udir/hang"; else printf '0\n' > "$udir/hang"; fi
printf '0\n' > "$udir/execmainstatus"
printf '0\n' > "$udir/mainpid"
: > "$cgdir/cgroup.procs"
cat > "$udir/supervisor.sh" <<'EOSUP'
#!/usr/bin/env bash
udir="$1"; cgdir="$2"; wd="$3"; bgflag="$4"; bgpidfile="$5"; shift 5
declare -a envs=()
while [[ "${1:-}" != "--" ]]; do envs+=("$1"); shift; done
shift
if [[ "$(cat "$udir/hang" 2>/dev/null)" == "1" ]]; then
  sleep 300 &
else
  ( cd "$wd" 2>/dev/null || exit 127; exec env -i PATH=/usr/local/bin:/usr/bin:/bin ${envs[@]+"${envs[@]}"} "$@" ) &
fi
leader=$!
printf '%s\n' "$leader" > "$udir/mainpid"
printf '%s\n' "$leader" >> "$cgdir/cgroup.procs"
if [[ "$bgflag" == "1" ]]; then
  sleep 300 &
  spid=$!
  printf '%s' "$spid" > "$bgpidfile"
  printf '%s\n' "$spid" >> "$cgdir/cgroup.procs"
fi
wait "$leader"; rc=$?
# Rev6/259: numeric ExecMainCode - 1 = exited with ExecMainStatus =
# exit code. A signal-killed leader (>=128) gets placeholder code 2
# in this simulator ONLY (its numeric mapping was not verified on
# the VM); the deployer must fail closed on it, which the Rev6
# checks exercise indirectly via real failure paths.
if [[ $rc -ge 128 ]]; then
  printf '2\n' > "$udir/execmaincode"; printf '%s\n' "$((rc - 128))" > "$udir/execmainstatus"
else
  printf '1\n' > "$udir/execmaincode"; printf '%s\n' "$rc" > "$udir/execmainstatus"
fi
# 259: failure is ActiveState=failed/SubState=failed (retained
# loaded until reset-failed when --collect is absent); success
# under --remain-after-exit is SubState=exited.
if [[ $rc -eq 0 ]]; then printf 'exited\n' > "$udir/substate"; else printf 'failed\n' > "$udir/substate"; fi
printf '0\n' > "$udir/mainpid"
# Rev6/259: --collect on a FAILED unit unloads it almost
# immediately (status vanishes before any poll can read it);
# without --collect the failed status above is retained.
if [[ $rc -ne 0 && "$(cat "$udir/collect" 2>/dev/null)" == "1" ]]; then
  rm -rf "$udir" "$cgdir"
fi
grep -vx "$leader" "$cgdir/cgroup.procs" > "$cgdir/cgroup.procs.tmp" 2>/dev/null || true
# If root already stopped/GC'd the unit, never recreate
# cgroup.procs - exiting processes do not recreate kernel
# cgroup files (Rev7 hook race guard).
[[ -d "$udir" ]] && mv "$cgdir/cgroup.procs.tmp" "$cgdir/cgroup.procs"
EOSUP
chmod +x "$udir/supervisor.sh"
bgflag="${INTCP_TEST_BUILD_SPAWN_BG:-0}"; bgpidfile="${INTCP_TEST_BG_PID_FILE:-/dev/null}"
outmode="none"; outpath=""; errmode="none"; errpath=""
case "$outspec" in append:*) outmode="append"; outpath="${outspec#append:}";; file:*) outmode="file"; outpath="${outspec#file:}";; esac
case "$errspec" in append:*) errmode="append"; errpath="${errspec#append:}";; file:*) errmode="file"; errpath="${errspec#file:}";; esac
case "$outmode/$errmode" in
  append/append) bash "$udir/supervisor.sh" "$udir" "$cgdir" "$wd" "$bgflag" "$bgpidfile" ${envs[@]+"${envs[@]}"} -- "$@" >>"$outpath" 2>>"$errpath" &;;
  append/file) bash "$udir/supervisor.sh" "$udir" "$cgdir" "$wd" "$bgflag" "$bgpidfile" ${envs[@]+"${envs[@]}"} -- "$@" >>"$outpath" 2>"$errpath" &;;
  file/append) bash "$udir/supervisor.sh" "$udir" "$cgdir" "$wd" "$bgflag" "$bgpidfile" ${envs[@]+"${envs[@]}"} -- "$@" >"$outpath" 2>>"$errpath" &;;
  file/file) bash "$udir/supervisor.sh" "$udir" "$cgdir" "$wd" "$bgflag" "$bgpidfile" ${envs[@]+"${envs[@]}"} -- "$@" >"$outpath" 2>"$errpath" &;;
  append/none) bash "$udir/supervisor.sh" "$udir" "$cgdir" "$wd" "$bgflag" "$bgpidfile" ${envs[@]+"${envs[@]}"} -- "$@" >>"$outpath" &;;
  file/none) bash "$udir/supervisor.sh" "$udir" "$cgdir" "$wd" "$bgflag" "$bgpidfile" ${envs[@]+"${envs[@]}"} -- "$@" >"$outpath" &;;
  none/append) bash "$udir/supervisor.sh" "$udir" "$cgdir" "$wd" "$bgflag" "$bgpidfile" ${envs[@]+"${envs[@]}"} -- "$@" 2>>"$errpath" &;;
  none/file) bash "$udir/supervisor.sh" "$udir" "$cgdir" "$wd" "$bgflag" "$bgpidfile" ${envs[@]+"${envs[@]}"} -- "$@" 2>"$errpath" &;;
  *) bash "$udir/supervisor.sh" "$udir" "$cgdir" "$wd" "$bgflag" "$bgpidfile" ${envs[@]+"${envs[@]}"} -- "$@" &;;
esac
echo "$!" > "$udir/supervisorpid"
for _i in $(seq 1 50); do [[ "$(cat "$udir/mainpid" 2>/dev/null)" != "0" ]] && break; sleep 0.1; done
exit 0
EOFRUN
cat > "$FAKE_SYSTEMD_ROOT/bin/systemctl" <<'EOFCTL2'
#!/usr/bin/env bash
set -uo pipefail
root="${INTCP_FAKE_SYSTEMD_ROOT:?INTCP_FAKE_SYSTEMD_ROOT unset}"
cmd="${1:-}"; [[ $# -gt 0 ]] && shift
case "$cmd" in
show)
  unit="${1:-}"; [[ $# -gt 0 ]] && shift
  props="ActiveState,SubState,MainPID,ExecMainCode,ExecMainStatus,ControlGroup"
  value_flag=0
  while [[ $# -gt 0 ]]; do
    case "$1" in
      --property=*) props="${1#--property=}";;
      --property) shift; props="${1:-}";;
      -p) shift; props="${1:-}";;
      --value) value_flag=1;;
    esac
    shift
  done
  # Rev7 hooks (LoadState shows only, cleanup-verification tests):
  if [[ ",$props," == *",LoadState,"* && "${INTCP_TEST_SHOW_COMM_FAIL:-0}" == "1" ]]; then
    echo "fake systemctl: injected LoadState show communication failure" >&2; exit 1
  fi
  udir="$root/units/$unit"
  # Rev6/259: showing a MISSING unit returns inactive/dead success
  # defaults (MainPID 0, Result=success, ExecMainCode=0,
  # ExecMainStatus=0, empty ControlGroup, LoadState=not-found),
  # exit 0 - exactly the defaults the VM test observed. Callers
  # must never read these as a successful build.
  # Rev7 ASSUMPTION to confirm on the VM probe: a removed unit
  # emits LoadState=not-found with exit status 0.
  if [[ -d "$udir" ]]; then
    sub="$(cat "$udir/substate" 2>/dev/null)"; code="$(cat "$udir/execmaincode" 2>/dev/null)"
    status="$(cat "$udir/execmainstatus" 2>/dev/null)"; mainpid="$(cat "$udir/mainpid" 2>/dev/null || echo 0)"
    loadstate="loaded"
  else
    sub="dead"; code="0"; status="0"; mainpid="0"; loadstate="not-found"
  fi
  if [[ ",$props," == *",LoadState,"* && "${INTCP_TEST_SHOW_LOADSTATE_EMPTY:-0}" == "1" ]]; then loadstate=""; fi
  active="active"; [[ "$sub" == "failed" ]] && active="failed"
  [[ "$sub" == "dead" ]] && active="inactive"
  # 259 Result for an exit-code failure is exit-code (verified).
  result="success"; [[ "$sub" == "failed" ]] && result="exit-code"
  # 259: ControlGroup is the cgroup path WHILE RUNNING and empty
  # after exit (verified both states on the VM).
  cg=""
  if [[ -d "$udir" && "$sub" == "running" ]]; then cg="/fake.slice/$unit.service"; fi
  IFS=',' read -ra plist <<< "$props"
  # Rev5 simulated ordering: without --value, Name=value lines are
  # emitted in REVERSE property order, so any caller relying on
  # output order instead of property names fails here. With
  # --value the raw values keep the requested order (single-
  # property callers such as MainPID lookups depend on that).
  if [[ $value_flag == 0 ]]; then
    for ((pi=${#plist[@]}-1; pi>=0; pi--)); do
      pr="${plist[$pi]}"
      case "$pr" in
        ActiveState) echo "ActiveState=$active";;
        SubState) echo "SubState=$sub";;
        MainPID) echo "MainPID=$mainpid";;
        Result) echo "Result=$result";;
        ExecMainCode) echo "ExecMainCode=$code";;
        ExecMainStatus) echo "ExecMainStatus=$status";;
        ControlGroup) echo "ControlGroup=$cg";;
        LoadState) echo "LoadState=$loadstate";;
        *) echo "$pr=";;
      esac
    done
  else
    for pr in "${plist[@]}"; do
      case "$pr" in
        ActiveState) echo "$active";;
        SubState) echo "$sub";;
        MainPID) echo "$mainpid";;
        Result) echo "$result";;
        ExecMainCode) echo "$code";;
        ExecMainStatus) echo "$status";;
        ControlGroup) echo "$cg";;
        LoadState) echo "$loadstate";;
        *) echo "";;
      esac
    done
  fi
  ;;
stop)
  unit="${1:-}"
  udir="$root/units/$unit"; cgdir="$root/cgroup/fake.slice/$unit.service"
  [[ -d "$udir" ]] || { echo "Unit $unit could not be found." >&2; exit 1; }
  declare -a members=()
  [[ -f "$cgdir/cgroup.procs" ]] && mapfile -t members < "$cgdir/cgroup.procs"
  for pid in ${members[@]+"${members[@]}"}; do
    [[ "$pid" =~ ^[0-9]+$ ]] && kill -TERM "$pid" 2>/dev/null || true
  done
  alive=""
  for _i in $(seq 1 25); do
    alive=""
    for pid in ${members[@]+"${members[@]}"}; do
      [[ "$pid" =~ ^[0-9]+$ ]] && kill -0 "$pid" 2>/dev/null && alive="$alive $pid"
    done
    [[ -z "$alive" ]] && break
    sleep 0.2
  done
  if [[ -n "$alive" ]]; then
    for pid in $alive; do kill -KILL "$pid" 2>/dev/null || true; done
    for _i in $(seq 1 25); do
      alive=""
      for pid in ${members[@]+"${members[@]}"}; do
        [[ "$pid" =~ ^[0-9]+$ ]] && kill -0 "$pid" 2>/dev/null && alive="$alive $pid"
      done
      [[ -z "$alive" ]] && break
      sleep 0.2
    done
  fi
  [[ -n "$alive" ]] && { echo "fake systemctl: survivors:$alive" >&2; exit 1; }
  # 259: stop resets ExecMainCode/ExecMainStatus to 0, then the
  # stopped transient unit is garbage-collected (gone).
  printf '0\n' > "$udir/execmaincode" 2>/dev/null || true
  printf '0\n' > "$udir/execmainstatus" 2>/dev/null || true
  # Rev7: let the supervisor finish its cgroup.procs rewrite
  # before stop cleanup/hooks, so its exit cannot recreate
  # cgroup.procs after a hook removed or chmodded it.
  sup_pid="$(cat "$udir/supervisorpid" 2>/dev/null || true)"
  if [[ "$sup_pid" =~ ^[0-9]+$ ]]; then
    for _i in $(seq 1 50); do kill -0 "$sup_pid" 2>/dev/null || break; sleep 0.1; done
  fi
  rm -rf "$udir"
  # Rev7 hooks: leave the cgroup dir behind with cgroup.procs
  # missing/unreadable so the deployer's positive cgroup
  # verification must fail closed (never treat as empty).
  if [[ "${INTCP_TEST_CGROUP_PROCS_MISSING:-0}" == "1" ]]; then
    rm -f "$cgdir/cgroup.procs"
  elif [[ "${INTCP_TEST_CGROUP_PROCS_UNREADABLE:-0}" == "1" ]]; then
    [[ -f "$cgdir/cgroup.procs" ]] && chmod 000 "$cgdir/cgroup.procs" 2>/dev/null || true
  else
    rm -rf "$cgdir"
  fi
  ;;
reset-failed)
  # 259: clears the failed state; the failed TRANSIENT unit is
  # then garbage-collected (gone). Missing units are fine.
  unit="${1:-}"
  rm -rf "$root/units/$unit"
  if [[ "${INTCP_TEST_CGROUP_PROCS_MISSING:-0}" != "1" && "${INTCP_TEST_CGROUP_PROCS_UNREADABLE:-0}" != "1" ]]; then
    rm -rf "$root/cgroup/fake.slice/$unit.service"
  fi
  ;;
is-active)
  unit="${1:-}"; udir="$root/units/$unit"
  if [[ -d "$udir" ]]; then echo active; exit 0; fi
  echo inactive; exit 3;;
*)
  echo "fake systemctl: unsupported command ${cmd:-<none>}" >&2; exit 1;;
esac
EOFCTL2
chmod +x "$FAKE_SYSTEMD_ROOT/bin/systemd-run" "$FAKE_SYSTEMD_ROOT/bin/systemctl"
export INTCP_FAKE_SYSTEMD_ROOT="$FAKE_SYSTEMD_ROOT"
export INTCP_TEST_SYSTEMD_RUN="$FAKE_SYSTEMD_ROOT/bin/systemd-run"
export INTCP_TEST_SYSTEMCTL="$FAKE_SYSTEMD_ROOT/bin/systemctl"
export INTCP_TEST_CGROUP_ROOT="$FAKE_SYSTEMD_ROOT/cgroup"
pass "setup: fake systemd-run/systemctl control plane ready"

# ---------- dummy previous release + shared env/state ----------
PREV_SHA="$(printf 'a%.0s' $(seq 1 40))"
MAIN_SHA="$(git -C "$REPO_ROOT" rev-parse HEAD)"
MAIN_COMMIT="$(git -C "$REPO_ROOT" log -1 --format=%ct)"
PREV_COMMIT=$((MAIN_COMMIT - 5000))
mkdir -p "$BASE/releases/$PREV_SHA/.next" "$BASE/shared/cache/$PREV_SHA"
printf 'fake-prev-build\n' > "$BASE/releases/$PREV_SHA/.next/BUILD_ID"
printf '{"name":"intcp"}\n' > "$BASE/releases/$PREV_SHA/package.json"
printf 'sha=%s\nbuilt_utc=2027-01-01T00:00:00Z\ncommit_unix=%s\n' "$PREV_SHA" "$PREV_COMMIT" \
  > "$BASE/releases/$PREV_SHA/.release-complete"
ln -s "$BASE/shared/cache/$PREV_SHA" "$BASE/releases/$PREV_SHA/.next/cache"
chmod 0555 "$BASE/releases/$PREV_SHA" "$BASE/releases/$PREV_SHA/.next"
chmod 0444 "$BASE/releases/$PREV_SHA/.next/BUILD_ID" "$BASE/releases/$PREV_SHA/package.json" \
  "$BASE/releases/$PREV_SHA/.release-complete"
ln -s "$BASE/releases/$PREV_SHA" "$BASE/current"

MARKER_SECRET="PROD_SECRET_MARKER_9f27c41b"
MARKER_SMTP="PROD_SMTP_MARKER_51ad07e2"
MARKER_TINY="PROD_TINY_MARKER_b830d6a4"
cat > "$BASE/shared/.env" <<EOFENV
DATABASE_URL=postgresql://harness@127.0.0.1:$PGPORT/intcp_prod_test
BETTER_AUTH_SECRET=$MARKER_SECRET
POSTGRES_USER=harness
SMTP_PASS=$MARKER_SMTP
TINYFISH_API_KEY=$MARKER_TINY
EOFENV
chmod 0640 "$BASE/shared/.env"
# Simulated legacy production env (/opt/intcp/.env, pre-migration path).
printf 'BETTER_AUTH_SECRET=%s\n' "$MARKER_SECRET" > "$BASE/.env"
chmod 0600 "$BASE/.env"
printf 'current_sha=%s\nprevious_sha=%s\nlast_known_good_sha=%s\nupdated_utc=2027-01-01T00:00:00Z\n' \
  "$PREV_SHA" "$PREV_SHA" "$PREV_SHA" > "$BASE/shared/deploy-state.env"

export INTCP_BASE_DIR="$BASE"
export INTCP_ENV_FILE="$BASE/shared/.env"
export INTCP_APP_PORT="$APP_PORT"
export INTCP_CANDIDATE_PORT="$CAND_PORT"
export INTCP_SERVICE_CONTROL="$TESTDIR/fake-control"
export INTCP_TEST_PID_FILE="$BASE/fake.pid"
export INTCP_TEST_CANONICAL=1
export INTCP_CANONICAL_BASE="http://127.0.0.1:$APP_PORT"
export FAKE_PORT="$APP_PORT"
export FAKE_PID_FILE="$BASE/fake.pid"
export FAKE_SERVER_JS="$TESTDIR/fake-server.js"
export FAKE_LOG="$TESTDIR/fake-service.log"
# Rev2: script test-mode candidate DB lives ONLY in the second instance.
export INTCP_TEST_CANDIDATE_ADMIN_URL="$CAND_ADMIN_URL"
export INTCP_TEST_CANDIDATE_PASSWORD="$CAND_PG_PW"
export INTCP_TEST_CANDIDATE_PGPORT="$CAND_PGPORT"
export INTCP_CANDIDATE_RUNTIME_DIR="$TESTDIR/cand-runtime"
export INTCP_CANDIDATE_USER="intcp-cand-test"

"$TESTDIR/fake-control" restart
for i in $(seq 1 20); do [[ "$(http_code)" == "200" ]] && break; sleep 0.5; done
assert_eq "setup: prev fake release healthy" "200" "$(http_code)"
assert_eq "setup: current is prev" "$PREV_SHA" "$(current_of)"
check "setup: prod test DB intact" prod_db_intact

# ---------- helpers ----------
run_case() {
  # $1 expect(ok|fail) $2 mode $3 tarball("" for none) $4 sha, rest = KEY=VAL env
  local expect="$1" mode="$2" tarball="$3" sha="$4"; shift 4
  RUNN=$((RUNN + 1))
  local logfile="$TESTDIR/run-$RUNN.log"
  LOGS+=("$logfile")
  local -a args=("$mode")
  [[ -n "$tarball" ]] && args+=("$tarball")
  (
    export INTCP_RELEASE_SHA="$sha"
    if [[ $# -gt 0 ]]; then export "$@"; fi
    bash "$REPO_ROOT/deploy/vm-release.sh" "${args[@]}" >"$logfile" 2>&1
  )
  local rc=$?
  LAST_LOG="$logfile"
  LAST_RC=$rc
  if [[ "$expect" == "ok" && $rc -eq 0 ]]; then
    pass "run$RUNN $mode ${sha:0:8} exited 0"
  elif [[ "$expect" == "fail" && $rc -ne 0 ]]; then
    pass "run$RUNN $mode ${sha:0:8} failed as expected rc=$rc"
  else
    fail "run$RUNN $mode ${sha:0:8} rc=$rc expected=$expect (log: $logfile)"
  fi
}

make_tarball() {
  # $1 sha $2 commit_unix $3 out — working tree snapshot, no build artifacts
  local src="$TESTDIR/src-$1"
  mkdir -p "$src"
  tar --exclude='.git' --exclude='node_modules' --exclude='.next' \
      --exclude='*.patch' --exclude='.intcp-release-commit' \
      -cf - -C "$REPO_ROOT" . | tar -xf - -C "$src"
  printf 'sha=%s\ncommit_unix=%s\n' "$1" "$2" > "$src/.intcp-release-commit"
  tar -czf "$3" -C "$src" .
  rm -rf "$src"
}

make_copy_release() {
  # $1 new sha $2 commit_unix $3 broken(0|1) — copy of MAIN release, re-finalized
  local d="$BASE/releases/$1"
  cp -a "$BASE/releases/$MAIN_SHA" "$d"
  chmod -R u+w "$d" 2>/dev/null || true
  rm -f "$d/.next/cache"
  mkdir -p "$BASE/shared/cache/$1"
  ln -s "$BASE/shared/cache/$1" "$d/.next/cache"
  printf 'sha=%s\nbuilt_utc=%s\ncommit_unix=%s\n' "$1" \
    "$(date -u +%Y-%m-%dT%H:%M:%SZ)" "$2" > "$d/.release-complete"
  if [[ "$3" == "1" ]]; then touch "$d/.fail-production"; fi
  find "$d" -type f -perm /111 -exec chmod 0555 {} +
  find "$d" -type f ! -perm /111 -exec chmod 0444 {} +
  find "$d" -type d -exec chmod 0555 {} +
}

remove_copy_release() {
  chmod -R u+w "$BASE/releases/$1" 2>/dev/null || true
  rm -rf "$BASE/releases/$1" "$BASE/shared/cache/$1"
}

MAIN_TAR="$TESTDIR/main.tar.gz"
make_tarball "$MAIN_SHA" "$MAIN_COMMIT" "$MAIN_TAR"
pass "setup: main tarball built"

# ---------- 1. deployment freeze refusal ----------
touch "$BASE/.deploy-freeze"
run_case fail --prepare-only "$MAIN_TAR" "$MAIN_SHA"
assert_contains "freeze: refusal logged" "$LAST_LOG" "deployment freeze active"
assert_eq "freeze: current unchanged" "$PREV_SHA" "$(current_of)"
# Rev5: during freeze ONLY approved manual preparation is allowed
# through the gate (candidate-startup fault still fails the run,
# but for the candidate reason, not the freeze); activation stays
# refused even with INTCP_ALLOW_DURING_FREEZE=1.
run_case fail --prepare-only "$MAIN_TAR" "$MAIN_SHA" INTCP_ALLOW_DURING_FREEZE=1 INTCP_TEST_CANDIDATE_FAIL=1
assert_contains "freeze-rev5: manual prepare-only allowed through freeze gate" "$LAST_LOG" "allowing ONLY the approved manual preparation"
assert_not_contains "freeze-rev5: manual prepare not freeze-refused" "$LAST_LOG" "refusing mode=prepare"
run_case fail --activate-only "" "$MAIN_SHA" INTCP_ALLOW_DURING_FREEZE=1
assert_contains "freeze-rev5: activation refused during freeze even with allow env" "$LAST_LOG" "refusing mode=activate"
assert_eq "freeze-rev5: current still unchanged" "$PREV_SHA" "$(current_of)"
rm -f "$BASE/.deploy-freeze"
pass "freeze: file removed by harness"

# ---------- 2. candidate startup failure during prepare ----------
run_case fail --prepare-only "$MAIN_TAR" "$MAIN_SHA" INTCP_TEST_CANDIDATE_FAIL=1
check "candfail: staging dir removed" test ! -d "$BASE/releases/$MAIN_SHA.staging"
check "candfail: no main release dir left" test ! -d "$BASE/releases/$MAIN_SHA"
check "candfail: candidate env/port/db cleaned" candidate_leftovers_clean
check "candfail: disposable candidate DB dropped" candidate_dbs_absent "intcp_cand_${MAIN_SHA:0:10}_%"
assert_eq "candfail: current still prev" "$PREV_SHA" "$(current_of)"
assert_eq "candfail: prev still healthy" "200" "$(http_code)"
check "candfail: prod DB intact" prod_db_intact

# ---------- 3. prepare-only: build+finalize, no switch, no restart ----------
PID_BEFORE="$(cat "$BASE/fake.pid" 2>/dev/null)"
run_case ok --prepare-only "$MAIN_TAR" "$MAIN_SHA"
assert_eq "prepare: current still prev (no activation)" "$PREV_SHA" "$(current_of)"
assert_eq "prepare: service pid unchanged (no restart)" "$PID_BEFORE" "$(cat "$BASE/fake.pid" 2>/dev/null)"
assert_eq "prepare: prev still healthy" "200" "$(http_code)"
check "prepare: release marker present" test -f "$BASE/releases/$MAIN_SHA/.release-complete"
check "prepare: release dir not writable" test ! -w "$BASE/releases/$MAIN_SHA"
check "prepare: marker not writable" test ! -w "$BASE/releases/$MAIN_SHA/.release-complete"
check "prepare: package.json not writable" test ! -w "$BASE/releases/$MAIN_SHA/package.json"
if touch "$BASE/releases/$MAIN_SHA/evil" 2>/dev/null; then
  fail "prepare: creating a file inside finalized release must fail"
  rm -f "$BASE/releases/$MAIN_SHA/evil"
else
  pass "prepare: creating a file inside finalized release fails (immutable)"
fi
assert_contains "prepare: candidate isolation logged" "$LAST_LOG" "prod_secret_in_candidate_env=no"
assert_contains "prepare: disposable candidate DB used" "$LAST_LOG" "disposable_db=intcp_cand_${MAIN_SHA:0:10}_"
assert_contains "prepare: candidate DB on separate disposable instance" "$LAST_LOG" "db_instance=separate-disposable"
check "prepare: disposable candidate DB dropped after validation" candidate_dbs_absent "intcp_cand_${MAIN_SHA:0:10}_%"
check "prepare: candidate leftovers cleaned" candidate_leftovers_clean
assert_contains "prepare: last-known-good still prev in state" "$BASE/shared/deploy-state.env" "last_known_good_sha=$PREV_SHA"
check "prepare: prod DB intact" prod_db_intact

# ---------- 4. activate-only: switch + identity + state ----------
run_case ok --activate-only "" "$MAIN_SHA"
assert_eq "activate: current is main" "$MAIN_SHA" "$(current_of)"
assert_eq "activate: health 200" "200" "$(http_code)"
ACTIVE_PID="$(cat "$BASE/fake.pid" 2>/dev/null)"
assert_eq "activate: running pid cwd is main release" \
  "$(readlink -f "$BASE/releases/$MAIN_SHA")" "$(readlink -f "/proc/$ACTIVE_PID/cwd" 2>/dev/null)"
assert_contains "activate: state last_known_good=main" "$BASE/shared/deploy-state.env" "last_known_good_sha=$MAIN_SHA"
assert_contains "activate: state previous=prev" "$BASE/shared/deploy-state.env" "previous_sha=$PREV_SHA"
check "activate: disposable candidate DB dropped" candidate_dbs_absent "intcp_cand_${MAIN_SHA:0:10}_%"
check "activate: prod DB intact" prod_db_intact

# ---------- 5. already-active retry with slow restart ----------
run_case ok --activate-only "" "$MAIN_SHA" FAKE_RESTART_DELAY=3
assert_eq "retry: current still main" "$MAIN_SHA" "$(current_of)"
assert_eq "retry: healthy after slow restart (readiness wait)" "200" "$(http_code)"
assert_contains "retry: already-active path logged" "$LAST_LOG" "already active"
check "retry: prod DB intact" prod_db_intact

# ---------- 6. broken release: auto-rollback + canonical recovery ----------
BROKEN_SHA="$(printf 'b%.0s' $(seq 1 40))"
make_copy_release "$BROKEN_SHA" $((MAIN_COMMIT + 100)) 1
run_case fail --activate-only "" "$BROKEN_SHA"
assert_contains "rollback: verified-ok logged" "$LAST_LOG" "rollback verified OK"
assert_contains "rollback: canonical recovery mentioned" "$LAST_LOG" "canonical"
assert_eq "rollback: current back to main" "$MAIN_SHA" "$(current_of)"
assert_eq "rollback: health 200 again" "200" "$(http_code)"
assert_contains "rollback: state last_known_good still main" "$BASE/shared/deploy-state.env" "last_known_good_sha=$MAIN_SHA"
check "rollback: candidate leftovers cleaned" candidate_leftovers_clean
remove_copy_release "$BROKEN_SHA"

# ---------- 7. older commit activation refused ----------
OLDER_SHA="$(printf 'c%.0s' $(seq 1 40))"
make_copy_release "$OLDER_SHA" $((MAIN_COMMIT - 1000)) 0
run_case fail --activate-only "" "$OLDER_SHA"
assert_contains "monotonic: older release refusal logged" "$LAST_LOG" "refusing older release"
assert_eq "monotonic: current still main" "$MAIN_SHA" "$(current_of)"
remove_copy_release "$OLDER_SHA"

# ---------- 8. symlink switch-failure injection (before-mv, after-mv) ----------
SWITCH_SHA="$(printf 'd%.0s' $(seq 1 40))"
make_copy_release "$SWITCH_SHA" $((MAIN_COMMIT + 200)) 0
run_case fail --activate-only "" "$SWITCH_SHA" INTCP_TEST_FAIL_SWITCH=before-mv
assert_contains "switchfail(before-mv): hook logged" "$LAST_LOG" "TEST HOOK before-mv"
assert_eq "switchfail(before-mv): current still main" "$MAIN_SHA" "$(current_of)"
assert_eq "switchfail(before-mv): health 200" "200" "$(http_code)"
run_case fail --activate-only "" "$SWITCH_SHA" INTCP_TEST_FAIL_SWITCH=after-mv
assert_contains "switchfail(after-mv): hook logged" "$LAST_LOG" "TEST HOOK after-mv"
assert_contains "switchfail(after-mv): rollback verified" "$LAST_LOG" "rollback verified OK"
assert_eq "switchfail(after-mv): current back to main" "$MAIN_SHA" "$(current_of)"
assert_eq "switchfail(after-mv): health 200" "200" "$(http_code)"
remove_copy_release "$SWITCH_SHA"

# ---------- 9. retention dry-run identity classification ----------
RET_LOG="$TESTDIR/retention.log"; LOGS+=("$RET_LOG")
bash "$REPO_ROOT/deploy/vm-release.sh" --retention-dry-run >"$RET_LOG" 2>&1
assert_contains "retention: main is current" "$RET_LOG" "$MAIN_SHA"
assert_contains "retention: KEEP current marked" "$RET_LOG" "KEEP (current)"
assert_contains "retention: last-known-good state line" "$RET_LOG" "last_known_good=$MAIN_SHA"
assert_contains "retention: state previous is the failed switch sha (explicit, then removed by harness cleanup)" "$RET_LOG" "previous=$SWITCH_SHA"
assert_contains "retention: prev kept via rollback window" "$RET_LOG" "KEEP (rollback window"
assert_contains "retention: dry-run deletes nothing" "$RET_LOG" "no files deleted"

# ---------- 10. backup-db.sh: stub docker, no compose dependency ----------
mkdir -p "$TESTDIR/fakebin" "$TESTDIR/protected" "$TESTDIR/backups"
cat > "$TESTDIR/fakebin/docker" <<'EOFD'
#!/usr/bin/env bash
if [[ "${1:-}" == "inspect" ]]; then exit 0; fi
if [[ "${1:-}" == "exec" ]]; then
  shift
  while [[ $# -gt 0 ]]; do
    tok="$1"
    case "$tok" in
      --) shift; break;;
      --detach|--interactive|--privileged|--tty) shift;;
      --detach-keys=*|--env=*|--env-file=*|--user=*|--workdir=*|--detach=*|--interactive=*|--privileged=*|--tty=*) shift;;
      --detach-keys|--env|--env-file|--user|--workdir) shift 2;;
      --*) echo "unknown flag: ${tok%%=*}" >&2; exit 125;;
      -*)
        chars="${tok#-}"; consumed_next=0; i=0
        while [[ $i -lt ${#chars} ]]; do
          c="${chars:i:1}"
          case "$c" in
            d|i|t) i=$((i+1));;
            e|u|w)
              if [[ $((i+1)) -lt ${#chars} ]]; then i=${#chars}; else consumed_next=1; i=$((i+1)); fi;;
            *) echo "unknown shorthand flag: '$c' in $tok" >&2; exit 125;;
          esac
        done
        shift
        if [[ "$consumed_next" == "1" && $# -gt 0 ]]; then shift; fi;;
      *) break;;
    esac
  done
  printf 'FAKEDUMPBYTES\n'; exit 0
fi
exit 1
EOFD
chmod +x "$TESTDIR/fakebin/docker"
cp "$REPO_ROOT/deploy/backup-db.sh" "$TESTDIR/protected/backup-db.sh"
chmod 0755 "$TESTDIR/protected/backup-db.sh"
BACKUP_LOG="$TESTDIR/backup-run.log"; LOGS+=("$BACKUP_LOG")
PATH="$TESTDIR/fakebin:$PATH" BACKUP_DIR="$TESTDIR/backups" \
  INTCP_POSTGRES_CONTAINER="intcp-postgres" \
  bash "$TESTDIR/protected/backup-db.sh" >"$BACKUP_LOG" 2>&1
BRC=$?
assert_eq "backup: stub-docker run exited 0" "0" "$BRC"
set -- "$TESTDIR"/backups/intcp-*.dump
if [[ -f "$1" ]]; then pass "backup: dump file written"; else fail "backup: dump file missing"; fi
assert_eq "backup: dump mode 600" "600" "$(stat -c %a "$1" 2>/dev/null)"
check "backup: dump content from container exec" grep -Fq 'FAKEDUMPBYTES' "$1"
assert_not_contains "backup: no docker compose command used" "$REPO_ROOT/deploy/backup-db.sh" "docker compose"
# Real `docker exec` has no -T shorthand (that flag exists only on
# `docker compose exec`); the fake docker above validates exec flags
# against the real supported set so this cannot silently pass again.
if "$TESTDIR/fakebin/docker" exec -T intcp-postgres true >"$TESTDIR/docker-t-reject.log" 2>&1; then
  fail "backup: fake docker rejects unsupported exec -T flag"
else
  pass "backup: fake docker rejects unsupported exec -T flag"
fi
check "backup: fake docker -T rejection names the flag" grep -Fq "unknown shorthand flag: 'T'" "$TESTDIR/docker-t-reject.log"
if "$TESTDIR/fakebin/docker" exec -i -e FOO=bar intcp-postgres true >/dev/null 2>&1; then
  pass "backup: fake docker accepts supported -i/-e exec flags"
else
  fail "backup: fake docker accepts supported -i/-e exec flags"
fi
assert_not_contains "backup: no unsupported docker exec -T in backup script" "$REPO_ROOT/deploy/backup-db.sh" "docker exec -T"
assert_not_contains "backup: no unsupported docker exec -T in vm-release" "$REPO_ROOT/deploy/vm-release.sh" "docker exec -T"
assert_contains "crontab: backup via root-owned installed path" "$REPO_ROOT/deploy/intcp-crontab.example" "/usr/local/lib/intcp/backup-db.sh"
assert_not_contains "crontab: backup not run from release tree" "$REPO_ROOT/deploy/intcp-crontab.example" "current && /bin/bash deploy/backup-db.sh"

# ---------- 11. interrupted prepare (SIGTERM during build) ----------
INT_SHA="$(printf 'f%.0s' $(seq 1 40))"
make_tarball "$INT_SHA" "$MAIN_COMMIT" "$TESTDIR/int.tar.gz"
INT_LOG="$TESTDIR/interrupt.log"; LOGS+=("$INT_LOG")
INTCP_RELEASE_SHA="$INT_SHA" setsid bash "$REPO_ROOT/deploy/vm-release.sh" \
  --prepare-only "$TESTDIR/int.tar.gz" >"$INT_LOG" 2>&1 &
IPID=$!
STAGING_SEEN=0
for i in $(seq 1 60); do
  if [[ -d "$BASE/releases/$INT_SHA.staging" ]]; then STAGING_SEEN=1; break; fi
  kill -0 "$IPID" 2>/dev/null || break
  sleep 1
done
assert_eq "interrupt: staging dir appeared" "1" "$STAGING_SEEN"
kill -TERM "-$IPID" 2>/dev/null || kill -TERM "$IPID" 2>/dev/null || true
wait "$IPID" 2>/dev/null
IRC=$?
if [[ $IRC -ne 0 ]]; then pass "interrupt: script exited non-zero rc=$IRC"; else fail "interrupt: script should exit non-zero"; fi
check "interrupt: staging cleaned by trap" test ! -d "$BASE/releases/$INT_SHA.staging"
check "rev4-interrupt: no fake systemd build unit survives interruption" fake_units_empty
check "interrupt: candidate leftovers cleaned" candidate_leftovers_clean
assert_eq "interrupt: current still main" "$MAIN_SHA" "$(current_of)"
assert_eq "interrupt: health still 200" "200" "$(http_code)"

# ---------- 12. Rev2 isolation probes: ACTUAL candidate UID + credentials ----------
# Independently tested here (local computer): a real separate Linux
# user (intcp-cand-test) and the real candidate PostgreSQL role
# (SCRAM password, exists only in the candidate instance) are used
# against simulated production resources. Configured-only items
# (prod systemd unit directives, docker disposable instance on the
# VM, root-owned layout) are asserted by grep below and labelled
# "rev2-configured" — they are NOT claimed as VM-tested.
CAND_TEST_USER="intcp-cand-test"
CAND_TEST_USER_CREATED=0
if id "$CAND_TEST_USER" >/dev/null 2>&1; then
  pass "rev2 setup: candidate test user already exists (actual UID)"
else
  if sudo useradd --system --no-create-home --shell /usr/sbin/nologin "$CAND_TEST_USER" >/dev/null 2>&1; then
    CAND_TEST_USER_CREATED=1
    pass "rev2 setup: dedicated candidate test user created (actual UID)"
  else
    fail "rev2 setup: cannot create candidate test user (actual UID required for Rev2 probes)"
  fi
fi
chmod 0711 "$TESTDIR"  # mktemp dirs are 0700; candidate UID needs path traversal (dirs inside decide read/write)
CAND_HOME_PROBE="$TESTDIR/cand-home-probe"
mkdir -p "$CAND_HOME_PROBE"
sudo chown "$CAND_TEST_USER:$CAND_TEST_USER" "$CAND_HOME_PROBE" 2>/dev/null || true
chmod 0700 "$CAND_HOME_PROBE" 2>/dev/null || true
as_cand() { sudo -u "$CAND_TEST_USER" env HOME="$CAND_HOME_PROBE" PATH="$PGBIN:/usr/bin:/bin" "$@"; }
expect_ok() { local label="$1"; shift; if "$@" >/dev/null 2>&1; then pass "$label"; else fail "$label (expected success)"; fi }
expect_fail() { local label="$1"; shift; if "$@" >/dev/null 2>&1; then fail "$label (expected denial, command succeeded)"; else pass "$label"; fi }

if id "$CAND_TEST_USER" >/dev/null 2>&1; then
  # --- database isolation with actual candidate credentials ---
  psql "$CAND_ADMIN_URL" -q -c 'CREATE DATABASE intcp_cand_probe' >/dev/null 2>&1
  psql "$CAND_ADMIN_URL" -q -c 'GRANT ALL PRIVILEGES ON DATABASE intcp_cand_probe TO intcp_cand' >/dev/null 2>&1
  PROBE_CAND_URL="postgresql://intcp_cand:$CAND_PG_PW@127.0.0.1:$CAND_PGPORT/intcp_cand_probe"
  assert_eq "rev2: candidate credentials work in candidate instance (sanity)" "1" \
    "$(psql "$PROBE_CAND_URL" -tAc 'SELECT 1' 2>/dev/null | tr -d '[:space:]')"
  expect_ok "rev2: actual candidate UID + credentials connect to candidate instance" \
    as_cand "$PGBIN/psql" "$PROBE_CAND_URL" -tAc 'SELECT 1'
  expect_fail "rev2: candidate credentials DENIED on production instance (prod db)" \
    as_cand "$PGBIN/psql" "postgresql://intcp_cand:$CAND_PG_PW@127.0.0.1:$PGPORT/intcp_prod_test" -tAc 'SELECT 1'
  expect_fail "rev2: candidate credentials DENIED on production instance (postgres db)" \
    as_cand "$PGBIN/psql" "postgresql://intcp_cand:$CAND_PG_PW@127.0.0.1:$PGPORT/postgres" -tAc 'SELECT 1'
  assert_eq "rev2: candidate role is not superuser in its instance" "f" \
    "$(psql "$CAND_ADMIN_URL" -tAc "SELECT rolsuper FROM pg_roles WHERE rolname='intcp_cand'" 2>/dev/null | tr -d '[:space:]')"
  assert_eq "rev2: candidate role does not exist in production instance" "0" \
    "$(psql "$MAINT_DB_URL" -tAc "SELECT count(*) FROM pg_roles WHERE rolname='intcp_cand'" 2>/dev/null | tr -d '[:space:]')"

  # --- OS isolation with actual candidate UID ---
  expect_fail "rev2: candidate UID cannot read shared prod env (root:www-data 0640 model)" \
    as_cand cat "$BASE/shared/.env"
  expect_fail "rev2: candidate UID cannot read legacy prod env" \
    as_cand cat "$BASE/.env"
  FAKE_PID_NOW="$(cat "$BASE/fake.pid" 2>/dev/null || true)"
  if [[ "$FAKE_PID_NOW" =~ ^[0-9]+$ ]]; then
    expect_fail "rev2: candidate UID cannot read production process environ (/proc)" \
      as_cand cat "/proc/$FAKE_PID_NOW/environ"
  else
    fail "rev2: fake prod pid unavailable for /proc environ probe"
  fi
  expect_fail "rev2: candidate UID cannot create files in finalized release" \
    as_cand touch "$BASE/releases/$MAIN_SHA/rev2-probe"
  expect_fail "rev2: candidate UID has no write access to release marker" \
    as_cand test -w "$BASE/releases/$MAIN_SHA/.release-complete"
  expect_fail "rev2: candidate UID cannot replace current symlink" \
    as_cand ln -sf "$BASE/releases/$MAIN_SHA" "$BASE/current-rev2-probe"
  expect_fail "rev2: candidate UID cannot write deploy state" \
    as_cand bash -c "echo probe >> '$BASE/shared/deploy-state.env'"
  mkdir -p "$TESTDIR/rootbin-sim"
  printf '#!/usr/bin/env bash\necho sim\n' > "$TESTDIR/rootbin-sim/vm-release.sh"
  chmod 0755 "$TESTDIR/rootbin-sim" "$TESTDIR/rootbin-sim/vm-release.sh"
  expect_fail "rev2: candidate UID cannot modify privileged script copy" \
    as_cand bash -c "echo probe >> '$TESTDIR/rootbin-sim/vm-release.sh'"
  expect_fail "rev2: candidate UID cannot delete privileged script copy" \
    as_cand rm -f "$TESTDIR/rootbin-sim/vm-release.sh"
  mkdir -p "$TESTDIR/backups-sim"
  printf 'simdump\n' > "$TESTDIR/backups-sim/intcp-sim.dump"
  chmod 0700 "$TESTDIR/backups-sim"; chmod 0600 "$TESTDIR/backups-sim/intcp-sim.dump"
  expect_fail "rev2: candidate UID cannot read backups (0700 model)" \
    as_cand cat "$TESTDIR/backups-sim/intcp-sim.dump"
  # Positive control: candidate-group env file (root:candidate 0640
  # model used by the prod script) IS readable by the candidate UID.
  SIM_CAND_ENV="$TESTDIR/sim-candidate.env"
  printf 'DATABASE_URL=postgresql://intcp_cand:probe@127.0.0.1:%s/intcp_cand_probe\n' "$CAND_PGPORT" > "$SIM_CAND_ENV"
  sudo chgrp "$CAND_TEST_USER" "$SIM_CAND_ENV" >/dev/null 2>&1 || true
  chmod 0640 "$SIM_CAND_ENV"
  expect_ok "rev2: candidate UID CAN read candidate-group env (0640 model, positive control)" \
    as_cand cat "$SIM_CAND_ENV"

  psql "$CAND_ADMIN_URL" -q -c 'DROP DATABASE IF EXISTS intcp_cand_probe WITH (FORCE)' >/dev/null 2>&1
  check "rev2: probe DB removed from candidate instance" candidate_dbs_absent "intcp_cand_probe"
else
  fail "rev2: candidate UID probes skipped - user unavailable (isolation NOT independently tested)"
fi

# --- configured isolation assertions (grep-level; Gate 2 verifies on VM) ---
assert_contains "rev2-configured: systemd candidate User directive" "$REPO_ROOT/deploy/vm-release.sh" 'User=$CANDIDATE_USER'
assert_not_contains "rev2-configured: no systemd www-data candidate user" "$REPO_ROOT/deploy/vm-release.sh" 'User=www-data'
assert_contains "rev2-configured: InaccessiblePaths for prod secrets" "$REPO_ROOT/deploy/vm-release.sh" "InaccessiblePaths"
assert_contains "rev2-configured: ProtectProc invisible" "$REPO_ROOT/deploy/vm-release.sh" "ProtectProc=invisible"
assert_contains "rev2-configured: disposable cache BindPaths" "$REPO_ROOT/deploy/vm-release.sh" "BindPaths="
assert_contains "rev2-configured: separate disposable PG container lifecycle" "$REPO_ROOT/deploy/vm-release.sh" "CANDIDATE_PG_CONTAINER"
assert_contains "rev2-configured: database override refused" "$REPO_ROOT/deploy/vm-release.sh" "override is unsupported"
assert_not_contains "rev2-configured: no prod-derived candidate DB URL" "$REPO_ROOT/deploy/vm-release.sh" 'CANDIDATE_DB_URL="$scheme://'
assert_contains "rev2-configured: candidate env root:candidate 0640" "$REPO_ROOT/deploy/vm-release.sh" 'chown root:"$CANDIDATE_GROUP"'

# --- cleanup failure must fail loud (injected drop failure) ---
CLEANFAIL_SHA="$(printf 'e%.0s' $(seq 1 40))"
make_copy_release "$CLEANFAIL_SHA" $((MAIN_COMMIT + 300)) 0
run_case fail --activate-only "" "$CLEANFAIL_SHA" INTCP_TEST_CLEANUP_FAIL=1
assert_contains "rev2-cleanup: loud cleanup failure logged" "$LAST_LOG" "cleanup FAILED"
assert_contains "rev2-cleanup: validation treated as failed (fail-closed)" "$LAST_LOG" "treating validation as FAILED"
assert_eq "rev2-cleanup: current unchanged (main)" "$MAIN_SHA" "$(current_of)"
check "rev2-cleanup: prod DB intact" prod_db_intact
LEFT_NAME="$(psql "$CAND_ADMIN_URL" -tAc "SELECT datname FROM pg_database WHERE datname LIKE 'intcp_cand_${CLEANFAIL_SHA:0:10}_%' LIMIT 1" 2>/dev/null | tr -d '[:space:]')"
if [[ -n "$LEFT_NAME" ]]; then
  pass "rev2-cleanup: injected failure really left disposable DB (hook effective)"
  psql "$CAND_ADMIN_URL" -q -c "DROP DATABASE IF EXISTS \"$LEFT_NAME\" WITH (FORCE)" >/dev/null 2>&1
else
  fail "rev2-cleanup: injected failure left no DB (hook ineffective - probe invalid)"
fi
check "rev2-cleanup: harness manual removal verified gone" candidate_dbs_absent "intcp_cand_${CLEANFAIL_SHA:0:10}_%"
remove_copy_release "$CLEANFAIL_SHA"

# --- production-targeting DB override must be refused ---
run_case fail --prepare-only "$MAIN_TAR" "$MAIN_SHA" "INTCP_CANDIDATE_DATABASE_URL=postgresql://harness:$HARNESS_PG_PW@127.0.0.1:$PGPORT/intcp_prod_test"
assert_contains "rev2-override: production-targeting override refused" "$LAST_LOG" "override is unsupported"
assert_eq "rev2-override: current unchanged" "$MAIN_SHA" "$(current_of)"
check "rev2-override: prod DB intact" prod_db_intact

# ---------- 13. Rev3 targeted regressions ----------
# (1) Restricted candidate role in the disposable instance: exact
# attributes, denied maintenance-DB connect, denied CREATE
# DATABASE/ROLE, allowed own owned DB. (2) Actual candidate test
# user in no privileged group. (3) Build survivor termination via
# the test hook. (4) Crafted tarball refusal. (5) First-ever
# activation legacy fallback (legacy-only rig). (6) Canonical
# unverified-network acceptance vs definite-HTTP rollback.
# (7) Configured-only grep assertions + DEPLOY.md order.
if id "$CAND_TEST_USER" >/dev/null 2>&1; then
  assert_eq "rev3: candidate role attributes all restricted (f,f,f,f,f)" "f,f,f,f,f" \
    "$(psql "$CAND_ADMIN_URL" -tAc "SELECT (CASE WHEN rolsuper THEN 't' ELSE 'f' END) || ',' || (CASE WHEN rolcreatedb THEN 't' ELSE 'f' END) || ',' || (CASE WHEN rolcreaterole THEN 't' ELSE 'f' END) || ',' || (CASE WHEN rolreplication THEN 't' ELSE 'f' END) || ',' || (CASE WHEN rolbypassrls THEN 't' ELSE 'f' END) FROM pg_roles WHERE rolname='intcp_cand'" 2>/dev/null | tr -d '[:space:]')"
  psql "$CAND_ADMIN_URL" -q -c 'CREATE DATABASE intcp_cand_rev3probe OWNER intcp_cand' >/dev/null 2>&1
  REV3_URL="postgresql://intcp_cand:$CAND_PG_PW@127.0.0.1:$CAND_PGPORT/intcp_cand_rev3probe"
  expect_ok "rev3: candidate credentials connect to own owned DB" \
    psql "$REV3_URL" -tAc 'SELECT 1'
  expect_ok "rev3: candidate can create tables in own owned DB" \
    psql "$REV3_URL" -q -c 'CREATE TABLE rev3t(x int)'
  expect_fail "rev3: candidate DENIED connect to maintenance postgres DB in candidate instance" \
    psql "postgresql://intcp_cand:$CAND_PG_PW@127.0.0.1:$CAND_PGPORT/postgres" -tAc 'SELECT 1'
  expect_fail "rev3: candidate cannot CREATE DATABASE (NOCREATEDB)" \
    psql "$REV3_URL" -q -c 'CREATE DATABASE rev3_evil_db'
  expect_fail "rev3: candidate cannot CREATE ROLE (NOCREATEROLE)" \
    psql "$REV3_URL" -q -c 'CREATE ROLE rev3_evil_role'
  rev3_groups_clean() {
    local g; g="$(id -nG "$CAND_TEST_USER" 2>/dev/null)"
    [[ -n "$g" ]] || return 1
    case " $g " in *" sudo "*|*" wheel "*|*" docker "*|*" lxd "*|*" adm "*|*" operator "*) return 1 ;; esac
  }
  check "rev3: actual candidate test user in no privileged group" rev3_groups_clean
  psql "$CAND_ADMIN_URL" -q -c 'DROP DATABASE IF EXISTS intcp_cand_rev3probe WITH (FORCE)' >/dev/null 2>&1
  check "rev3: probe DB removed from candidate instance" candidate_dbs_absent "intcp_cand_rev3probe"
else
  fail "rev3: candidate test user unavailable - restricted-role/group probes NOT independently tested"
fi

# --- build background-survivor termination (test hook) ---
BG_SHA="$(printf '9%.0s' $(seq 1 40))"
make_tarball "$BG_SHA" "$MAIN_COMMIT" "$TESTDIR/bg.tar.gz"
run_case ok --prepare-only "$TESTDIR/bg.tar.gz" "$BG_SHA" INTCP_TEST_BUILD_SPAWN_BG=1 "INTCP_TEST_BG_PID_FILE=$TESTDIR/bg-sleeper.pid"
assert_contains "rev4-build: survivor termination logged" "$LAST_LOG" "background processes survived candidate build command exit"
assert_contains "rev4-build: survivors terminated via systemd cgroup stop logged" "$LAST_LOG" "background survivors terminated via systemd cgroup stop and verified gone"
check "rev4-build: fake systemd unit/cgroup cleaned after build" fake_units_empty
BG_PID="$(cat "$TESTDIR/bg-sleeper.pid" 2>/dev/null || true)"
if [[ "$BG_PID" =~ ^[0-9]+$ ]] && ! kill -0 "$BG_PID" 2>/dev/null; then
  pass "rev4-build: sleeper grandchild dead after build completion"
else
  fail "rev4-build: sleeper grandchild still alive or pidfile invalid (pid=$BG_PID)"
  [[ "$BG_PID" =~ ^[0-9]+$ ]] && kill -9 "$BG_PID" 2>/dev/null || true
fi
check "rev4-build: no sleep 300 processes remain" bash -c '! pgrep -f "^sleep 300$" >/dev/null 2>&1'
assert_eq "rev4-build: current unchanged (prepare-only)" "$MAIN_SHA" "$(current_of)"
chmod -R u+w "$BASE/releases/$BG_SHA" 2>/dev/null || true
rm -rf "$BASE/releases/$BG_SHA" "$BASE/shared/cache/$BG_SHA"

# --- crafted tarball refusal (escaping symlink + dotdot member) ---
TARVICTIM="$TESTDIR/tar-victim"
mkdir -p "$TARVICTIM/shared"
printf 'VICTIMSTATE\n' > "$TARVICTIM/shared/deploy-state.env"
TSHA_E="$(printf '1%.0s' $(seq 1 40))"
TSHA_D="$(printf '2%.0s' $(seq 1 40))"
python3 - "$TESTDIR/evil-link.tar.gz" "$TESTDIR/evil-dotdot.tar.gz" "$TSHA_E" "$TSHA_D" "$MAIN_COMMIT" "$TARVICTIM/shared" <<'PYEOF'
import io, sys, tarfile
link_tar, dot_tar, sha_e, sha_d, commit_unix, victim = sys.argv[1:7]
def add_bytes(t, name, data):
    ti = tarfile.TarInfo(name); ti.size = len(data); ti.mode = 0o644
    t.addfile(ti, io.BytesIO(data))
def add_commit(t, sha):
    add_bytes(t, ".intcp-release-commit", ("sha=%s\ncommit_unix=%s\n" % (sha, commit_unix)).encode())
with tarfile.open(link_tar, "w:gz") as t:
    add_bytes(t, "package.json", b'{"name":"intcp"}\n')
    add_commit(t, sha_e)
    li = tarfile.TarInfo("esc"); li.type = tarfile.SYMTYPE; li.linkname = victim; t.addfile(li)
    add_bytes(t, "esc/pwned.txt", b"PWNED\n")
with tarfile.open(dot_tar, "w:gz") as t:
    add_bytes(t, "package.json", b'{"name":"intcp"}\n')
    add_commit(t, sha_d)
    add_bytes(t, "../evil.txt", b"EVIL\n")
PYEOF
pass "rev3 setup: crafted tarballs built"
run_case fail --prepare-only "$TESTDIR/evil-link.tar.gz" "$TSHA_E"
assert_contains "rev3-tar: escaping symlink tarball refused" "$LAST_LOG" "tarball member validation FAILED"
check "rev3-tar: victim not written through symlink" test ! -e "$TARVICTIM/pwned.txt"
assert_eq "rev3-tar: victim state unchanged" "VICTIMSTATE" "$(cat "$TARVICTIM/shared/deploy-state.env" 2>/dev/null)"
check "rev3-tar: staging cleaned after refusal" test ! -d "$BASE/releases/$TSHA_E.staging"
run_case fail --prepare-only "$TESTDIR/evil-dotdot.tar.gz" "$TSHA_D"
assert_contains "rev3-tar: dotdot tarball refused" "$LAST_LOG" "tarball member validation FAILED"
check "rev3-tar: dotdot escape file absent" test ! -e "$BASE/releases/evil.txt"
check "rev3-tar: dotdot escape file absent at base" test ! -e "$BASE/evil.txt"
assert_eq "rev3-tar: current unchanged" "$MAIN_SHA" "$(current_of)"

# --- first-ever activation: legacy fallback in a legacy-only rig ---
LEGACY_BASE="$TESTDIR/base-legacy"
LEGACY_PORT="3320"
mkdir -p "$LEGACY_BASE/.next" "$LEGACY_BASE/shared/cache" "$LEGACY_BASE/shared/logs" "$LEGACY_BASE/releases"
printf '{"name":"intcp"}\n' > "$LEGACY_BASE/package.json"
printf 'legacy-build\n' > "$LEGACY_BASE/.next/BUILD_ID"
printf 'DATABASE_URL=postgresql://harness@127.0.0.1:%s/intcp_prod_test\nBETTER_AUTH_SECRET=%s\n' "$PGPORT" "$MARKER_SECRET" > "$LEGACY_BASE/shared/.env"
chmod 0640 "$LEGACY_BASE/shared/.env"
printf 'BETTER_AUTH_SECRET=%s\n' "$MARKER_SECRET" > "$LEGACY_BASE/.env"
chmod 0600 "$LEGACY_BASE/.env"
# Deliberately NO current symlink and NO deploy-state.env: first migration.
cat > "$TESTDIR/fake-control-legacy" <<'EOFCTL'
#!/usr/bin/env bash
pidfile="$FAKE_PID_FILE"
if [[ -f "$pidfile" ]]; then
  old="$(cat "$pidfile" 2>/dev/null || true)"
  if [[ "$old" =~ ^[0-9]+$ ]]; then
    kill "$old" 2>/dev/null || true
    for i in $(seq 1 20); do kill -0 "$old" 2>/dev/null || break; sleep 0.2; done
    kill -9 "$old" 2>/dev/null || true
  fi
fi
cd "$INTCP_BASE_DIR/current" 2>/dev/null || cd "$INTCP_LEGACY_DIR" || exit 1
FAKE_PORT="$FAKE_PORT" setsid node "$FAKE_SERVER_JS" >>"$FAKE_LOG" 2>&1 9>&- &
echo $! > "$pidfile"
EOFCTL
chmod +x "$TESTDIR/fake-control-legacy"
FIRST_SHA="$(printf '7%.0s' $(seq 1 40))"
cp -a "$BASE/releases/$MAIN_SHA" "$LEGACY_BASE/releases/$FIRST_SHA"
chmod -R u+w "$LEGACY_BASE/releases/$FIRST_SHA" 2>/dev/null || true
rm -f "$LEGACY_BASE/releases/$FIRST_SHA/.next/cache"
mkdir -p "$LEGACY_BASE/shared/cache/$FIRST_SHA"
ln -s "$LEGACY_BASE/shared/cache/$FIRST_SHA" "$LEGACY_BASE/releases/$FIRST_SHA/.next/cache"
printf 'sha=%s\nbuilt_utc=%s\ncommit_unix=%s\n' "$FIRST_SHA" "$(date -u +%Y-%m-%dT%H:%M:%SZ)" $((MAIN_COMMIT + 999)) > "$LEGACY_BASE/releases/$FIRST_SHA/.release-complete"
find "$LEGACY_BASE/releases/$FIRST_SHA" -type f -perm /111 -exec chmod 0555 {} +
find "$LEGACY_BASE/releases/$FIRST_SHA" -type f ! -perm /111 -exec chmod 0444 {} +
find "$LEGACY_BASE/releases/$FIRST_SHA" -type d -exec chmod 0555 {} +
INTCP_BASE_DIR="$LEGACY_BASE" INTCP_LEGACY_DIR="$LEGACY_BASE" FAKE_PORT="$LEGACY_PORT" \
  FAKE_PID_FILE="$LEGACY_BASE/fake.pid" FAKE_SERVER_JS="$TESTDIR/fake-server.js" \
  FAKE_LOG="$TESTDIR/fake-legacy.log" "$TESTDIR/fake-control-legacy" restart
for i in $(seq 1 20); do
  [[ "$(curl -sS --max-time 3 -o /dev/null -w '%{http_code}' "http://127.0.0.1:$LEGACY_PORT/api/health" 2>/dev/null)" == "200" ]] && break
  sleep 0.5
done
assert_eq "rev3-legacy setup: legacy tree healthy" "200" \
  "$(curl -sS --max-time 3 -o /dev/null -w '%{http_code}' "http://127.0.0.1:$LEGACY_PORT/api/health" 2>/dev/null || echo 000)"
run_case fail --activate-only "" "$FIRST_SHA" \
  "INTCP_BASE_DIR=$LEGACY_BASE" "INTCP_ENV_FILE=$LEGACY_BASE/shared/.env" \
  "INTCP_LEGACY_DIR=$LEGACY_BASE" "INTCP_SERVICE_CONTROL=$TESTDIR/fake-control-legacy" \
  "INTCP_TEST_PID_FILE=$LEGACY_BASE/fake.pid" "FAKE_PORT=$LEGACY_PORT" \
  "FAKE_PID_FILE=$LEGACY_BASE/fake.pid" "FAKE_SERVER_JS=$TESTDIR/fake-server.js" \
  "FAKE_LOG=$TESTDIR/fake-legacy.log" "INTCP_CANDIDATE_PORT=3330" \
  "INTCP_APP_PORT=$LEGACY_PORT" "INTCP_CANONICAL_BASE=http://127.0.0.1:$LEGACY_PORT" \
  INTCP_TEST_CANONICAL=1 "INTCP_CANDIDATE_RUNTIME_DIR=$TESTDIR/cand-runtime-legacy" \
  INTCP_TEST_FAIL_SWITCH=after-mv
assert_contains "rev3-legacy: first-activation fallback triggered" "$LAST_LOG" "FIRST-ACTIVATION FALLBACK"
assert_contains "rev3-legacy: legacy fallback verified logged" "$LAST_LOG" "legacy fallback VERIFIED"
assert_contains "rev3-legacy: no false last-known-good claim logged" "$LAST_LOG" "NO last-known-good release recorded"
check "rev3-legacy: current symlink absent after fallback" test ! -L "$LEGACY_BASE/current"
check "rev3-legacy: no fabricated deploy-state file" test ! -f "$LEGACY_BASE/shared/deploy-state.env"
assert_eq "rev3-legacy: legacy tree serving health 200" "200" \
  "$(curl -sS --max-time 3 -o /dev/null -w '%{http_code}' "http://127.0.0.1:$LEGACY_PORT/api/health" 2>/dev/null || echo 000)"
LEGACY_PID="$(cat "$LEGACY_BASE/fake.pid" 2>/dev/null || true)"
assert_eq "rev3-legacy: serving pid cwd is legacy tree" \
  "$(readlink -f "$LEGACY_BASE")" "$(readlink -f "/proc/$LEGACY_PID/cwd" 2>/dev/null)"
kill "$LEGACY_PID" 2>/dev/null || true

# --- canonical: definite HTTP non-200 rolls back; connectivity-only accepted ---
cat > "$TESTDIR/canonical-stub.js" <<'EOFJS'
const http = require('http');
let n = 0;
http.createServer((req, res) => {
  n++;
  if (n === 1) { res.writeHead(503, { 'Content-Type': 'text/plain' }); res.end('stub-first-503'); }
  else { res.writeHead(200, { 'Content-Type': 'application/json' }); res.end('{"status":"ok"}'); }
}).listen(3340, '127.0.0.1');
EOFJS
setsid node "$TESTDIR/canonical-stub.js" >"$TESTDIR/canonical-stub.log" 2>&1 9>&- &
STUB_PID=$!
for i in $(seq 1 20); do ss -ltn 2>/dev/null | grep -q '[:.]3340[[:space:]]' && break; sleep 0.5; done
HTTP_SHA="$(printf '6%.0s' $(seq 1 40))"
make_copy_release "$HTTP_SHA" $((MAIN_COMMIT + 500)) 0
run_case fail --activate-only "" "$HTTP_SHA" "INTCP_CANONICAL_BASE=http://127.0.0.1:3340"
assert_contains "rev3-canonical: definite HTTP failure logged" "$LAST_LOG" "canonical HTTP check failed after switch"
assert_contains "rev3-canonical: rollback verified after HTTP failure" "$LAST_LOG" "rollback verified OK"
assert_eq "rev3-canonical: current rolled back to main" "$MAIN_SHA" "$(current_of)"
kill "$STUB_PID" 2>/dev/null || true
remove_copy_release "$HTTP_SHA"
UNV_SHA="$(printf '8%.0s' $(seq 1 40))"
make_copy_release "$UNV_SHA" $((MAIN_COMMIT + 600)) 0
run_case ok --activate-only "" "$UNV_SHA" "INTCP_CANONICAL_BASE=http://127.0.0.1:33999"
assert_contains "rev3-canonical: unverified-network accepted logged" "$LAST_LOG" "canonical check unverified-network after switch"
assert_contains "rev3-canonical: activation recorded with unverified-network" "$LAST_LOG" "canonical=unverified-network"
assert_eq "rev3-canonical: current is unverified-network release" "$UNV_SHA" "$(current_of)"
assert_eq "rev3-canonical: health 200 despite canonical connectivity failure" "200" "$(http_code)"
run_case ok --activate-only "" "$MAIN_SHA" INTCP_ALLOW_ROLLBACK=1
assert_eq "rev3-canonical: main restored as current" "$MAIN_SHA" "$(current_of)"
remove_copy_release "$UNV_SHA"

# --- Rev4: first-activation pre-switch failure + external canonical gate ---
# Fresh legacy-only rig (no current symlink, no deploy-state), like
# section 13e but exercising Rev4 paths.
LEGACY2_BASE="$TESTDIR/base-legacy2"
LEGACY2_PORT="3345"
mkdir -p "$LEGACY2_BASE/.next" "$LEGACY2_BASE/shared/cache" "$LEGACY2_BASE/shared/logs" "$LEGACY2_BASE/releases"
printf '{"name":"intcp"}\n' > "$LEGACY2_BASE/package.json"
printf 'legacy2-build\n' > "$LEGACY2_BASE/.next/BUILD_ID"
printf 'DATABASE_URL=postgresql://harness@127.0.0.1:%s/intcp_prod_test\nBETTER_AUTH_SECRET=%s\n' "$PGPORT" "$MARKER_SECRET" > "$LEGACY2_BASE/shared/.env"
chmod 0640 "$LEGACY2_BASE/shared/.env"
printf 'BETTER_AUTH_SECRET=%s\n' "$MARKER_SECRET" > "$LEGACY2_BASE/.env"
chmod 0600 "$LEGACY2_BASE/.env"
cat > "$TESTDIR/fake-control-legacy2" <<'EOFCTL'
#!/usr/bin/env bash
pidfile="$FAKE_PID_FILE"
if [[ -f "$pidfile" ]]; then
  old="$(cat "$pidfile" 2>/dev/null || true)"
  if [[ "$old" =~ ^[0-9]+$ ]]; then
    kill "$old" 2>/dev/null || true
    for i in $(seq 1 20); do kill -0 "$old" 2>/dev/null || break; sleep 0.2; done
    kill -9 "$old" 2>/dev/null || true
  fi
fi
cd "$INTCP_BASE_DIR/current" 2>/dev/null || cd "$INTCP_LEGACY_DIR" || exit 1
FAKE_PORT="$FAKE_PORT" setsid node "$FAKE_SERVER_JS" >>"$FAKE_LOG" 2>&1 9>&- &
echo $! > "$pidfile"
EOFCTL
chmod +x "$TESTDIR/fake-control-legacy2"
legacy2_env() {
  echo "INTCP_BASE_DIR=$LEGACY2_BASE INTCP_ENV_FILE=$LEGACY2_BASE/shared/.env INTCP_LEGACY_DIR=$LEGACY2_BASE INTCP_SERVICE_CONTROL=$TESTDIR/fake-control-legacy2 INTCP_TEST_PID_FILE=$LEGACY2_BASE/fake.pid FAKE_PORT=$LEGACY2_PORT FAKE_PID_FILE=$LEGACY2_BASE/fake.pid FAKE_SERVER_JS=$TESTDIR/fake-server.js FAKE_LOG=$TESTDIR/fake-legacy2.log INTCP_CANDIDATE_PORT=3355 INTCP_APP_PORT=$LEGACY2_PORT INTCP_TEST_CANONICAL=1 INTCP_CANDIDATE_RUNTIME_DIR=$TESTDIR/cand-runtime-legacy2"
}
legacy2_restart() {
  INTCP_BASE_DIR="$LEGACY2_BASE" INTCP_LEGACY_DIR="$LEGACY2_BASE" FAKE_PORT="$LEGACY2_PORT" \
    FAKE_PID_FILE="$LEGACY2_BASE/fake.pid" FAKE_SERVER_JS="$TESTDIR/fake-server.js" \
    FAKE_LOG="$TESTDIR/fake-legacy2.log" "$TESTDIR/fake-control-legacy2" restart
  for _i in $(seq 1 20); do
    [[ "$(curl -sS --max-time 3 -o /dev/null -w '%{http_code}' "http://127.0.0.1:$LEGACY2_PORT/api/health" 2>/dev/null)" == "200" ]] && break
    sleep 0.5
  done
}
legacy2_health() {
  curl -sS --max-time 3 -o /dev/null -w '%{http_code}' "http://127.0.0.1:$LEGACY2_PORT/api/health" 2>/dev/null || echo 000
}
make_legacy2_release() { # $1 sha $2 commit_unix
  local d="$LEGACY2_BASE/releases/$1"
  cp -a "$BASE/releases/$MAIN_SHA" "$d"
  chmod -R u+w "$d" 2>/dev/null || true
  rm -f "$d/.next/cache"
  mkdir -p "$LEGACY2_BASE/shared/cache/$1"
  ln -s "$LEGACY2_BASE/shared/cache/$1" "$d/.next/cache"
  printf 'sha=%s\nbuilt_utc=%s\ncommit_unix=%s\n' "$1" "$(date -u +%Y-%m-%dT%H:%M:%SZ)" "$2" > "$d/.release-complete"
  find "$d" -type f -perm /111 -exec chmod 0555 {} +
  find "$d" -type f ! -perm /111 -exec chmod 0444 {} +
  find "$d" -type d -exec chmod 0555 {} +
}
FIRST2_SHA="$(printf '9%.0s' $(seq 1 40))"
make_legacy2_release "$FIRST2_SHA" $((MAIN_COMMIT + 1100))
legacy2_restart
assert_eq "rev4-legacy2 setup: legacy tree healthy" "200" "$(legacy2_health)"

# (a) PRE-SWITCH failure: candidate startup fails -> legacy restored,
#     no switch ever happened, no state fabricated.
run_case fail --activate-only "" "$FIRST2_SHA" $(legacy2_env) "INTCP_CANONICAL_BASE=http://127.0.0.1:$LEGACY2_PORT" INTCP_TEST_CANDIDATE_FAIL=1
assert_contains "rev4-pre-switch: candidate-startup stage logged" "$LAST_LOG" "stage=candidate-startup"
assert_contains "rev4-pre-switch: first-activation fallback triggered" "$LAST_LOG" "FIRST-ACTIVATION FALLBACK"
assert_contains "rev4-pre-switch: legacy fallback verified" "$LAST_LOG" "legacy fallback VERIFIED"
check "rev4-pre-switch: current symlink absent (never switched)" test ! -L "$LEGACY2_BASE/current"
check "rev4-pre-switch: no fabricated deploy-state" test ! -f "$LEGACY2_BASE/shared/deploy-state.env"
assert_eq "rev4-pre-switch: legacy tree serving health 200" "200" "$(legacy2_health)"
LEGACY2_PID="$(cat "$LEGACY2_BASE/fake.pid" 2>/dev/null || true)"
assert_eq "rev4-pre-switch: serving pid cwd is legacy tree" \
  "$(readlink -f "$LEGACY2_BASE")" "$(readlink -f "/proc/$LEGACY2_PID/cwd" 2>/dev/null)"
kill "$LEGACY2_PID" 2>/dev/null || true

# (b) First activation + VM-local canonical connectivity-only failure:
#     serving, but NOT healthy, NO last-known-good recorded (exit 5).
run_case fail --activate-only "" "$FIRST2_SHA" $(legacy2_env) "INTCP_CANONICAL_BASE=http://127.0.0.1:33997"
assert_contains "rev4-pending: pending-external-canonical logged" "$LAST_LOG" "PENDING EXTERNAL CANONICAL VERIFICATION"
assert_eq "rev4-pending: new release is current and serving" "$FIRST2_SHA" "$(basename "$(readlink -f "$LEGACY2_BASE/current" 2>/dev/null || echo none)")"
assert_eq "rev4-pending: loopback health 200 on new release" "200" "$(legacy2_health)"
check "rev4-pending: no deploy-state recorded (not healthy yet)" test ! -f "$LEGACY2_BASE/shared/deploy-state.env"
# Operator verifies externally, then records via already-active rerun.
run_case ok --activate-only "" "$FIRST2_SHA" $(legacy2_env) "INTCP_CANONICAL_BASE=http://127.0.0.1:33997" INTCP_EXTERNAL_CANONICAL_VERIFIED=1
assert_contains "rev4-pending: external verification accepted on rerun" "$LAST_LOG" "operator-supplied external canonical verification accepted"
assert_contains "rev4-pending: last-known-good recorded after external verification" "$LEGACY2_BASE/shared/deploy-state.env" "last_known_good_sha=$FIRST2_SHA"
LEGACY2_PID="$(cat "$LEGACY2_BASE/fake.pid" 2>/dev/null || true)"
kill "$LEGACY2_PID" 2>/dev/null || true

# (c) Reset to never-activated legacy, then definite-HTTP canonical
#     failure on first activation -> legacy fallback (not pending).
rm -f "$LEGACY2_BASE/current" "$LEGACY2_BASE/shared/deploy-state.env"
legacy2_restart
assert_eq "rev4-legacy2 reset: legacy tree healthy again" "200" "$(legacy2_health)"
cat > "$TESTDIR/canonical-503.js" <<'EOFJS'
const http = require('http');
let n = 0;
http.createServer((req, res) => {
  n++;
  if (n === 1) { res.writeHead(503, { 'Content-Type': 'text/plain' }); res.end('first-503'); }
  else { res.writeHead(200, { 'Content-Type': 'application/json' }); res.end('{"status":"ok"}'); }
}).listen(3350, '127.0.0.1');
EOFJS
setsid node "$TESTDIR/canonical-503.js" >"$TESTDIR/canonical-503.log" 2>&1 9>&- &
STUB503_PID=$!
for _i in $(seq 1 20); do ss -ltn 2>/dev/null | grep -q '[:.]3350[[:space:]]' && break; sleep 0.5; done
FIRST3_SHA="$(printf 'e%.0s' $(seq 1 40))"
make_legacy2_release "$FIRST3_SHA" $((MAIN_COMMIT + 1200))
run_case fail --activate-only "" "$FIRST3_SHA" $(legacy2_env) "INTCP_CANONICAL_BASE=http://127.0.0.1:3350"
assert_contains "rev4-canonical503: definite HTTP failure logged" "$LAST_LOG" "canonical HTTP check failed after switch"
assert_contains "rev4-canonical503: legacy fallback verified" "$LAST_LOG" "legacy fallback VERIFIED"
check "rev4-canonical503: current symlink absent after fallback" test ! -L "$LEGACY2_BASE/current"
check "rev4-canonical503: no fabricated deploy-state" test ! -f "$LEGACY2_BASE/shared/deploy-state.env"
assert_eq "rev4-canonical503: legacy tree serving health 200" "200" "$(legacy2_health)"
LEGACY2_PID="$(cat "$LEGACY2_BASE/fake.pid" 2>/dev/null || true)"
assert_eq "rev4-canonical503: serving pid cwd is legacy tree" \
  "$(readlink -f "$LEGACY2_BASE")" "$(readlink -f "/proc/$LEGACY2_PID/cwd" 2>/dev/null)"
kill "$LEGACY2_PID" 2>/dev/null || true
kill "$STUB503_PID" 2>/dev/null || true
check "rev4-legacy2: no fake systemd units left" fake_units_empty

# --- configured-only assertions (Gate 2 verifies on the VM) ---
assert_not_contains "rev3-configured: POSTGRES_USER is not the candidate app user" "$REPO_ROOT/deploy/vm-release.sh" 'POSTGRES_USER="$CANDIDATE_DB_USER"'
assert_contains "rev3-configured: separate bootstrap POSTGRES_USER" "$REPO_ROOT/deploy/vm-release.sh" 'POSTGRES_USER="$bootstrap_user"'
assert_contains "rev3-configured: restricted role attributes in bootstrap SQL" "$REPO_ROOT/deploy/vm-release.sh" "NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS"
assert_contains "rev3-configured: PUBLIC revoke on disposable DB" "$REPO_ROOT/deploy/vm-release.sh" "REVOKE ALL ON DATABASE"
assert_contains "rev3-configured: privileged groups refused" "$REPO_ROOT/deploy/vm-release.sh" "sudo wheel docker lxd adm operator"
assert_contains "rev3-configured: sudo rights refused" "$REPO_ROOT/deploy/vm-release.sh" "may run the following commands"
assert_contains "rev3-configured: isolated build command helper used" "$REPO_ROOT/deploy/vm-release.sh" "run_candidate_build_command"
assert_contains "rev3-configured: tarball member validation" "$REPO_ROOT/deploy/vm-release.sh" "validate_tarball_members"
assert_contains "rev3-configured: nofollow tree chown" "$REPO_ROOT/deploy/vm-release.sh" "chown_tree_nofollow"
assert_not_contains "rev3-configured: no recursive chown in deployer" "$REPO_ROOT/deploy/vm-release.sh" "chown -R"
assert_not_contains "rev3-configured: no recursive chmod in deployer" "$REPO_ROOT/deploy/vm-release.sh" "chmod -R"
assert_contains "rev3-configured: canonical IPv4 forced" "$REPO_ROOT/deploy/vm-release.sh" "curl -4"
assert_contains "rev3-configured: unverified-network handling" "$REPO_ROOT/deploy/vm-release.sh" "unverified-network"
assert_contains "rev3-configured: legacy fallback present" "$REPO_ROOT/deploy/vm-release.sh" "fallback_to_legacy_first_activation"
assert_contains "rev3-docs: Gate 2 first in DEPLOY.md" "$REPO_ROOT/deploy/DEPLOY.md" "Gate 2 read-only inspection first"
rev3_deploy_order_ok() {
  local f="$REPO_ROOT/deploy/DEPLOY.md" a b c d e g
  a="$(grep -nF "Gate 2 read-only inspection first" "$f" | head -n1 | cut -d: -f1)"
  b="$(grep -nF "Final review and explicit approval" "$f" | head -n1 | cut -d: -f1)"
  c="$(grep -nF "Disable the legacy deployment workflow" "$f" | head -n1 | cut -d: -f1)"
  d="$(grep -nF "**Migration preparation**" "$f" | head -n1 | cut -d: -f1)"
  e="$(grep -nF "**Controlled activation**" "$f" | head -n1 | cut -d: -f1)"
  g="$(grep -nF "**Workflow re-enablement**" "$f" | head -n1 | cut -d: -f1)"
  [[ "$a" =~ ^[0-9]+$ && "$b" =~ ^[0-9]+$ && "$c" =~ ^[0-9]+$ && "$d" =~ ^[0-9]+$ && "$e" =~ ^[0-9]+$ && "$g" =~ ^[0-9]+$ ]] && \
    [[ $a -lt $b && $b -lt $c && $c -lt $d && $d -lt $e && $e -lt $g ]]
}
check "rev3-docs: migration order Gate2 > approval > disable > prep > activation > re-enable" rev3_deploy_order_ok

# Rev4 configured-only assertions (real systemd checked at Gate 2)
assert_not_contains "rev4-configured: no candidate-writable pgid file in deployer" "$REPO_ROOT/deploy/vm-release.sh" "pgidfile"
assert_not_contains "rev4-configured: no BUILD_PGID trust in deployer" "$REPO_ROOT/deploy/vm-release.sh" "BUILD_PGID"
assert_not_contains "rev4-configured: no BUILD_PID trust in deployer" "$REPO_ROOT/deploy/vm-release.sh" "BUILD_PID"
assert_contains "rev4-configured: build unit generated by root script" "$REPO_ROOT/deploy/vm-release.sh" "intcp-cand-build-"
assert_contains "rev4-configured: remain-after-exit cgroup unit" "$REPO_ROOT/deploy/vm-release.sh" "remain-after-exit"
assert_contains "rev4-configured: KillMode control-group" "$REPO_ROOT/deploy/vm-release.sh" "KillMode=control-group"
assert_contains "rev4-configured: unit stop+verify helper" "$REPO_ROOT/deploy/vm-release.sh" "stop_build_unit_and_verify"
assert_contains "rev4-configured: systemd status polling (ExecMainStatus)" "$REPO_ROOT/deploy/vm-release.sh" "ExecMainStatus"
assert_contains "rev4-configured: absolute prod systemd-run path" "$REPO_ROOT/deploy/vm-release.sh" "/usr/bin/systemd-run"
assert_contains "rev4-configured: any-stage first-activation fallback helper" "$REPO_ROOT/deploy/vm-release.sh" "first_activation_fallback_if_needed"
assert_contains "rev4-configured: pre-switch candidate-startup stage" "$REPO_ROOT/deploy/vm-release.sh" "candidate-startup"
assert_contains "rev4-configured: external canonical gate env" "$REPO_ROOT/deploy/vm-release.sh" "INTCP_EXTERNAL_CANONICAL_VERIFIED"
assert_contains "rev4-configured: pending external canonical state" "$REPO_ROOT/deploy/vm-release.sh" "PENDING EXTERNAL CANONICAL VERIFICATION"
check "rev4-configured: no fake systemd build unit survives full harness" fake_units_empty

# ---------- 15. Gate2: production shared env group contract + cron ----------
# Production shared env is root:www-data 0640 (group www-data, NEVER
# intcp-cand); the candidate env is a separate disposable per-run
# file (root:candidate-group 0640). Simulated here with the actual
# candidate test UID against a file set to the exact production
# contract, plus a www-data positive control.
SIM_PROD_ENV="$TESTDIR/sim-prod-shared.env"
cp "$BASE/shared/.env" "$SIM_PROD_ENV"
sudo chown root:www-data "$SIM_PROD_ENV" >/dev/null 2>&1
sudo chmod 0640 "$SIM_PROD_ENV" >/dev/null 2>&1
assert_eq "gate2-env: simulated prod shared env is root:www-data 0640" "root:www-data 640" \
  "$(stat -c '%U:%G %a' "$SIM_PROD_ENV" 2>/dev/null)"
if id "$CAND_TEST_USER" >/dev/null 2>&1; then
  expect_fail "gate2-env: candidate UID DENIED prod shared env (root:www-data 0640)" \
    as_cand cat "$SIM_PROD_ENV"
  expect_ok "gate2-env: www-data user CAN read prod shared env (positive control)" \
    sudo -u www-data cat "$SIM_PROD_ENV"
else
  fail "gate2-env: candidate test UID unavailable - env group probe NOT independently tested"
fi
assert_contains "gate2-env: deployer validates prod env ownership fail-closed" "$REPO_ROOT/deploy/vm-release.sh" "validate_prod_env_ownership"
assert_contains "gate2-env: prod shared env contract root:www-data in deployer" "$REPO_ROOT/deploy/vm-release.sh" "root:www-data 0640"
assert_not_contains "gate2-env: deployer never chowns PROD shared env to candidate group" "$REPO_ROOT/deploy/vm-release.sh" 'chown root:"$CANDIDATE_GROUP" "$ENV_FILE"'
assert_contains "gate2-env: candidate-group chown applies only to disposable candidate env" "$REPO_ROOT/deploy/vm-release.sh" 'chown root:"$CANDIDATE_GROUP" "$CANDIDATE_ENV_FILE"'
assert_contains "gate2-cron: purge job preserved at 03:15 in crontab example" "$REPO_ROOT/deploy/intcp-crontab.example" "15 3 * * *"
assert_contains "gate2-cron: backup job preserved at 03:30 in crontab example" "$REPO_ROOT/deploy/intcp-crontab.example" "30 3 * * *"
assert_not_contains "gate2-cron: DEPLOY never runs release-tree backup script as root" "$REPO_ROOT/deploy/DEPLOY.md" "sudo ./deploy/backup-db.sh"
assert_contains "gate2-cron: DEPLOY installs crontab example root-owned" "$REPO_ROOT/deploy/DEPLOY.md" "/usr/local/lib/intcp/intcp-crontab.example"
assert_contains "gate2-cron: DEPLOY preserves existing root crontab lines" "$REPO_ROOT/deploy/DEPLOY.md" "Root crontab migration (safe, D1)"
assert_not_contains "gate2-cron: deployer never edits crontab" "$REPO_ROOT/deploy/vm-release.sh" "crontab -"

# ---------- 16. Rev5: real systemd compatibility (simulated control plane, NOT real runtime) ----------
# These checks prove the deployer no longer emits the argument
# combination real systemd 257 rejects, parses systemctl show by
# property name (the fake emits reverse-ordered Name=value lines),
# and handles real ExecMainCode representations. The fake control
# plane remains a SIMULATION - real systemd-run execution on the
# VM (systemd 259) is the separately-approved compat test in
# DEPLOY.md, never claimed as done here.
assert_not_contains "rev5-compat: no pipe with no-block combination in deployer" "$REPO_ROOT/deploy/vm-release.sh" "--pipe --no-block"
assert_not_contains "rev5-compat: no pty with no-block combination in deployer" "$REPO_ROOT/deploy/vm-release.sh" "--pty --no-block"
assert_contains "rev5-compat: build stdout routed by unit property" "$REPO_ROOT/deploy/vm-release.sh" "StandardOutput=append:"
assert_contains "rev5-compat: build stderr routed by unit property" "$REPO_ROOT/deploy/vm-release.sh" "StandardError=append:"
assert_contains "rev5-compat: systemctl show parsed by property name" "$REPO_ROOT/deploy/vm-release.sh" "parse_build_unit_show"
assert_contains "rev5-compat: real killed/dumped ExecMainCode handled" "$REPO_ROOT/deploy/vm-release.sh" "killed|dumped|signal"
assert_contains "rev5-compat: show requested without positional --value reliance" "$REPO_ROOT/deploy/vm-release.sh" "ExecMainCode,ExecMainStatus,ControlGroup"
expect_fail "rev5-fake: fake systemd-run rejects pipe+no-block like real systemd 257" "$FAKE_SYSTEMD_ROOT/bin/systemd-run" --unit=intcp-cand-build-t-999999-1 --collect --remain-after-exit --pipe --no-block -- /bin/true
expect_fail "rev5-fake: fake systemd-run rejects pty+no-block like real systemd 257" "$FAKE_SYSTEMD_ROOT/bin/systemd-run" --unit=intcp-cand-build-t-999999-2 --collect --remain-after-exit --pty --no-block -- /bin/true
check "rev5-compat: no fake systemd unit survives rev5 checks" fake_units_empty
assert_contains "rev5-docs: DEPLOY secure env copy preserving original" "$REPO_ROOT/deploy/DEPLOY.md" "install -o root -g www-data -m 0640 /opt/intcp/.env /opt/intcp/shared/.env"
assert_contains "rev5-docs: DEPLOY legacy env original remains untouched" "$REPO_ROOT/deploy/DEPLOY.md" "legacy original remains untouched"
assert_contains "rev5-docs: DEPLOY purge cron switch only after recorded activation" "$REPO_ROOT/deploy/DEPLOY.md" "only after the first activation is recorded"
assert_contains "rev5-docs: DEPLOY cron legacy restore config" "$REPO_ROOT/deploy/DEPLOY.md" "crontab.legacy-d1"
assert_contains "rev5-docs: DEPLOY systemd compat test prepared" "$REPO_ROOT/deploy/DEPLOY.md" "intcp-compat-test"
assert_contains "rev5-docs: DEPLOY compat test separate approval required" "$REPO_ROOT/deploy/DEPLOY.md" "separate approval required"

# ---------- 17. Rev6: systemd 259 runtime representations (simulated, NOT real runtime) ----------
assert_not_contains "rev6-compat: build unit invocation carries no --collect" "$REPO_ROOT/deploy/vm-release.sh" '--unit="$unit" --collect'
assert_contains "rev6-compat: numeric ExecMainCode 1 (exited) handled" "$REPO_ROOT/deploy/vm-release.sh" "1|exited"
assert_contains "rev6-compat: bounded build polling configured" "$REPO_ROOT/deploy/vm-release.sh" "BUILD_MAX_POLLS"
assert_contains "rev6-compat: build poll timeout fails closed" "$REPO_ROOT/deploy/vm-release.sh" "build poll timeout"
assert_contains "rev6-compat: vanished unit defaults never read as success" "$REPO_ROOT/deploy/vm-release.sh" "vanished (inactive/dead defaults)"
assert_contains "rev6-compat: cgroup captured while running" "$REPO_ROOT/deploy/vm-release.sh" "accept_build_cgroup"
assert_contains "rev6-compat: failed state reset explicitly after stop" "$REPO_ROOT/deploy/vm-release.sh" "reset-failed"
assert_contains "rev6-compat: leftover unit verified gone by LoadState" "$REPO_ROOT/deploy/vm-release.sh" "LoadState"
assert_contains "rev7-docs: DEPLOY Rev7 retest prepared not executed" "$REPO_ROOT/deploy/DEPLOY.md" "Rev7 systemd-run real-runtime retest (prepared"
assert_contains "rev6-docs: DEPLOY retest numeric expectations" "$REPO_ROOT/deploy/DEPLOY.md" "ExecMainCode=1"
assert_contains "rev7-docs: DEPLOY retest reset-failed cleanup" "$REPO_ROOT/deploy/DEPLOY.md" "reset-failed intcp-ai-rev7-fail7"
# Missing-unit defaults exactly as observed on systemd 259.
"$FAKE_SYSTEMD_ROOT/bin/systemctl" show intcp-cand-build-rev6missing-999999-1 --property=ActiveState,SubState,MainPID,Result,ExecMainCode,ExecMainStatus,ControlGroup,LoadState > "$TESTDIR/rev6-missing.txt" 2>/dev/null
check "rev6-fake: missing unit ActiveState=inactive default" grep -Fxq "ActiveState=inactive" "$TESTDIR/rev6-missing.txt"
check "rev6-fake: missing unit SubState=dead default" grep -Fxq "SubState=dead" "$TESTDIR/rev6-missing.txt"
check "rev6-fake: missing unit ExecMainCode=0/Result=success defaults" grep -Fxq "ExecMainCode=0" "$TESTDIR/rev6-missing.txt"
check "rev6-fake: missing unit LoadState=not-found" grep -Fxq "LoadState=not-found" "$TESTDIR/rev6-missing.txt"
# Numeric success retained without --collect; ControlGroup empty after exit.
REV6_OK_LOG="$TESTDIR/rev6-ok.log"; : > "$REV6_OK_LOG"
"$FAKE_SYSTEMD_ROOT/bin/systemd-run" --unit=intcp-cand-build-rev6ok-999999-1 --remain-after-exit --no-block -q -p StandardOutput=append:"$REV6_OK_LOG" -p StandardError=append:"$REV6_OK_LOG" -- /bin/true
for _i in $(seq 1 40); do _s="$("$FAKE_SYSTEMD_ROOT/bin/systemctl" show intcp-cand-build-rev6ok-999999-1 -p SubState --value 2>/dev/null)"; [[ "$_s" == "exited" ]] && break; sleep 0.25; done
"$FAKE_SYSTEMD_ROOT/bin/systemctl" show intcp-cand-build-rev6ok-999999-1 --property=ActiveState,SubState,MainPID,Result,ExecMainCode,ExecMainStatus,ControlGroup > "$TESTDIR/rev6-ok.txt" 2>/dev/null
check "rev6-fake: numeric exit success ExecMainCode=1" grep -Fxq "ExecMainCode=1" "$TESTDIR/rev6-ok.txt"
check "rev6-fake: numeric exit success ExecMainStatus=0" grep -Fxq "ExecMainStatus=0" "$TESTDIR/rev6-ok.txt"
check "rev6-fake: ControlGroup empty after exit" grep -Fxq "ControlGroup=" "$TESTDIR/rev6-ok.txt"
"$FAKE_SYSTEMD_ROOT/bin/systemctl" stop intcp-cand-build-rev6ok-999999-1 >/dev/null 2>&1
check "rev6-fake: success unit gone after stop" test ! -d "$FAKE_SYSTEMD_ROOT/units/intcp-cand-build-rev6ok-999999-1"
# Numeric failure retained (loaded failed) without --collect until reset-failed.
REV6_FAIL_LOG="$TESTDIR/rev6-fail.log"; : > "$REV6_FAIL_LOG"
"$FAKE_SYSTEMD_ROOT/bin/systemd-run" --unit=intcp-cand-build-rev6fail7-999999-1 --remain-after-exit --no-block -q -p StandardOutput=append:"$REV6_FAIL_LOG" -p StandardError=append:"$REV6_FAIL_LOG" -- /bin/sh -c 'echo rev6-fail; exit 7'
for _i in $(seq 1 40); do _s="$("$FAKE_SYSTEMD_ROOT/bin/systemctl" show intcp-cand-build-rev6fail7-999999-1 -p SubState --value 2>/dev/null)"; [[ "$_s" == "failed" ]] && break; sleep 0.25; done
"$FAKE_SYSTEMD_ROOT/bin/systemctl" show intcp-cand-build-rev6fail7-999999-1 --property=ActiveState,SubState,MainPID,Result,ExecMainCode,ExecMainStatus,ControlGroup > "$TESTDIR/rev6-fail.txt" 2>/dev/null
check "rev6-fake: failure ActiveState=failed retained" grep -Fxq "ActiveState=failed" "$TESTDIR/rev6-fail.txt"
check "rev6-fake: failure Result=exit-code" grep -Fxq "Result=exit-code" "$TESTDIR/rev6-fail.txt"
check "rev6-fake: failure ExecMainCode=1 ExecMainStatus=7" grep -Fxq "ExecMainStatus=7" "$TESTDIR/rev6-fail.txt"
check "rev6-fake: failed unit dir retained without collect" test -d "$FAKE_SYSTEMD_ROOT/units/intcp-cand-build-rev6fail7-999999-1"
"$FAKE_SYSTEMD_ROOT/bin/systemctl" reset-failed intcp-cand-build-rev6fail7-999999-1 >/dev/null 2>&1
check "rev6-fake: failed unit gone after reset-failed" test ! -d "$FAKE_SYSTEMD_ROOT/units/intcp-cand-build-rev6fail7-999999-1"
# --collect + failure: unit vanishes before status can be captured (the 259 race).
REV6_COLL_LOG="$TESTDIR/rev6-coll.log"; : > "$REV6_COLL_LOG"
"$FAKE_SYSTEMD_ROOT/bin/systemd-run" --unit=intcp-cand-build-rev6coll7-999999-1 --collect --remain-after-exit --no-block -q -p StandardOutput=append:"$REV6_COLL_LOG" -p StandardError=append:"$REV6_COLL_LOG" -- /bin/sh -c 'sleep 1; exit 7'
for _i in $(seq 1 24); do [[ ! -d "$FAKE_SYSTEMD_ROOT/units/intcp-cand-build-rev6coll7-999999-1" ]] && break; sleep 0.25; done
check "rev6-fake: collect+fail unit vanished (status race reproduced)" test ! -d "$FAKE_SYSTEMD_ROOT/units/intcp-cand-build-rev6coll7-999999-1"
check "rev6-fake: no fake units survive direct rev6 probes" fake_units_empty
# Integration: a never-exiting build hits the bounded poll, fails
# closed, and its unit/cgroup is stopped and verified gone.
HANG_SHA="$(printf '7%.0s' $(seq 1 40))"
make_tarball "$HANG_SHA" $((MAIN_COMMIT + 300)) "$TESTDIR/hang.tar.gz"
CUR_BEFORE="$(current_of)"
run_case fail --prepare-only "$TESTDIR/hang.tar.gz" "$HANG_SHA" INTCP_TEST_BUILD_HANG=1 INTCP_BUILD_MAX_POLLS=8
assert_contains "rev6-hang: bounded poll timeout logged" "$LAST_LOG" "build poll timeout"
assert_contains "rev6-hang: timeout fails closed" "$LAST_LOG" "failing closed"
check "rev6-hang: no fake systemd unit survives timeout cleanup" fake_units_empty
check "rev6-hang: no sleep 300 hung leader remains" bash -c '! pgrep -f "^sleep 300$" >/dev/null 2>&1'
assert_eq "rev6-hang: current unchanged after timeout" "$CUR_BEFORE" "$(current_of)"

# ---------- 18. Rev7: positive-only cleanup verification (simulated, NOT real runtime) ----------
assert_contains "rev7-compat: success log requires positive LoadState=not-found show_rc=0" "$REPO_ROOT/deploy/vm-release.sh" "positive LoadState=not-found, show_rc=0"
assert_contains "rev7-compat: LoadState show rc captured separately" "$REPO_ROOT/deploy/vm-release.sh" "build_unit_loadstate_show"
assert_contains "rev7-compat: communication failure distinct log" "$REPO_ROOT/deploy/vm-release.sh" "cleanup verification unavailable/communication failure"
assert_contains "rev7-compat: cgroup unavailable distinct log" "$REPO_ROOT/deploy/vm-release.sh" "cgroup cleanup verification unavailable"
assert_contains "rev7-compat: cgroup emptiness positively verified" "$REPO_ROOT/deploy/vm-release.sh" "verify_build_cgroup_empty"
assert_not_contains "rev7-compat: old loose LoadState success acceptance removed" "$REPO_ROOT/deploy/vm-release.sh" "no leftover unit/processes)"
assert_contains "rev7-docs: DEPLOY missing-unit probe prepared" "$REPO_ROOT/deploy/DEPLOY.md" "intcp-ai-rev7-probe-missing"
assert_contains "rev7-docs: DEPLOY positive not-found requirement" "$REPO_ROOT/deploy/DEPLOY.md" "positive LoadState=not-found"
# Direct fake probes: removed unit -> LoadState=not-found with rc=0
# (Rev7 ASSUMPTION to confirm on the VM probe); hooks reproduce the
# empty-LoadState and communication-failure representations.
rev7_out="$("$FAKE_SYSTEMD_ROOT/bin/systemctl" show intcp-cand-build-rev7missing-999999-1 --property=LoadState 2>/dev/null)"; rev7_rc=$?
assert_eq "rev7-fake: missing-unit LoadState show rc=0 (assumption)" "0" "$rev7_rc"
assert_eq "rev7-fake: missing-unit LoadState=not-found" "LoadState=not-found" "$rev7_out"
rev7_out="$(INTCP_TEST_SHOW_LOADSTATE_EMPTY=1 "$FAKE_SYSTEMD_ROOT/bin/systemctl" show intcp-cand-build-rev7missing-999999-1 --property=LoadState 2>/dev/null)"; rev7_rc=$?
assert_eq "rev7-fake: empty LoadState hook emits LoadState=" "LoadState=" "$rev7_out"
rev7_out="$(INTCP_TEST_SHOW_COMM_FAIL=1 "$FAKE_SYSTEMD_ROOT/bin/systemctl" show intcp-cand-build-rev7missing-999999-1 --property=LoadState 2>/dev/null)"; rev7_rc=$?
assert_eq "rev7-fake: comm-failure hook show rc=1" "1" "$rev7_rc"
assert_eq "rev7-fake: comm-failure hook empty stdout" "" "$rev7_out"
# Positive path already exercised by the Rev6 hang cleanup above:
# cgroup dir gone together with positive not-found must pass.
assert_contains "rev7-positive: hang cleanup passed via positive not-found" "$LAST_LOG" "removed (positive LoadState=not-found"
REV7_CUR_BEFORE="$(current_of)"
REV7_EMPTY_SHA="$(printf '81%.0s' $(seq 1 20))"
make_tarball "$REV7_EMPTY_SHA" $((MAIN_COMMIT + 400)) "$TESTDIR/rev7-empty.tar.gz"
run_case fail --prepare-only "$TESTDIR/rev7-empty.tar.gz" "$REV7_EMPTY_SHA" INTCP_TEST_SHOW_LOADSTATE_EMPTY=1
assert_contains "rev7-empty: communication-failure distinct log" "$LAST_LOG" "cleanup verification unavailable/communication failure"
assert_not_contains "rev7-empty: no positive-removal success log" "$LAST_LOG" "removed (positive LoadState=not-found"
check "rev7-empty: no fake unit survives" fake_units_empty
assert_eq "rev7-empty: current unchanged" "$REV7_CUR_BEFORE" "$(current_of)"
REV7_COMM_SHA="$(printf '91%.0s' $(seq 1 20))"
make_tarball "$REV7_COMM_SHA" $((MAIN_COMMIT + 410)) "$TESTDIR/rev7-comm.tar.gz"
run_case fail --prepare-only "$TESTDIR/rev7-comm.tar.gz" "$REV7_COMM_SHA" INTCP_TEST_SHOW_COMM_FAIL=1
assert_contains "rev7-comm: communication-failure distinct log" "$LAST_LOG" "cleanup verification unavailable/communication failure"
assert_not_contains "rev7-comm: no positive-removal success log" "$LAST_LOG" "removed (positive LoadState=not-found"
check "rev7-comm: no fake unit survives" fake_units_empty
assert_eq "rev7-comm: current unchanged" "$REV7_CUR_BEFORE" "$(current_of)"
REV7_MISS_SHA="$(printf 'a1%.0s' $(seq 1 20))"
make_tarball "$REV7_MISS_SHA" $((MAIN_COMMIT + 420)) "$TESTDIR/rev7-miss.tar.gz"
run_case fail --prepare-only "$TESTDIR/rev7-miss.tar.gz" "$REV7_MISS_SHA" INTCP_TEST_CGROUP_PROCS_MISSING=1
assert_contains "rev7-missprocs: cgroup unavailable distinct log" "$LAST_LOG" "cgroup cleanup verification unavailable"
assert_not_contains "rev7-missprocs: no positive-removal success log" "$LAST_LOG" "removed (positive LoadState=not-found"
check "rev7-missprocs: no fake unit survives" fake_units_empty
assert_eq "rev7-missprocs: cgroup.procs missing (hook)" "0" "$(find "$FAKE_SYSTEMD_ROOT/cgroup" -name cgroup.procs 2>/dev/null | wc -l | tr -d ' ')"
check "rev7-missprocs: cgroup dir left behind (hook)" test "$(find "$FAKE_SYSTEMD_ROOT/cgroup" -type d -name 'intcp-cand-build-*' 2>/dev/null | wc -l | tr -d ' ')" -ge 1
assert_eq "rev7-missprocs: current unchanged" "$REV7_CUR_BEFORE" "$(current_of)"
REV7_UNREAD_SHA="$(printf 'b1%.0s' $(seq 1 20))"
make_tarball "$REV7_UNREAD_SHA" $((MAIN_COMMIT + 430)) "$TESTDIR/rev7-unread.tar.gz"
run_case fail --prepare-only "$TESTDIR/rev7-unread.tar.gz" "$REV7_UNREAD_SHA" INTCP_TEST_CGROUP_PROCS_UNREADABLE=1
assert_contains "rev7-unreadprocs: cgroup unavailable distinct log" "$LAST_LOG" "cgroup cleanup verification unavailable"
assert_not_contains "rev7-unreadprocs: no positive-removal success log" "$LAST_LOG" "removed (positive LoadState=not-found"
check "rev7-unreadprocs: no fake unit survives" fake_units_empty
rev7_unreadable_procs="$(find "$FAKE_SYSTEMD_ROOT/cgroup" -name cgroup.procs 2>/dev/null | head -n 1)"
check "rev7-unreadprocs: cgroup.procs present but unreadable (hook)" bash -c "test -n '$rev7_unreadable_procs' && test -f '$rev7_unreadable_procs' && test ! -r '$rev7_unreadable_procs'"
assert_eq "rev7-unreadprocs: current unchanged" "$REV7_CUR_BEFORE" "$(current_of)"

# ---------- final sweeps ----------
for f in "${LOGS[@]}"; do
  assert_not_contains "secrets: deploy secret marker absent in $(basename "$f")" "$f" "$MARKER_SECRET"
  assert_not_contains "secrets: smtp marker absent in $(basename "$f")" "$f" "$MARKER_SMTP"
  assert_not_contains "secrets: tinyfish marker absent in $(basename "$f")" "$f" "$MARKER_TINY"
done
check "final: prod DB intact" prod_db_intact
check "final: no disposable candidate DBs remain" candidate_dbs_absent "intcp_cand_%"
check "final: no candidate DBs ever created in prod instance" candidate_dbs_absent "intcp_cand_%" "$MAINT_DB_URL"
check "final: candidate instance probe DBs cleaned" candidate_dbs_absent "intcp_cand_probe%"
check "final: candidate leftovers cleaned" candidate_leftovers_clean

echo "RESULT pass=$PASS fail=$FAIL"
[[ $FAIL -eq 0 ]]
