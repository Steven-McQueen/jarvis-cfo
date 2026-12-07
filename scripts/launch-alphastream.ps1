# Opens AlphaStream Intelligence: starts the finance backend and the app server
# if they are not running yet (or restarts one that is stuck), warms up the
# market data, then opens the app in its own window.
# Used by the desktop shortcut (install-shortcuts.ps1) and, with -NoWindow, by
# the logon task (install-autostart.ps1).
param([switch]$NoWindow)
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

# A server can still hold its port after sleep but no longer answer. Give it a
# few tries (a paged-out process can take several seconds to wake up), then
# stop it so it is started fresh below.
function Test-Health($port) {
    for ($i = 0; $i -lt 3; $i++) {
        try {
            $r = Invoke-WebRequest -UseBasicParsing -TimeoutSec 20 "http://127.0.0.1:$port/health"
            if ($r.StatusCode -eq 200) { return $true }
        } catch { Start-Sleep -Seconds 2 }
    }
    return $false
}

function Restart-IfStuck($port) {
    if (-not (Test-Port $port)) { return }
    if (Test-Health $port) { return }
    Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue |
        ForEach-Object {
            Write-Warning "Server on port $port does not answer; restarting it (process $($_.OwningProcess))."
            Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue
        }
    Start-Sleep -Seconds 2
}

Restart-IfStuck 8001
Restart-IfStuck 8000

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

# Warm up the slow first requests (market data, model list) in the background,
# so the first page load does not sit on "Loading".
Start-Job -ScriptBlock {
    foreach ($path in @("/api/macro/indices", "/api/macro/ticker-all", "/api/market/sectors", "/api/chat/models")) {
        try { Invoke-WebRequest -UseBasicParsing -TimeoutSec 120 "http://127.0.0.1:8001$path" | Out-Null } catch { }
    }
} | Out-Null

if ($NoWindow) { return }

$browsers = @(
    "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe",
    "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe",
    "$env:ProgramFiles\Google\Chrome\Application\chrome.exe",
    "$env:LOCALAPPDATA\Google\Chrome\Application\chrome.exe"
)
$browser = $browsers | Where-Object { $_ -and (Test-Path $_) } | Select-Object -First 1
if ($browser) { Start-Process -FilePath $browser -ArgumentList "--app=$url" }
else { Start-Process $url }
