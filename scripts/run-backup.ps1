param([ValidateSet('backup','prune')][string]$Mode = 'backup')
$ErrorActionPreference = 'Stop'
$taskRoot = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
Set-Location -LiteralPath $taskRoot
$env:NODE_USE_SYSTEM_CA = '1'
$taskNode = (Get-Command node.exe -ErrorAction Stop).Source
$taskScript = Join-Path $PSScriptRoot 'database-backup.mjs'
$taskLog = Join-Path $taskRoot ('.ops/backups/scheduled-' + $Mode + '.log')
# Only aggregate outcomes are logged. Node protects the directory before exporting.
if ($Mode -eq 'prune') {
  & $taskNode $taskScript prune --project=ksbszvrvgrajgufjuels *> $taskLog
  exit $LASTEXITCODE
}
& $taskNode $taskScript create --project=ksbszvrvgrajgufjuels *> $taskLog
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
& $taskNode $taskScript verify --project=ksbszvrvgrajgufjuels *>> $taskLog
exit $LASTEXITCODE
