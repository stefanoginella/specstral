# Agents

The spawn contract of every command that spawns agents: the agents of `build-rules.md` and the review of `review.md`, in `build`, `quick`, and `uat`. `<plugin root>` is the folder that holds this `references/` folder.

## Goal

Each spawned agent starts with a fresh context, the model of its role, and a brief it can act on. The session gets every result before its next step, and the user's rate limits carry the agents. The reader is the session that spawns. Failure modes to avoid: more than 8 agents at once; a step that starts before every agent of the step before it has returned; a turn that ends while no agent runs, which stops an unattended command.

## Invariants

- Roles: model and effort come from `agents.<role>` in `.specstral/config.yaml` (`"<model> <effort>"`); set both on each spawn. The file that names an agent gives its role. Why: the config holds the models, and rigor changes who does the work.
- Spawn only the agents that `build-rules.md` and `review.md` name. Workers spawn no agents. No agent for work the session can finish in a few tool calls, or to check its own work. Why: each agent costs a fresh context.
- Spawning (a contract):
  1. Every spawn runs in the background, also a single agent.
  2. A queue: at most 8 agents run at once. Start the agents of a step together, up to 8; the others wait, and the next one starts when one ends.
  3. Wait for every agent of a step before the next step, and for every agent before the session ends.
  Why: many agents at once share the user's rate limits, a rolling queue keeps each slot busy, and the next step needs all the results.
- While an agent runs, end the turn to wait: the agent's end restarts the session, and the Stop hook allows that stop. With no agent running, keep working. Why: a background agent's result arrives as a new turn; a turn that ends with no agent running stops the work.

Claude Code: the Agent tool with `run_in_background: true`, `subagent_type: specstral:<agent>`, and the `model` and `effort` parameters. Each agent's end arrives as a notification that starts a new turn.

## Done when

- Every spawned agent has returned, and the session used or recorded its result.
- No more than 8 agents ran at once.
