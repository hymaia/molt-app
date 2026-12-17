# Triage agent

Starter for the triage agent exercise: an agent, built with the Claude Agent SDK, that triages the tickets of a Jira project.

```bash
npm install
cp .env.example .env    # then fill in your token
npm run phoenix         # in another terminal: traces on http://localhost:6006
npm start               # runs src/agent.ts
```

- `src/tracing.ts`: a `query()` that sends its traces to Phoenix. Use it instead of the SDK's.
- No API key needed: the SDK uses your Claude Code login. If `ANTHROPIC_API_KEY` is set, it takes precedence.
- The Jira API is a small subset of Jira Cloud REST v3. The list of endpoints is at the root of `JIRA_BASE_URL`.
