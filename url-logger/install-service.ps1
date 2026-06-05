# install-service.ps1
# Registers URL Logger as a Windows Task Scheduler task that starts at login.
# Run from an Administrator PowerShell prompt.

$TaskName  = "URLLogger"
$WorkDir   = Split-Path -Parent $MyInvocation.MyCommand.Path
$NodePath  = (Get-Command node).Source
$ScriptPath = Join-Path $WorkDir "server.js"

# Remove old task if it exists
Unregister-ScheduledTask -TaskName $TaskName -Confirm:$false -ErrorAction SilentlyContinue

$Action  = New-ScheduledTaskAction -Execute $NodePath -Argument $ScriptPath -WorkingDirectory $WorkDir
$Trigger = New-ScheduledTaskTrigger -AtLogOn
$Settings = New-ScheduledTaskSettingsSet -RunOnlyIfNetworkAvailable -StartWhenAvailable
$Principal = New-ScheduledTaskPrincipal -UserId "$env:USERDOMAIN\$env:USERNAME" -RunLevel Highest

Register-ScheduledTask -TaskName $TaskName -Action $Action -Trigger $Trigger `
  -Settings $Settings -Principal $Principal -Description "URL Logger DNS proxy and dashboard"

Write-Host ""
Write-Host "Service registered as '$TaskName'."
Write-Host "It will start automatically at next login."
Write-Host ""
Write-Host "To start it now:  Start-ScheduledTask -TaskName $TaskName"
Write-Host "To remove it:     Unregister-ScheduledTask -TaskName $TaskName -Confirm:`$false"
