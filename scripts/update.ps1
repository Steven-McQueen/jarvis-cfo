# Updates AlphaStream Intelligence in place. Keeps your configuration, keys,
# models, data and watchlist (those live outside the program files, or are
# explicitly skipped when files are replaced).
#
#   scripts\update.ps1 -Check      only report: prints JSON with current/latest/available
#   scripts\update.ps1             update to the newest release if there is one
#   scripts\update.ps1 -Tag v0.2.0 install a specific release
#
# Two kinds of installation are handled:
#   - Installed with the Windows installer: downloads the release's program files
#     and copies them over the existing ones (virtual environments are kept).
#   - A git clone (developer / host machine): git pull, then rebuild with install-host.ps1.
param(
    [switch]$Check,
    [string]$Tag = "",
    [string]$Repo = "Steven-McQueen/jarvis-cfo",
    [string]$Root = (Split-Path -Parent $PSScriptRoot),
    [switch]$Restart,
    [switch]$Relaunched
)
$ErrorActionPreference = "Stop"
$ProgressPreference = "SilentlyContinue"
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

function Get-Current {
    $f = Join-Path $Root "VERSION"
    if (Test-Path $f) { return (Get-Content $f | Select-Object -First 1).Trim() }
    return "0.0.0"
}
function Parse-Ver($v) { try { [version]($v.TrimStart('v') -replace '[-+].*$', '') } catch { [version]"0.0.0" } }
function Get-Release {
    $url = if ($Tag) { "https://api.github.com/repos/$Repo/releases/tags/$Tag" } else { "https://api.github.com/repos/$Repo/releases/latest" }
    Invoke-RestMethod $url -Headers @{ "User-Agent" = "AlphaStream-Updater"; "Accept" = "application/vnd.github+json" } -TimeoutSec 20
}
$isGit = Test-Path (Join-Path $Root ".git")
$current = Get-Current

if ($Check) {
    $out = [ordered]@{ current = $current; latest = $current; available = $false; mode = $(if ($isGit) { "git" } else { "installer" }); notes = ""; error = "" }
    try {
        $rel = Get-Release
        $out.latest = $rel.tag_name.TrimStart('v'); $out.notes = $rel.html_url
        $out.available = (Parse-Ver $out.latest) -gt (Parse-Ver $current)
    } catch { $out.error = "$_" }
    $out | ConvertTo-Json -Compress
    exit 0
}

function Stop-App {
    # Stop only processes that run from this installation.
    $full = (Resolve-Path $Root).Path
    Get-CimInstance Win32_Process -ErrorAction SilentlyContinue |
        Where-Object { $_.ExecutablePath -and $_.ExecutablePath.StartsWith($full, [StringComparison]::OrdinalIgnoreCase) -and $_.ProcessId -ne $PID } |
        ForEach-Object { try { Stop-Process -Id $_.ProcessId -Force } catch {} }
    Start-Sleep -Seconds 2
}

if ($isGit) {
    Write-Host "This is a git checkout: pulling the latest changes."
    Push-Location $Root
    git pull --ff-only
    if ($LASTEXITCODE -ne 0) { throw "git pull failed. Resolve it by hand, then run scripts\install-host.ps1." }
    git submodule update --init --recursive 2>$null
    Pop-Location
    Stop-App
    & (Join-Path $PSScriptRoot "install-host.ps1")
    if ($Restart) { & (Join-Path $PSScriptRoot "launch-alphastream.ps1") -NoWindow }
    exit 0
}

# Installer-based install. This script is about to be replaced, so run from a temp copy.
if (-not $Relaunched) {
    $tmp = Join-Path $env:TEMP "alphastream-update.ps1"
    Copy-Item $PSCommandPath $tmp -Force
    $args2 = @("-NoProfile", "-ExecutionPolicy", "Bypass", "-File", $tmp, "-Root", $Root, "-Repo", $Repo, "-Relaunched")
    if ($Tag) { $args2 += @("-Tag", $Tag) }
    if ($Restart) { $args2 += "-Restart" }
    & "$env:SystemRoot\System32\WindowsPowerShell\v1.0\powershell.exe" @args2
    exit $LASTEXITCODE
}

$rel = Get-Release
$latest = $rel.tag_name.TrimStart('v')
if (-not $Tag -and -not ((Parse-Ver $latest) -gt (Parse-Ver $current))) { Write-Host "Already up to date ($current)."; exit 0 }
$zipAsset = $rel.assets | Where-Object { $_.name -eq "AlphaStream-app-win.zip" } | Select-Object -First 1
$shaAsset = $rel.assets | Where-Object { $_.name -eq "AlphaStream-app-win.zip.sha256" } | Select-Object -First 1
if (-not $zipAsset -or -not $shaAsset) { throw "Release $latest has no program files attached." }

$work = Join-Path $env:TEMP "alphastream-update"
Remove-Item $work -Recurse -Force -ErrorAction SilentlyContinue
New-Item -ItemType Directory -Force $work | Out-Null
$zip = Join-Path $work "app.zip"
Write-Host "Downloading $latest..."
Invoke-WebRequest $zipAsset.browser_download_url -OutFile $zip
$want = ((Invoke-WebRequest $shaAsset.browser_download_url -UseBasicParsing).Content.ToString().Trim() -split '\s+')[0].ToLower()
$got = (Get-FileHash $zip -Algorithm SHA256).Hash.ToLower()
if ($want -ne $got) { throw "Download is corrupt (checksum mismatch). Nothing was changed." }
Expand-Archive $zip -DestinationPath (Join-Path $work "new") -Force

Write-Host "Stopping AlphaStream Intelligence..."
Stop-App

# Copy new program files over the old ones. Skipped on purpose: the Python
# environments, secrets, logs and the finance backend's own runtime files.
$backup = Join-Path $Root "backups\pre-$latest"
New-Item -ItemType Directory -Force $backup | Out-Null
Copy-Item (Join-Path $Root "VERSION") $backup -ErrorAction SilentlyContinue
robocopy (Join-Path $work "new") $Root /E /NFL /NDL /NJH /NJS /NP /R:2 /W:2 `
    /XD ".venv" "logs" "backups" "node_modules" `
    /XF ".env" "workspace_inbox.json" "installed-version.txt" "openjarvis-mcp-servers.json" | Out-Null
if ($LASTEXITCODE -ge 8) { throw "Copying the new files failed (robocopy code $LASTEXITCODE)." }

# Refresh packages if they changed (fast when nothing changed), shortcuts and tool registration.
& (Join-Path $Root "scripts\installer\bootstrap.ps1") -Root $Root -SkipOllama
Remove-Item $work -Recurse -Force -ErrorAction SilentlyContinue
Write-Host "Updated to $latest."
if ($Restart) { & (Join-Path $Root "scripts\launch-alphastream.ps1") -NoWindow }
