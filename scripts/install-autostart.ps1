# Starts AlphaStream Intelligence's servers when you log in to Windows, so the
# app is ready when you open it. Adds a scheduled task "AlphaStream Intelligence"
# for the current user that runs launch-alphastream.ps1 -NoWindow (servers only,
# no window). Remove it again with:  scripts\install-autostart.ps1 -Remove
param([switch]$Remove)
$ErrorActionPreference = "Stop"
$name = "AlphaStream Intelligence"

if ($Remove) {
    Unregister-ScheduledTask -TaskName $name -Confirm:$false -ErrorAction SilentlyContinue
    Write-Host "Removed the logon task '$name'."
    exit 0
}

$launch = Join-Path $PSScriptRoot "launch-alphastream.ps1"
$root = Split-Path -Parent $PSScriptRoot
$action = New-ScheduledTaskAction -Execute "$env:SystemRoot\System32\WindowsPowerShell\v1.0\powershell.exe" `
    -Argument "-NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File `"$launch`" -NoWindow" `
    -WorkingDirectory $root
$trigger = New-ScheduledTaskTrigger -AtLogOn -User "$env:USERDOMAIN\$env:USERNAME"
$settings = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries `
    -ExecutionTimeLimit (New-TimeSpan -Minutes 15) -StartWhenAvailable
Register-ScheduledTask -TaskName $name -Action $action -Trigger $trigger -Settings $settings `
    -Description "Starts the AlphaStream Intelligence servers at logon (no window)." -Force | Out-Null
Write-Host "Added the logon task '$name'. The servers now start when you log in."
