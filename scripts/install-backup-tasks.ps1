$ErrorActionPreference = 'Stop'
$taskRoot = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
if (!(Test-Path -LiteralPath (Join-Path $taskRoot '.ops/backups/last-restore-report.json'))) {
  throw 'A completed encrypted backup and restore drill are required first.'
}
$taskUser = [Security.Principal.WindowsIdentity]::GetCurrent().Name
$taskPrincipal = New-ScheduledTaskPrincipal -UserId $taskUser -LogonType Interactive -RunLevel Limited
$taskSettings = New-ScheduledTaskSettingsSet -StartWhenAvailable -MultipleInstances IgnoreNew -ExecutionTimeLimit (New-TimeSpan -Minutes 15) -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries
$taskRunner = Join-Path $PSScriptRoot 'run-backup.ps1'
foreach ($taskConfig in @(@('HeistSignal Encrypted Backup','backup',6),@('HeistSignal Backup Cleanup','prune',1))) {
  $taskAction = New-ScheduledTaskAction -Execute 'powershell.exe' -Argument ('-NoProfile -NonInteractive -WindowStyle Hidden -ExecutionPolicy Bypass -File "' + $taskRunner + '" -Mode ' + $taskConfig[1]) -WorkingDirectory $taskRoot
  $taskTrigger = New-ScheduledTaskTrigger -Once -At ((Get-Date).AddMinutes(5)) -RepetitionInterval (New-TimeSpan -Hours $taskConfig[2])
  $taskLogin = New-ScheduledTaskTrigger -AtLogOn -User $taskUser
  Register-ScheduledTask -TaskName $taskConfig[0] -Action $taskAction -Trigger @($taskTrigger,$taskLogin) -Principal $taskPrincipal -Settings $taskSettings -Description 'Owner-only encrypted HeistSignal backup/retention; requires this PC online and the operator logged in.' -Force | Out-Null
}
Write-Output 'Installed limited, interactive-user backup every six hours and cleanup hourly, also at logon. No Windows password or paid service configured.'
