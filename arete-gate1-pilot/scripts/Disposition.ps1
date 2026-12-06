function Assert-Gate1Result($receipt,$before,$after) {
    if (!$after.verifiedVerdict -or $after.verifiedVerdict -cne $receipt.verdict) {
        throw 'Independent Jira observations, verifier attribution, verdict or run binding missing.'
    }
    if ($before.addition -and !$after.result.body.Contains($before.addition.hash)) {
        throw 'The independent Jira result does not identify the tested simulation revision.'
    }
    if ($null -eq $receipt.attachment_id) { return }
    $evidence = @($after.attachments | Where-Object { $_.id -eq $receipt.attachment_id -and $_.size -gt 0 -and $_.author -eq $after.result.author })
    if (!$evidence.Count) { throw 'Cited verifier attachment missing, empty or attributed to another account.' }
    if (@($before.attachments | Where-Object { $_.id -eq $receipt.attachment_id }).Count) {
        throw 'Cited verification attachment predates this independent run.'
    }
}

function Assert-Gate1Disposition($receipt,$before,$after) {
    $lifecycle = 'NewIssue','AIVerified','QAReady','QAReview','QAPassed','QAReopened','QAUnverified'
    $active = @($after.labels | Where-Object { $_ -cin $lifecycle })
    foreach ($label in $before.labels) {
        if ($label -cnotin $lifecycle -and $label -cne 'QABlocked' -and $label -cnotin $after.labels) { throw "Unrelated Jira label lost." }
    }
    if ('QABlocked' -cin $after.labels -or ('qa-pilot' -cin $after.labels -and $after.assignee)) { throw 'Jira recovery or synthetic isolation incomplete.' }
    switch ($receipt.verdict) {
        CONFIRMED { $valid = $after.status -ceq 'To Do' -and ($active -join ',') -ceq 'AIVerified' -and 'Duplicate' -cnotin $after.labels }
        FALSE_POSITIVE { $valid = $after.status -ceq 'False Positive by AI' -and !$active.Count -and !$after.assignee }
        INCONCLUSIVE { $valid = $after.status -ceq 'To Do' -and ($active -join ',') -ceq 'QAUnverified' -and !$after.assignee }
        DUPLICATE {
            $valid = $after.duplicate -and !$after.assignee -and $after.status -ceq 'To Do' -and
                ($active -join ',') -ceq 'AIVerified' -and 'Duplicate' -cin $after.labels
        }
        default { $valid = $false }
    }
    if (!$valid) { throw 'Jira disposition disagrees with verifier result.' }
}
