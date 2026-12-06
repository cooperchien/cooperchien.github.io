#requires -Version 5.1
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'Disposition.ps1')
$project = Join-Path $env:USERPROFILE 'Documents\Methena\AI QA'
$codex = Join-Path $project '.arete-runner-cli\node_modules\@openai\codex-win32-x64\vendor\x86_64-pc-windows-msvc\bin\codex.exe'
$issue = $env:ARETE_ISSUE_KEY
$handoff = $env:ARETE_HANDOFF_ID
if ($issue -cnotmatch '^KAN-[1-9]\d*$' -or $handoff -notmatch '^[1-9]\d*$') { throw 'Invalid dispatch identifiers.' }
$runUrl = "https://github.com/$env:GITHUB_REPOSITORY/actions/runs/$env:GITHUB_RUN_ID"
$before = & node (Join-Path $PSScriptRoot 'admit.mjs') $codex $project $issue $handoff
if ($LASTEXITCODE) { throw 'Could not verify Jira handoff.' }
$before = $before | ConvertFrom-Json
if ($env:GITHUB_REF -eq 'refs/heads/production-v1') {
    if ('qa-pilot' -cnotin $before.labels) { throw 'Candidate branch qualification requires a synthetic ticket.' }
    'ARETE_CANDIDATE_PILOT=true' | Out-File -FilePath $env:GITHUB_ENV -Append -Encoding utf8
}
if ($before.skip) { Write-Output $before.skip; return }
if ($env:ARETE_RETRY_ID) {
    $claimed = node (Join-Path $PSScriptRoot 'recover.mjs') $codex $project claim $issue $env:ARETE_RETRY_ID
    if ($LASTEXITCODE) { throw 'Could not reconcile the Jira retry request.' }
    if ($claimed -cne 'true') { Write-Output 'Retry already handled or no longer eligible.'; return }
} else {
    & node (Join-Path $PSScriptRoot 'recover.mjs') $codex $project start $issue $handoff | Out-Null
    if ($LASTEXITCODE) { Write-Warning 'Optional Jira progress receipt unavailable.' }
}
$assignment = Get-Content -Raw -LiteralPath (Join-Path $PSScriptRoot 'gate1-assignment.txt')
if ($before.addition) {
    $assignment = @"
Perform independent Gate 1 QA for the isolated addition simulation {{ISSUE}}, handoff {{HANDOFF}}, GitHub {{RUN_URL}}.
Use methenaqa and VerifyMuse. The authorized target is the checked-out addition simulation at $($before.addition.url), Jira revision $($before.addition.id). Intake computed revision digest $($before.addition.hash) from the normalized HTML and the handoff's Addition offset line. Use this digest as the revision identifier. A hash of the raw HTML file is a separate file-identity value.
Read the discovery observation. Use the project Playwright helper to open that exact URL in fresh headless Chromium. Exercise the reported input pair and use 2+3, 0+0 and -2+3 for related coverage as applicable. Record the revision digest, actual tested inputs, expected sums and observed sums in Jira.
Apply the existing Gate 1 lifecycle and receipt schema, preserving synthetic labels and leaving the ticket unassigned. Record real operational failures through QABlocked.
"@
}
$assignment += @"

