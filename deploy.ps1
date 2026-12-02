# intCP -- one-command deploy to Oracle Cloud
# Usage (from anywhere):  cd C:\Users\yashkumar\Desktop\Coding\Website && .\deploy.ps1
# Requires: SSH key at C:\Safe\.ssh\ssh-key-2026-09-18.key

$ErrorActionPreference = 'Stop'
$KEY   = "C:\Safe\.ssh\ssh-key-2026-09-18.key"
$SRV   = "ubuntu@130.210.6.130"
$ROOT  = "C:\Users\yashkumar\Desktop\Coding\Website"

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
    git -c user.name="yash200531" -c user.email="deewayyash@gmail.com" commit -m $msg
}

# 3. Push to GitHub
Write-Host "[3/5] Pushing to GitHub..." -ForegroundColor Cyan
git push origin main

# 4. Pack release
Write-Host "[4/5] Packing..." -ForegroundColor Cyan
$stage = "$env:TEMP\intcp-stage"
if (Test-Path $stage) { Remove-Item $stage -Recurse -Force }
New-Item -ItemType Directory $stage | Out-Null
foreach ($item in 'app','components','lib','public','package.json','package-lock.json','next.config.ts','postcss.config.mjs','tailwind.config.ts','tsconfig.json','next-env.d.ts') {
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
$r = Invoke-WebRequest "http://130.210.6.130/" -UseBasicParsing -TimeoutSec 10
Write-Host "`nSite: HTTP $($r.StatusCode) -- $([math]::Round($r.RawContentLength/1KB)) KB" -ForegroundColor Green
Write-Host "Done. intcp.online is updated.`n" -ForegroundColor Green
