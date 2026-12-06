$ErrorActionPreference='Stop'
. (Join-Path $PSScriptRoot '../scripts/Disposition.ps1')
$receipt=@{verdict='CONFIRMED';attachment_id=$null}
$initial=@{attachments=@();addition=$null}
$observed=@{verifiedVerdict='CONFIRMED';result=@{author='verifier';body='independent test'};attachments=@()}
Assert-Gate1Result $receipt $initial $observed
$receipt.attachment_id=103
$rejected=$false
try {Assert-Gate1Result $receipt $initial $observed} catch {$rejected=$true}
if(!$rejected){throw 'Claimed but missing attachment accepted'}
$observed.attachments=@(@{id='103';size=123;author='verifier'})
Assert-Gate1Result $receipt $initial $observed
$receipt.attachment_id=$null
$observed.verifiedVerdict='FALSE_POSITIVE'
$rejected=$false
try {Assert-Gate1Result $receipt $initial $observed} catch {$rejected=$true}
if(!$rejected){throw 'Mismatched text-only verdict accepted'}
$before=@{labels=@('NewIssue','qa-pilot','other','QABlocked')}
foreach($v in 'CONFIRMED','FALSE_POSITIVE','INCONCLUSIVE','DUPLICATE'){
    $after=@{labels=@('qa-pilot','other');status='To Do';assignee='';duplicate=$false}
    switch($v){
        CONFIRMED {$after.labels+='AIVerified'}
        FALSE_POSITIVE {$after.status='False Positive by AI'}
        INCONCLUSIVE {$after.labels+='QAUnverified'}
        DUPLICATE {
            $after.duplicate=$true
            $rejected=$false
            try {Assert-Gate1Disposition @{verdict=$v} $before $after} catch {$rejected=$true}
            if(!$rejected){throw 'Link-only duplicate accepted'}
            $after.labels+=@('AIVerified','Duplicate')
        }
    }
    Assert-Gate1Disposition @{verdict=$v} $before $after
    $after.labels+='QABlocked'
    $rejected=$false
    try {Assert-Gate1Disposition @{verdict=$v} $before $after} catch {$rejected=$true}
    if(!$rejected){throw 'Stale exception accepted'}
}
