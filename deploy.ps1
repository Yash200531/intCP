# intCP — one-command deploy to Oracle Cloud
# Usage (from the project root):  .\deploy.ps1
# Requires: SSH key at C:\Safe\.ssh\ssh-key-2026-09-18.key

$ErrorActionPreference = 'Stop'
$KEY   = "C:\Safe\.ssh\ssh-key-2026-09-18.key"
$HOST  = "ubuntu@130.210.6.130"
$RDIR  = "/opt/intcp"

function ssh_run($cmd) {
    ssh -i $KEY -o BatchMode=yes $HOST $cmd
    if ($LASTEXITCODE -ne 0) { throw "Remote command failed: $cmd" }
}

Write-Host "`n[1/4] Building locally..." -ForegroundColor Cyan
npm run build
if ($LASTEXITCODE -ne 0) { Write-Host "Build failed — fix errors before deploying." -ForegroundColor Red; exit 1 }

Write-Host "[2/4] Packing release..." -ForegroundColor Cyan
$stage = "$env:TEMP\intcp-deploy"
if (Test-Path $stage) { Remove-Item $stage -Recurse -Force }
New-Item -ItemType Directory $stage | Out-Null
foreach ($item in 'app','components','lib','public','package.json','package-lock.json','next.config.ts','postcss.config.mjs','tailwind.config.ts','tsconfig.json','next-env.d.ts') {
    Copy-Item $item "$stage\" -Recurse -Force
}
tar -czf intcp-deploy.tar.gz -C $stage .
Write-Host "   packed: $([math]::Round((Get-Item intcp-deploy.tar.gz).Length/1KB)) KB"

Write-Host "[3/4] Uploading to server..." -ForegroundColor Cyan
scp -i $KEY -o BatchMode=yes intcp-deploy.tar.gz "${HOST}:~/intcp-deploy.tar.gz"

Write-Host "[4/4] Installing on server..." -ForegroundColor Cyan
ssh_run @"
set -e
sudo tar -xzf ~/intcp-deploy.tar.gz -C $RDIR
sudo chown -R www-data:www-data $RDIR
cd $RDIR
sudo -u www-data npm ci --prefer-offline
sudo -u www-data npm run build
sudo systemctl restart intcp
echo 'DONE'
"@

Remove-Item intcp-deploy.tar.gz -Force -ErrorAction SilentlyContinue

Write-Host "`nDeployed. Verifying..." -ForegroundColor Green
Start-Sleep 3
$r = Invoke-WebRequest "http://130.210.6.130/" -UseBasicParsing -TimeoutSec 10
Write-Host "Site: HTTP $($r.StatusCode) — $('{0:N0}' -f $r.RawContentLength) bytes" -ForegroundColor Green
Write-Host "Done. intcp.online is updated.`n" -ForegroundColor Green
