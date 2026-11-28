# Creates the Spotify tool venv, then signs you in to Spotify once.
# Run:  powershell -ExecutionPolicy Bypass -File scripts\setup-spotify.ps1
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$mod = Join-Path $root "modules\spotify"
$venvPy = Join-Path $mod ".venv\Scripts\python.exe"

if (-not (Test-Path $venvPy)) {
    Write-Host "Creating venv in $mod\.venv"
    python -m venv (Join-Path $mod ".venv")
}
& $venvPy -m pip install --upgrade pip
& $venvPy -m pip install -r (Join-Path $mod "mcp\requirements.txt")

$envFile = Join-Path $mod ".env"
if (-not (Test-Path $envFile)) {
    Copy-Item (Join-Path $mod ".env.example") $envFile
}
if ((Get-Content -Raw $envFile) -notmatch '(?m)^SPOTIFY_CLIENT_ID=\S+') {
    Write-Warning "Add your Spotify app's Client ID to $envFile (SPOTIFY_CLIENT_ID=...), then run this script again."
    exit 1
}
& $venvPy (Join-Path $mod "mcp\sign_in.py")
Write-Host "Spotify ready. Run scripts\register-tools.ps1 and restart OpenJarvis."
