# Roll back Gate 1

To roll back sign-in startup, disable the scheduled task named **Arete Gate 1 runner at sign-in**. Disabling the trigger preserves the running listener and permits re-enabling it later.

The Git tag arete-v1.0-rc1 preserves the verified workflow and launcher at 848c4306c299a87ddb60fd4014e11b63bf91fb33. The deployment/baseline folder preserves the contemporaneous external instructions. While work is confined to production-v1, main requires no rollback.

After rollout, let active work finish, revert the specific rollout commit on main through the existing repository process, and read back the workflow, launcher and ref. Keep the project-local pinned packages, runner registration, native Jira rules and account connections. For a host move, drain and stop the replacement listener before starting the previous one. Confirm GitHub sees exactly one eligible listener. Reconcile any in-flight Jira receipt and attachments before retrying an incomplete original handoff. A code rollback does not revoke the current KAN-38 lifecycle amendment.
