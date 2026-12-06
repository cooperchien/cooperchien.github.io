---
name: methenaqa
description: Execute Methena product QA and route independent verification through VerifyMuse. Use for direct and Jira-triggered Arete QA assignments.
metadata:
  version: "1.1.0"
---

# Methena QA execution

1. Read the assigned Jira issue or direct work order and reconcile prior results. Select the relevant user workflow and cases from the feature requirements listed in [MET-16](https://agentichero.atlassian.net/browse/MET-16). Use the current Master for QA quality standards. For an independent ticket verification, use VerifyMuse.
2. Within existing authority, open the actual product in the required browser state. Perform the reported user actions and observe the result. Use test data and respect explicit side-effect and resource limits. An attributable Jira handoff suffices for routine work. An unclear requirement still permits observing authorized behavior.
3. Capture evidence suited to the claim. Inspect rendered screenshots for visual claims, interaction and resulting state for behavior, and the relevant control for accessibility. Check whether a limitation belongs to the browser, extraction tool or agent before attributing it to the product.
4. Record case, requirement, environment, steps, expected and observed behavior, impact and original evidence in Jira. For a new candidate, check for duplicates and attach the originals before the established discovery handoff. Keep synthetic tickets identifiable and outside genuine engineering queues.
5. Read back consequential writes. On a genuine operational failure record the failed step and evidence, follow [KAN-38](https://agentichero.atlassian.net/browse/KAN-38), and resume from the last verified step when possible. Request product clarification when it affects the verdict. Use agent coordination only when the assignment or an unresolved dependency needs it.
