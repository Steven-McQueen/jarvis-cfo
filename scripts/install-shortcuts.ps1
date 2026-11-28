# Creates the "AlphaStream Intelligence" shortcut on the desktop and in the
# Start menu, with the AlphaStream icon. Older Jarvis / OpenJarvis shortcuts
# are moved to backups\shortcuts (not deleted), so nothing is lost.
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$name = "AlphaStream Intelligence"
$icon = Join-Path $root "assets\brand\app-icon.ico"
$launch = Join-Path $PSScriptRoot "launch-alphastream.ps1"
$backup = Join-Path $root "backups\shortcuts"

$desktop = [Environment]::GetFolderPath("Desktop")      # follows OneDrive desktops
$startMenu = Join-Path ([Environment]::GetFolderPath("Programs")) ""
$shell = New-Object -ComObject WScript.Shell

foreach ($dir in @($desktop, $startMenu, [Environment]::GetFolderPath("CommonDesktopDirectory"))) {
    if (-not $dir -or -not (Test-Path $dir)) { continue }
    Get-ChildItem $dir -Filter "*.lnk" -ErrorAction SilentlyContinue |
        Where-Object { $_.BaseName -match 'jarvis' } |
        ForEach-Object {
            New-Item -ItemType Directory -Force $backup | Out-Null
            try {
                Move-Item $_.FullName (Join-Path $backup $_.Name) -Force
                Write-Host "Moved old shortcut $($_.Name) to backups\shortcuts"
            } catch { Write-Warning "Could not move $($_.FullName): $_" }
        }
}

foreach ($dir in @($desktop, $startMenu)) {
    $lnk = $shell.CreateShortcut((Join-Path $dir "$name.lnk"))
    $lnk.TargetPath = "$env:SystemRoot\System32\WindowsPowerShell\v1.0\powershell.exe"
    $lnk.Arguments = "-NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File `"$launch`""
    $lnk.WorkingDirectory = $root
    $lnk.IconLocation = "$icon,0"
    $lnk.Description = $name
    $lnk.Save()
    Write-Host "Shortcut: $(Join-Path $dir "$name.lnk")"
}
