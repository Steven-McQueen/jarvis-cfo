# Registers every module tool server that is set up on this machine with OpenJarvis.
# Safe to re-run: rewrites config\openjarvis-mcp-servers.json, backs up config.toml
# and only adds [tools.mcp] if it is missing.
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot

# name, venv python, server script
$modules = @(
    @("alphastream-finance", "modules\finance\backend\.venv\Scripts\python.exe", "modules\finance\mcp\server.py"),
    @("spotify-control", "modules\spotify\.venv\Scripts\python.exe", "modules\spotify\mcp\server.py")
)
$entries = @()
foreach ($m in $modules) {
    $py = Join-Path $root $m[1]
    if (Test-Path $py) {
        $entries += @{ name = $m[0]; command = $py; args = @((Join-Path $root $m[2])) }
        Write-Host "Registering $($m[0])"
    } else {
        Write-Host "Skipping $($m[0]) (not set up on this machine)"
    }
}
if ($entries.Count -eq 0) { throw "No module is set up yet. Run scripts\setup-finance.ps1 or scripts\setup-spotify.ps1 first." }

$serversFile = Join-Path $root "config\openjarvis-mcp-servers.json"
# Write UTF-8 without a BOM: Windows PowerShell 5.1 adds one with -Encoding utf8,
# and OpenJarvis's JSON loader rejects it.
$utf8NoBom = New-Object System.Text.UTF8Encoding($false)
[System.IO.File]::WriteAllText($serversFile, (ConvertTo-Json -InputObject $entries -Depth 4), $utf8NoBom)
Write-Host "Wrote $serversFile"

$cfg = Join-Path $env:USERPROFILE ".openjarvis\config.toml"
if (-not (Test-Path $cfg)) { throw "OpenJarvis config not found at $cfg" }
$text = Get-Content -Raw $cfg
if ($text -match '(?m)^\[tools\.mcp\]') {
    Write-Host "[tools.mcp] already in $cfg. Make sure its 'servers' points at $serversFile."
} else {
    $stamp = Get-Date -Format "yyyyMMdd-HHmmss"
    Copy-Item $cfg "$cfg.bak-$stamp"
    $path = $serversFile -replace '\\', '/'
    [System.IO.File]::AppendAllText($cfg, "`n[tools.mcp]`nenabled = true`nservers = `"$path`"`n", $utf8NoBom)
    Write-Host "Added [tools.mcp] to $cfg (backup: $cfg.bak-$stamp)."
}
Write-Host "Restart OpenJarvis to load the tools."
