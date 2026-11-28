# Registers the finance tool server with OpenJarvis on this machine.
# Safe to re-run: backs up config.toml and only adds [tools.mcp] if it is missing.
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$venvPy = Join-Path $root "modules\finance\backend\.venv\Scripts\python.exe"
$server = Join-Path $root "modules\finance\mcp\server.py"
if (-not (Test-Path $venvPy)) { throw "Run scripts\setup-finance.ps1 first." }

$serversFile = Join-Path $root "config\openjarvis-mcp-servers.json"
$entry = @(@{ name = "alphastream-finance"; command = $venvPy; args = @($server) })
ConvertTo-Json -InputObject $entry -Depth 4 | Set-Content -Encoding utf8 $serversFile
Write-Host "Wrote $serversFile"

$cfg = Join-Path $env:USERPROFILE ".openjarvis\config.toml"
if (-not (Test-Path $cfg)) { throw "OpenJarvis config not found at $cfg" }
$text = Get-Content -Raw $cfg
if ($text -match '(?m)^\[tools\.mcp\]') {
    Write-Warning "[tools.mcp] already exists in $cfg. Point its 'servers' at $serversFile by hand."
} else {
    $stamp = Get-Date -Format "yyyyMMdd-HHmmss"
    Copy-Item $cfg "$cfg.bak-$stamp"
    $path = $serversFile -replace '\\', '/'
    Add-Content -Encoding utf8 $cfg "`n[tools.mcp]`nenabled = true`nservers = `"$path`"`n"
    Write-Host "Added [tools.mcp] to $cfg (backup: $cfg.bak-$stamp). Restart OpenJarvis to load the tools."
}
