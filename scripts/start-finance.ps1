# Starts the AlphaStream finance backend on 127.0.0.1:8001 (hidden) if it is not running.
# The AlphaStream Intelligence app serves the Finance UI itself; this only provides its data API.
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$backend = Join-Path $root "modules\finance\backend"
$py = Join-Path $backend ".venv\Scripts\python.exe"
if (-not (Test-Path $py)) { throw "Run scripts\setup-finance.ps1 first." }
$busy = Get-NetTCPConnection -LocalPort 8001 -State Listen -ErrorAction SilentlyContinue
if ($busy) { Write-Host "Finance backend already running on 8001."; exit 0 }
$logs = Join-Path $root "logs"
New-Item -ItemType Directory -Force $logs | Out-Null
# No separate finance login inside the app: token-less requests from this machine
# act as the local user (see JARVIS_CFO_LOCAL_MODE in modules/finance/backend/config.py).
$env:JARVIS_CFO_LOCAL_MODE = "true"
Start-Process -FilePath $py -ArgumentList "-m", "uvicorn", "main:app", "--host", "127.0.0.1", "--port", "8001" `
    -WorkingDirectory $backend -WindowStyle Hidden `
    -RedirectStandardOutput (Join-Path $logs "finance-backend.log") -RedirectStandardError (Join-Path $logs "finance-backend.err.log")
Write-Host "Finance backend started on http://127.0.0.1:8001"
