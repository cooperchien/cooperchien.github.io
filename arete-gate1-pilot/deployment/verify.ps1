#requires -Version 5.1
$ErrorActionPreference = 'Stop'
$project = Join-Path $env:USERPROFILE 'Documents\Methena\AI QA'
$runtime = Join-Path $project '.arete-runner-cli'
$cli = Join-Path $runtime 'node_modules\@openai\codex-win32-x64\vendor\x86_64-pc-windows-msvc\bin\codex.exe'
& $cli --version
if ($LASTEXITCODE) { throw 'Codex CLI unavailable' }
& $cli login status
if ($LASTEXITCODE) { throw 'Sign in to Codex as the runner account.' }
$repo = Split-Path $PSScriptRoot
$path = Join-Path $project ('reports\gate1-install-'+[guid]::NewGuid()+'.png')
node (Join-Path $repo 'scripts\browser-check.cjs') $path
if ($LASTEXITCODE -or !(Test-Path -LiteralPath $path)) { throw 'Headless browser qualification failed' }
# Read archived Jira receipts live without starting verification or changing Jira state.
$json = node (Join-Path $repo 'scripts\admit.mjs') $cli $project KAN-71 12170 12171
if ($LASTEXITCODE) { throw 'Connected Jira read failed' }
$after = $json | ConvertFrom-Json
if ($after.result.id -ne '12171' -or !$after.attachments.Count) { throw 'KAN-71 evidence unavailable' }
Write-Output "Jira connector retrieved KAN-71 receipt $($after.result.id). Browser evidence: $path"
