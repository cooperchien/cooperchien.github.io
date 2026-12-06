param([Parameter(Mandatory)][string]$RunnerDirectory)
$ErrorActionPreference = 'Stop'
$listener = Join-Path $RunnerDirectory 'bin\Runner.Listener.exe'
if (Get-Process Runner.Listener -ErrorAction SilentlyContinue | Where-Object Path -eq $listener) {
    Write-Output 'The registered listener is already running.'
    exit 0
}
Push-Location -LiteralPath $RunnerDirectory
try { & .\run.cmd; exit $LASTEXITCODE } finally { Pop-Location }
