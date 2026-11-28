# Creates the finance backend venv and installs backend + tool server deps.
# Run from anywhere:  powershell -ExecutionPolicy Bypass -File scripts\setup-finance.ps1
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$backend = Join-Path $root "modules\finance\backend"
$venvPy = Join-Path $backend ".venv\Scripts\python.exe"

if (-not (Test-Path $venvPy)) {
    Write-Host "Creating venv in $backend\.venv"
    python -m venv (Join-Path $backend ".venv")
}
& $venvPy -m pip install --upgrade pip
& $venvPy -m pip install -r (Join-Path $backend "requirements.txt") -r (Join-Path $root "modules\finance\mcp\requirements.txt")

if (-not (Test-Path (Join-Path $backend ".env"))) {
    Write-Warning "No modules\finance\backend\.env yet. Copy it from your AlphaStream checkout (it holds FMP_API_KEY and the other keys)."
}
Write-Host "Finance module ready."