Gate 1 evidence policy (KAN-38 comment 12243): zero Jira attachments are valid throughout intake, verification and completion. Independently exercise the reported behavior. Inspect visual claims directly or use applicable original visual evidence. Attach and check retrieval of any relevant original you capture. Use null for attachment_id if no file forms part of this result. Missing files alone never justify waiting, QABlocked, QAUnverified or withholding a supported verdict.
In the independent Jira result comment, write a line "Gate 1 <VERDICT> for handoff {{HANDOFF}}" using the receipt verdict enum, include {{RUN_URL}}, and give separate plain-text lines beginning "Steps:", "Expected:" and "Observed:" describing the actions and actual observations. Include the environment and scope limits. Return that comment's native ID.
"@
$assignment = $assignment.Replace('{{ISSUE}}',$issue).Replace('{{HANDOFF}}',$handoff).Replace('{{RUN_URL}}',$runUrl)
$file = Join-Path $env:RUNNER_TEMP "gate1-$env:GITHUB_RUN_ID-$env:GITHUB_RUN_ATTEMPT.json"
$schema = "$file.schema.json"
try {
    $contract = Get-Content -Raw (Join-Path $PSScriptRoot 'receipt-schema.json') | ConvertFrom-Json
    $contract.properties.issue | Add-Member -NotePropertyName enum -NotePropertyValue @($issue)
    $contract.properties.handoff | Add-Member -NotePropertyName enum -NotePropertyValue @($handoff)
    [IO.File]::WriteAllText($schema,($contract | ConvertTo-Json -Depth 10))
    foreach ($name in 'OPENAI_API_KEY','CODEX_API_KEY','GITHUB_TOKEN','GH_TOKEN','ACTIONS_RUNTIME_TOKEN','GITHUB_ENV','GITHUB_OUTPUT','GITHUB_PATH','GITHUB_STEP_SUMMARY','GITHUB_STATE') {
        [Environment]::SetEnvironmentVariable($name,$null,'Process')
    }
    $env:ARETE_PLAYWRIGHT = Join-Path $PSScriptRoot 'browser-check.cjs'
    $OutputEncoding = New-Object System.Text.UTF8Encoding($false)
    $ErrorActionPreference = 'Continue'
    $assignment | & $codex -c windows.sandbox=mxc -c features.network_proxy=true -c "permissions.arete.extends=':workspace'" -c "permissions.arete.network={enabled=true,domains={'methena.com'='allow','api.media.atlassian.com'='allow'}}" -c default_permissions=arete exec --cd $project --skip-git-repo-check --model gpt-6.2-sol -c 'model_reasoning_effort="medium"' --output-schema $schema --output-last-message $file - *> $null
    $exitCode = $LASTEXITCODE
    $ErrorActionPreference = 'Stop'
    if ($exitCode -or !(Test-Path $file)) { throw "Verifier exited with code $exitCode without a usable receipt." }
    $receipt = Get-Content -Raw -Encoding UTF8 $file | ConvertFrom-Json
    if ($receipt.issue -cne $issue -or $receipt.handoff -cne $handoff) { throw 'Receipt identity mismatch.' }
    if ($receipt.state -eq 'BLOCKED') { throw ("Verifier blocked: " + $receipt.blocker) }
    if (!$receipt.result_comment) { throw 'Missing Jira result reference.' }
    $after = & node (Join-Path $PSScriptRoot 'admit.mjs') $codex $project $issue $handoff $receipt.result_comment
    if ($LASTEXITCODE) { throw 'Jira result readback failed.' }
    $after = $after | ConvertFrom-Json
    if (!$after.result -or $after.result.id -eq $handoff) { throw 'Jira result or claim comment missing.' }
    if ($receipt.state -eq 'SKIPPED') { Write-Output "Skipped; Jira reference $($after.result.id)"; return }
    Assert-Gate1Result $receipt $before $after
    Assert-Gate1Disposition $receipt $before $after
    if ($before.addition -and $receipt.verdict -ceq 'CONFIRMED') {
        & node (Join-Path $PSScriptRoot 'record-addition.mjs') $codex $project $issue $handoff $before.addition.hash $receipt.result_comment $runUrl
        if ($LASTEXITCODE) { throw 'Could not record immutable Gate 1 simulation evidence.' }
    }
    Write-Output "$issue $($receipt.verdict) - Jira comment $($after.result.id)"
    if ($null -ne $receipt.attachment_id) { Write-Output "Verification attachment $($receipt.attachment_id)" }
    try { & node (Join-Path $PSScriptRoot 'timings.mjs') $before.created $after.result.created } catch { Write-Warning 'Timing data unavailable.' }
    $global:LASTEXITCODE = 0
} finally {
    foreach ($path in $schema,$file) { if (Test-Path $path) { Remove-Item -LiteralPath $path -Force } }
}
