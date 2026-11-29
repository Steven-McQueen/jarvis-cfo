# Builds AlphaStream Intelligence on the computer that runs it.
#   1. The app (our OpenJarvis copy in platform\openjarvis: Python env + web app)
#   2. The finance backend env and the Finance app shown at /finance-app
# Run from anywhere:  powershell -ExecutionPolicy Bypass -File scripts\install-host.ps1
# Re-run after every git pull that changes platform\ or modules\finance\ui.
param([switch]$SkipRust)
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$oj = Join-Path $root "platform\openjarvis"

function Step($msg) { Write-Host ""; Write-Host "== $msg" }
# The web app needs npm 11. Use the installed npm when it is 11, else fetch it once.
$script:npmIs11 = ((npm.cmd -v) -match '^11\.')
# npm.cmd/npx.cmd, not npm: PowerShell names are case-insensitive, so "npm" inside
# the Npm function would call the function itself. The .cmd shims also avoid
# execution-policy blocks on npm.ps1.
function Npm {
    param([Parameter(ValueFromRemainingArguments = $true)][string[]]$NpmArgs)
    if ($script:npmIs11) { & npm.cmd @NpmArgs } else { & npx.cmd -y npm@11 @NpmArgs }
    if ($LASTEXITCODE -ne 0) { throw "npm $($NpmArgs -join ' ') failed" }
}

# npm ci cannot replace node_modules while a dev server still runs from that folder.
function Stop-NodeIn($dir) {
    $full = (Resolve-Path $dir).Path
    Get-CimInstance Win32_Process -Filter "Name = 'node.exe'" -ErrorAction SilentlyContinue |
        Where-Object { $_.CommandLine -and $_.CommandLine -like "*$full*" } |
        ForEach-Object { Write-Host "Stopping node process $($_.ProcessId) running from $full"; Stop-Process -Id $_.ProcessId -Force }
}

Step "Python environment"
Push-Location $oj
uv sync --extra server
if ($LASTEXITCODE -ne 0) { throw "uv sync failed" }
if (-not $SkipRust) {
    # Native extension used by memory and a few tools. Needs Rust and the MSVC build tools.
    uv run maturin develop --release -m rust/crates/openjarvis-python/Cargo.toml
    if ($LASTEXITCODE -ne 0) { Write-Warning "Rust extension build failed; the app runs without it (memory unavailable)." }
}

Step "Web app"
Push-Location frontend
Stop-NodeIn (Get-Location)
Npm ci --no-audit --no-fund
Npm run build
Pop-Location
Pop-Location

Step "Finance backend"
& (Join-Path $PSScriptRoot "setup-finance.ps1")

Step "Finance app"
$ui = Join-Path $root "modules\finance\ui"
Push-Location $ui
Stop-NodeIn $ui
if (-not (Test-Path ".env.local") -and -not (Test-Path ".env.jarvis.local")) {
    Write-Warning "modules\finance\ui\.env.local is missing (VITE_SUPABASE_URL, VITE_SUPABASE_PUBLISHABLE_KEY). Sign-in will not work until it exists."
}
Npm ci --no-audit --no-fund
Npm run build:jarvis
Pop-Location

Write-Host ""
Step "Desktop shortcut"
& (Join-Path $PSScriptRoot "install-shortcuts.ps1")

Write-Host ""
Write-Host "Done. Open AlphaStream Intelligence from the desktop shortcut,"
Write-Host "or run scripts\launch-alphastream.ps1."
