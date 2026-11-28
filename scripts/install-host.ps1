# Builds Jarvis CFO on the host computer (the one that runs Jarvis).
#   1. OpenJarvis from platform\openjarvis (Python env + web app)
#   2. The finance backend env and the Finance app that Jarvis shows at /finance-app
# Run from anywhere:  powershell -ExecutionPolicy Bypass -File scripts\install-host.ps1
# Re-run after every git pull that changes platform\ or modules\finance\ui.
param([switch]$SkipRust)
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$oj = Join-Path $root "platform\openjarvis"

function Step($msg) { Write-Host ""; Write-Host "== $msg" }
function Npm { npx -y npm@11 @args; if ($LASTEXITCODE -ne 0) { throw "npm $args failed" } }

Step "OpenJarvis Python environment"
Push-Location $oj
uv sync --extra server
if ($LASTEXITCODE -ne 0) { throw "uv sync failed" }
if (-not $SkipRust) {
    # Native extension used by memory and a few tools. Needs Rust and the MSVC build tools.
    uv run maturin develop --release -m rust/crates/openjarvis-python/Cargo.toml
    if ($LASTEXITCODE -ne 0) { Write-Warning "Rust extension build failed; Jarvis runs without it (memory unavailable)." }
}

Step "Jarvis web app"
Push-Location frontend
Npm ci --no-audit --no-fund
Npm run build
Pop-Location
Pop-Location

Step "Finance backend"
& (Join-Path $PSScriptRoot "setup-finance.ps1")

Step "Finance app (shown inside Jarvis)"
$ui = Join-Path $root "modules\finance\ui"
Push-Location $ui
if (-not (Test-Path ".env.local") -and -not (Test-Path ".env.jarvis.local")) {
    Write-Warning "modules\finance\ui\.env.local is missing (VITE_SUPABASE_URL, VITE_SUPABASE_PUBLISHABLE_KEY). Sign-in will not work until it exists."
}
Npm ci --no-audit --no-fund
Npm run build:jarvis
Pop-Location

Write-Host ""
Write-Host "Done. Start Jarvis with: $oj\.venv\Scripts\jarvis.exe serve"
Write-Host "Then open http://127.0.0.1:8000 and choose Finance in the sidebar."
