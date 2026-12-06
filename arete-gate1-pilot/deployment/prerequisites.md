# Gate 1 prerequisites

Use Windows x64 with Windows PowerShell 5.1, Git, Node.js x64 (qualified on 20.11.0) and npm. The runner, Codex and Jira connection must belong to the intended Windows user. Use the default Codex home. Keep the machine awake and the runner connected.

Use the authenticated private GitHub repository and one runner with label `arete-gate1-windows`. The working listener is version 2.338.2 in a signed-in Windows session. Headless execution is proven. Restart after logout or reboot and a dedicated Windows service account require separate qualification before replacing this listener. A second listener with the same label could process concurrent copies of a handoff.

Sign in to ChatGPT with the entitled Codex account and connect Atlassian under that account. The connector needs read, comment, attachment, edit, link and transition access in KAN and read access to the applicable MET requirements. Do not copy saved credentials between accounts. [OpenAI automated authentication](https://developers.openai.com/codex/noninteractive/)
