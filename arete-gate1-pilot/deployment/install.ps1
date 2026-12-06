#requires -Version 5.1
param([switch]$EnableLogonStartup, [string]$RunnerDirectory = (Join-Path $env:USERPROFILE 'actions-runners\arete-gate1'))
$ErrorActionPreference = 'Stop'
$config = Get-Content -Raw (Join-Path $PSScriptRoot 'configuration.example.json') | ConvertFrom-Json
$project = Join-Path $env:USERPROFILE 'Documents\Methena\AI QA'
$runtime = Join-Path $project '.arete-runner-cli'
$codexRoot = Join-Path $env:USERPROFILE '.codex'
if ($env:CODEX_HOME -and [IO.Path]::GetFullPath($env:CODEX_HOME) -ne $codexRoot) { throw 'The qualified Jira adapter uses the default Codex home. Run under the intended Windows profile.' }
Get-Command npm.cmd,node.exe -ErrorAction Stop | Out-Null
if ((node -p 'process.arch') -ne 'x64') { throw 'Install x64 Node.js on Windows.' }
$baseline = Join-Path $PSScriptRoot 'baseline'
$mapping = @{
  'AGENTS.md' = (Join-Path $project 'AGENTS.md')
  'methenaqa' = (Join-Path $codexRoot 'skills\methenaqa')
  'verifymuse-1.2.0' = (Join-Path $codexRoot 'plugins\cache\created-by-me-remote\verifymuse\1.2.0')
}
$missing = foreach ($key in $mapping.Keys) {
  $source = Get-Item -LiteralPath (Join-Path $baseline $key)
  $files = if ($source.PSIsContainer) { Get-ChildItem $source.FullName -Recurse -File -Force } else { $source }
  foreach ($file in $files) {
    $dest = $mapping[$key]
    if ($source.PSIsContainer) { $dest = Join-Path $dest ($file.FullName.Substring($source.FullName.Length+1)) }
    if (!(Test-Path -LiteralPath $dest)) { [pscustomobject]@{Src=$file.FullName;Dest=$dest}; continue }
    if ((Get-FileHash -LiteralPath $dest).Hash -ne (Get-FileHash -LiteralPath $file.FullName).Hash) { throw "Existing instructions differ. Reconcile before installing: $dest" }
  }
}
foreach ($item in $missing) {
  [IO.Directory]::CreateDirectory((Split-Path $item.Dest)) | Out-Null
  [IO.File]::Copy($item.Src,$item.Dest,$false)
}
[IO.Directory]::CreateDirectory((Join-Path $project 'reports')) | Out-Null
$cli = Join-Path $runtime 'node_modules\@openai\codex-win32-x64\vendor\x86_64-pc-windows-msvc\bin\codex.exe'
$install = !(Test-Path $cli)
foreach ($pkg in @('@openai/codex','playwright')) {
  $metadata = Join-Path $runtime "node_modules\$pkg\package.json"
  $expected = if ($pkg -eq 'playwright') { $config.playwright } else { $config.codex }
  if (!(Test-Path $metadata)) { $install=$true; continue }
  if ((Get-Content -Raw $metadata | ConvertFrom-Json).version -ne $expected) { throw "Existing $pkg differs from qualified version $expected. Preserve and reconcile before proceeding." }
}
if ($install) {
  npm.cmd install --prefix $runtime --save-exact "@openai/codex@$($config.codex)" "playwright@$($config.playwright)"
  if ($LASTEXITCODE) { throw 'Project-local npm installation failed' }
}
$env:PLAYWRIGHT_BROWSERS_PATH = Join-Path $runtime 'browsers'
& (Join-Path $runtime 'node_modules\.bin\playwright.cmd') install chromium
if ($LASTEXITCODE) { throw 'Chromium installation failed' }
Write-Output 'Project runtime installed. Run deployment/verify.ps1 under the runner account.'
if ($EnableLogonStartup) {
  $registration = Get-Content -Raw -LiteralPath (Join-Path $RunnerDirectory '.runner') | ConvertFrom-Json
  if ($registration.gitHubUrl -ne $config.repository) { throw 'Runner registration belongs to another repository.' }
  $helper = Join-Path $RunnerDirectory 'arete-start-runner.ps1'
  $source = Join-Path $PSScriptRoot 'start-runner.ps1'
  if (!(Test-Path $helper)) { Copy-Item -LiteralPath $source -Destination $helper }
  if ((Get-FileHash $source).Hash -ne (Get-FileHash $helper).Hash) { throw "Reconcile existing runner helper: $helper" }
  $username = [Security.Principal.WindowsIdentity]::GetCurrent().Name
  $taskName = 'Arete Gate 1 runner at sign-in'
  $arguments = '-NoProfile -NonInteractive -WindowStyle Hidden -File "'+$helper+'" -RunnerDirectory "'+$RunnerDirectory+'"'
  $powershell = (Get-Command powershell.exe).Source
  $task = Get-ScheduledTask -TaskName $taskName -ErrorAction SilentlyContinue
  if ($task) {
    if ($task.Actions.Arguments -ne $arguments -or $task.Actions.Execute -ne $powershell -or $task.State -eq 'Disabled') { throw 'Existing startup task differs. Reconcile before replacing it.' }
  } else {
    $action = New-ScheduledTaskAction -Execute $powershell -Argument $arguments
    $trigger = New-ScheduledTaskTrigger -AtLogOn -User $username
    $settings = New-ScheduledTaskSettingsSet -ExecutionTimeLimit ([TimeSpan]::Zero) -MultipleInstances IgnoreNew -StartWhenAvailable -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries
    Register-ScheduledTask -TaskName $taskName -Action $action -Trigger $trigger -Settings $settings -User $username -RunLevel Limited | Out-Null
  }
  Write-Output "Registered sign-in startup: $taskName"
}
