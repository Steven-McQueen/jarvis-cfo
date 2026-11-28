# Pulls a newer upstream OpenJarvis into platform/openjarvis, keeping our changes.
# Usage: powershell -ExecutionPolicy Bypass -File scripts\update-openjarvis.ps1 <upstream-commit-or-tag>
# Needs a clean working tree. Conflicts are left as merge markers to resolve by hand.
param([Parameter(Mandatory = $true)][string]$Target)
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root
if (git status --porcelain) { throw "Commit or stash your changes first." }

$upstreamFile = Join-Path $root "platform\UPSTREAM.md"
$current = (Select-String -Path $upstreamFile -Pattern 'Upstream commit: `([0-9a-f]{40})`').Matches[0].Groups[1].Value
if (-not $current) { throw "Could not read the current upstream commit from platform\UPSTREAM.md" }

$tmp = Join-Path $env:TEMP ("openjarvis-upstream-" + [guid]::NewGuid())
git clone --quiet --filter=blob:none https://github.com/open-jarvis/OpenJarvis $tmp
Push-Location $tmp
$newCommit = (git rev-parse $Target).Trim()
$patch = Join-Path $tmp "upstream.patch"
git diff --binary $current $newCommit -- . ':(exclude)desktop/src-tauri/binaries' ':(exclude)assets/openjarvis_demo_reel.webp' | Out-File -Encoding ascii $patch
Pop-Location

git apply --3way --directory=platform/openjarvis $patch
if ($LASTEXITCODE -ne 0) { Write-Warning "Some hunks conflicted. Fix the files git lists, then commit." }

$text = Get-Content -Raw $upstreamFile
$text = $text -replace [regex]::Escape($current), $newCommit
[System.IO.File]::WriteAllText($upstreamFile, $text, (New-Object System.Text.UTF8Encoding($false)))
Remove-Item -Recurse -Force $tmp
Write-Host "Applied upstream $current -> $newCommit. Review with 'git status', run the tests, then commit."
