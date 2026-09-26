$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path $PSScriptRoot -Parent
Set-Location -LiteralPath $projectRoot
$runtimePath = Join-Path $projectRoot '.ops/domain-runtime.json'
$credentialPath = Join-Path $projectRoot '.ops/domain-tunnel-token.xml'
$mutex = [Threading.Mutex]::new($false, 'Local\HeistSignalDomainHost')
if (-not $mutex.WaitOne(0)) { $mutex.Dispose(); exit 0 }
try {
    $runtime = @{}
    if (Test-Path -LiteralPath $runtimePath) {
        $saved = Get-Content -LiteralPath $runtimePath -Raw | ConvertFrom-Json
        foreach ($entry in $saved.PSObject.Properties) { $runtime[$entry.Name] = $entry.Value }
    }
    function Test-Running($entry) {
        if (-not $entry) { return $false }
        $process = Get-Process -Id $entry.id -ErrorAction SilentlyContinue
        return $process -and $process.StartTime.ToUniversalTime() -eq ([datetime]$entry.started).ToUniversalTime()
    }
    function Save-Process($key, $process) {
        $runtime[$key] = @{ id = $process.Id; started = $process.StartTime.ToUniversalTime().ToString('o') }
        $runtime | ConvertTo-Json | Set-Content -LiteralPath $runtimePath -Encoding UTF8
    }
    if (-not (Test-Running $runtime.app)) {
        if (-not (Test-Path -LiteralPath '.next/BUILD_ID')) { throw 'Build the app before starting the domain host.' }
        if (Get-NetTCPConnection -LocalPort 3001 -State Listen -ErrorAction SilentlyContinue) {
            throw 'Port 3001 is already occupied by an untracked process.'
        }
        $env:APP_ORIGIN = 'https://heistsignal.online'
        $env:AI_CLUSTERING_ENABLED = 'false'
        $env:NODE_USE_SYSTEM_CA = '1'
        $app = Start-Process -FilePath (Get-Command node.exe).Source -ArgumentList 'node_modules/next/dist/bin/next start --hostname 127.0.0.1 --port 3001' -WorkingDirectory $projectRoot -WindowStyle Hidden -RedirectStandardOutput '.ops/domain.stdout.log' -RedirectStandardError '.ops/domain.stderr.log' -PassThru
        Save-Process 'app' $app
    }
    if (-not (Test-Running $runtime.tunnel)) {
        $secret = Import-Clixml -LiteralPath $credentialPath
        $env:TUNNEL_TOKEN = [Net.NetworkCredential]::new('', $secret).Password
        try {
            $tunnel = Start-Process -FilePath (Join-Path $projectRoot '.ops/tools/cloudflared.exe') -ArgumentList 'tunnel --no-autoupdate run' -WorkingDirectory $projectRoot -WindowStyle Hidden -RedirectStandardOutput '.ops/domain-tunnel.stdout.log' -RedirectStandardError '.ops/domain-tunnel.stderr.log' -PassThru
            Save-Process 'tunnel' $tunnel
        } finally { Remove-Item Env:TUNNEL_TOKEN -ErrorAction SilentlyContinue }
    }
    Write-Output 'HeistSignal domain processes are running.'
} finally {
    $mutex.ReleaseMutex()
    $mutex.Dispose()
}
