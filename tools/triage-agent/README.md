# Triage agent

Starter for the triage agent exercise: an agent, built with the Claude Agent SDK, that triages the tickets of a Jira project.

```bash
npm install
# get your project on https://molt-jira.hymalab.workers.dev/join, paste the command: it writes .env
npm run phoenix         # in another terminal: traces on http://localhost:6006
npm start               # runs src/agent.ts
```

- `src/tracing.ts`: a `query()` that sends its traces to Phoenix. Use it instead of the SDK's.
- `src/jira.ts`: the Jira calls you need: the project and its rules, the untriaged tickets, update a ticket, add a comment. A refused call throws a `JiraError` with Jira's own message.
- No API key needed: the SDK uses your Claude Code login. If `ANTHROPIC_API_KEY` is set, it takes precedence.
- The Jira API is a small subset of Jira Cloud REST v3. The list of endpoints is at the root of `JIRA_BASE_URL`.
