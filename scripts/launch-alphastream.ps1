# Opens AlphaStream Intelligence: starts the finance backend and the app server
# if they are not running yet, then opens the app in its own window.
# Used by the desktop shortcut that install-shortcuts.ps1 creates.
param([switch]$NoWindow)   # start the servers only (used at login)
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$oj = Join-Path $root "platform\openjarvis"
$server = Join-Path $oj ".venv\Scripts\jarvis.exe"   # the upstream CLI keeps its name
$url = "http://127.0.0.1:8000"
$logs = Join-Path $root "logs"
New-Item -ItemType Directory -Force $logs | Out-Null

function Test-Port($port) {
    [bool](Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue)
}

try { & (Join-Path $PSScriptRoot "start-finance.ps1") | Out-Null }
catch { Write-Warning "Finance backend did not start: $_" }

if (-not (Test-Port 8000)) {
    if (-not (Test-Path $server)) { throw "Run scripts\install-host.ps1 first." }
    Start-Process -FilePath $server -ArgumentList "serve" -WorkingDirectory $oj -WindowStyle Hidden `
        -RedirectStandardOutput (Join-Path $logs "alphastream.log") `
        -RedirectStandardError (Join-Path $logs "alphastream.err.log")
    $deadline = (Get-Date).AddMinutes(5)
    while (-not (Test-Port 8000)) {
        if ((Get-Date) -gt $deadline) { throw "AlphaStream Intelligence did not start. See logs\alphastream.err.log." }
        Start-Sleep -Seconds 2
    }
}

if ($NoWindow) { exit 0 }

$browsers = @(
    "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe",
    "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe",
    "$env:ProgramFiles\Google\Chrome\Application\chrome.exe",
    "$env:LOCALAPPDATA\Google\Chrome\Application\chrome.exe"
)
$browser = $browsers | Where-Object { $_ -and (Test-Path $_) } | Select-Object -First 1
if ($browser) { Start-Process -FilePath $browser -ArgumentList "--app=$url" }
else { Start-Process $url }
