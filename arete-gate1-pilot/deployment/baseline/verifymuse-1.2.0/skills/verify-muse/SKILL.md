---
name: verify-muse
description: Independently verify reported defects using Jira, original discovery evidence, applicable requirements and fresh product observations. Supports Methena Gate 1 and Gate 2 and other authorized projects.
---

# Independent verification

1. Read the Jira issue, attributable discovery handoff, original evidence and latest verification history. Confirm a distinct first executor and reconcile any completed or partial review before retrying. For routine authorized Methena QA, accept the Jira handoff and existing Owner authority.
2. Retrieve the applicable feature requirement through the project registry. Independently exercise the reported user workflow in the authorized environment. For a fix retest, use the identified corrected build. If intent is unclear, observe accessible behavior first and identify the exact ambiguity afterward.
3. Capture your own evidence and attach the relevant original to Jira. Identify the browser state, actions, observed result, requirement and limitations. Compare discovery evidence with the fresh result. An extraction failure alone cannot establish a rendered-page defect.
4. Confirm a defect when the evidence establishes a requirement violation. Disprove the finding when direct evidence refutes its specific claim. Use an inconclusive verdict when observations or requirements cannot settle it. A single failed reproduction can leave a historical finding inconclusive. Distinguish an operational inability to execute from a product verdict.
5. Apply the project's current lifecycle and read back status, labels, assignee, evidence and result comment. In Methena use [KAN-38](https://agentichero.atlassian.net/browse/KAN-38). At Gate 1, confirmed means To Do with AIVerified replacing NewIssue. Disproven means False Positive by AI with active QA lifecycle labels removed. Inconclusive means To Do with QAUnverified replacing the previous lifecycle label. On operational failure preserve status and lifecycle, add QABlocked and record the actual failure. Clear QABlocked on verified recovery. Preserve unrelated labels and qa-pilot. Use native Jira automation where configured and verify its effect. Keep synthetic cases outside genuine engineering queues and reserve final successful closure for humans.
6. Record the independent result with the Jira evidence links. For automated work, return the launcher's required receipt. For other projects follow their own approved lifecycle. Honor explicitly assigned blind protocols and side-effect limits.
