# Arete Gate 1 on Windows

The interactive Windows GitHub Actions runner processes Jira discovery handoffs sequentially. It uses headless Chromium and the existing Jira connector. No desktop input is needed.

Gate 1 accepts tickets and verification results with zero attachments. An attributable discovery handoff starts the review. The independent verifier exercises the product and records the steps, expectation, observations, verdict, original handoff and run URL in Jira. The runner reads that result and the lifecycle back. When a verifier includes an original file, it also checks retrieval and cites the attachment. The same evidence policy applies to production and simulation cases. [Gate 1 evidence decision](https://agentichero.atlassian.net/browse/KAN-38?focusedCommentId=12243)

## Reproduce the qualified installation

1. Set the project directory to `%USERPROFILE%\Documents\Methena\AI QA` and restore the project AGENTS.md, methenaqa and VerifyMuse skills. The runner account needs its authorized Codex sign-in and Jira connection.
2. From that directory, use Node 20 and npm to install the pinned CLI and browser locally:

   ```powershell
   npm.cmd install --prefix .arete-runner-cli --save-exact @openai/codex@0.172.0 playwright@1.65.2
   $env:PLAYWRIGHT_BROWSERS_PATH = Join-Path (Resolve-Path .arete-runner-cli) 'browsers'
   & .\.arete-runner-cli\node_modules\.bin\playwright.cmd install chromium
   ```

3. Start the configured self-hosted Windows x64 runner with the repository label `arete-gate1-windows` in continuous mode. The workflow checks out the repository. The Gate 1 launcher selects MXC, a workspace-based network profile, and Medium reasoning. Its application proxy permits Methena and Atlassian Media. System DNS and proxy settings are not involved in setup.
4. Use `require(process.env.ARETE_PLAYWRIGHT).launchBrowser()` inside the verifier. The helper selects the project-local Chromium installation and routes the website through the runtime proxy. Jira originals and uploads use connector-issued transfers to `api.media.atlassian.com`. Never store connector transfer credentials in the checkout.
5. Run the existing runtime check to exercise the background browser and validate an original/evidence round trip on the designated qualification issue. Gate 1 uses the seven-field receipt and re-reads the resulting Jira state. The workflow and scripts carry the exact configuration.
