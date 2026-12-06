# Project discovery configuration

These are **locations only**, not cached facts about the current product or ticket states. Retrieve fresh content at verification time, using the connected tools with actual user authorization.

## Methena initial configuration

- Jira site: https://agentichero.atlassian.net/
- Jira project key: `KAN`
- Evidence Drive folder: [internal Drive reference]
- Jira governance source: `jira-ticket-governance-v1.md` at [internal Drive reference]
- Current source-of-truth principle: Jira tracks issues, workflow and accepted review records. Drive holds evidence files, manifest and historical artifacts. Test case catalog and exploration charters are versioned test assets.
- Evidence baseline example (historical, not live): October 10, 2026 run `methena-qa-2026-10-10`.
- Historical benchmark keys: `KAN-34` for Grade 1–6 Step 4, `KAN-35` for SAT 1620, `KAN-36` for Privacy Promise. These are not current status claims and must be reread.

For a new project, create a project configuration with explicit authorized Jira space, evidence source, requirements source, executor and reviewer identities, review queue convention, and allowed status transitions. Do not hardcode `KAN` into the universal review methodology.

## Project-specific lessons that warrant regression protection

The early Muse runs contained a false positive about icon glyph rendering attributed to an isolated webfont load and an incorrect inference about a Privacy Promise link from an accessibility-tree representation. Later Privacy Promise click evidence conflicted across sessions. City and State dropdown duplicate observations were later retracted because an accessibility representation combined entries across controls. A Rice versus Stanford school mismatch lacked selection-side evidence. The Grade 1–6 screenshot handoff lacked its before-click image. These examples inform how to test an evidence pack but do **not** determine current software quality. Read current Jira and corrected evidence before drawing conclusions.

### Role separation

- Project owner approves business rules, scope, risky/destructive actions, and final release/risk decisions.
- Muse performs browser QA and Jira issue administration within authorized limits.
- VerifyMuse is the independent evidence reviewer; does not pretend to have executed Muse's browser.
- Kamal provides selective professional methodology review and independent estimated manual effort, not a review of every case.
- Fufu coordinates engineering; engineers diagnose, fix and provide deployed build identification.

### Trigger limitation

A configured Jira issue, Slack message, or Gmail email can carry a verification request. Merely saving this skill does not subscribe the current chat to external events or schedule work. If a configured automation exists, ensure its permissions and correct unique request ID before acting. Otherwise run via a normal user chat such as `VerifyMuse review KAN-35`.
