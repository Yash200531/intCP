# intCP -- manual deploy to the Oracle Cloud VM (PowerShell fallback)
# The canonical deploy is GitHub Actions: every push to main runs
# .github/workflows/deploy.yml, which builds and ships to the server.
# Use this script only when you cannot use that flow.
# DEPRECATED after the D1 staged-release migration: this script overwrites
# /opt/intcp in place, which fights the releases/<sha> + current-symlink
# layout. Prefer the GitHub Actions deploy (deploy/vm-release.sh on the VM).
#
# Before running, set these environment variables (no paths/IPs are
# hard-coded in this repo):
#   $env:INTCP_SSH_KEY = "C:\path\to\your-ssh-key.key"   # your private SSH key
#   $env:INTCP_SERVER  = "ubuntu@your-server-ip"          # user@server host/IP
# Usage (from the repo root):  .\deploy\deploy.ps1

$ErrorActionPreference = 'Stop'

if (-not $env:INTCP_SSH_KEY) { throw "Set INTCP_SSH_KEY to your SSH private key path first." }
if (-not $env:INTCP_SERVER)  { throw "Set INTCP_SERVER (e.g. ubuntu@your-server-ip) first." }

$KEY = $env:INTCP_SSH_KEY
$SRV = $env:INTCP_SERVER
$ROOT = Split-Path -Parent $PSScriptRoot

function Remote($cmd) {
    ssh -i $KEY -o BatchMode=yes $SRV $cmd
    if ($LASTEXITCODE -ne 0) { throw "Remote command failed" }
}

Set-Location $ROOT

# 1. Build locally
Write-Host "`n[1/5] Building..." -ForegroundColor Cyan
npm run build
if ($LASTEXITCODE -ne 0) { Write-Host "Build failed." -ForegroundColor Red; exit 1 }

# 2. Commit
Write-Host "[2/5] Committing..." -ForegroundColor Cyan
git add -A
$msg = Read-Host "  Commit message (press Enter to skip)"
if ($msg) {
    git commit -m $msg   # uses your repo-configured git identity
}

# 3. Push to GitHub
Write-Host "[3/5] Pushing to GitHub..." -ForegroundColor Cyan
git push origin main

# 4. Pack release
Write-Host "[4/5] Packing..." -ForegroundColor Cyan
$stage = "$env:TEMP\intcp-stage"
if (Test-Path $stage) { Remove-Item $stage -Recurse -Force }
New-Item -ItemType Directory $stage | Out-Null
foreach ($item in 'app','components','lib','public','db','scripts','deploy','docker-compose.yml','package.json','package-lock.json','next.config.ts','postcss.config.mjs','tailwind.config.ts','tsconfig.json','next-env.d.ts') {
    Copy-Item "$ROOT\$item" "$stage\" -Recurse -Force
}
$archive = "$ROOT\intcp-deploy.tar.gz"
tar -czf $archive -C $stage .
Write-Host "   $([math]::Round((Get-Item $archive).Length/1KB)) KB packed"

# 5. Upload + deploy on server
Write-Host "[5/5] Deploying to server..." -ForegroundColor Cyan
scp -i $KEY -o BatchMode=yes $archive "${SRV}:~/intcp-deploy.tar.gz"
Remote @"
set -e
sudo rm -rf /opt/intcp/node_modules /opt/intcp/.next
sudo tar -xzf ~/intcp-deploy.tar.gz -C /opt/intcp
sudo chown -R www-data:www-data /opt/intcp
sudo -u www-data HOME=/var/www npm ci --prefix /opt/intcp
sudo -u www-data HOME=/var/www npm run --prefix /opt/intcp build
sudo systemctl restart intcp
sleep 2
curl -sf http://localhost:3000/ > /dev/null && echo LIVE_OK
"@

Remove-Item $archive -Force -ErrorAction SilentlyContinue

# Verify
Start-Sleep 2
$r = Invoke-WebRequest ("http://" + ($SRV -split "@")[-1] + "/") -UseBasicParsing -TimeoutSec 10
Write-Host "`nSite: HTTP $($r.StatusCode) -- $([math]::Round($r.RawContentLength/1KB)) KB" -ForegroundColor Green
Write-Host "Done. intcp.online is updated.`n" -ForegroundColor Green
