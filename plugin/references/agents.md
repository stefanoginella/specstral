# Agents

The spawn contract of every command that spawns agents. `<plugin root>` is the folder that holds this `references/` folder.

## Goal

Each spawned agent starts with a fresh context, the model of its role, and a brief it can act on. The session gets every result before its next step. Failure modes to avoid: a malformed or empty result taken as a clean one; a turn that ends while no agent, background command, or monitor runs, which stops an unattended command.

## Invariants

- Roles: model and effort come from `agents.<role>` in `.specstral/config.yaml` (`"<model> <effort>"`); set both on each spawn. The file that names an agent gives its role. Why: the config holds the models, and rigor changes who does the work.
- Spawn only the agents that `build-rules.md`, `review.md`, `baseline-review.md`, `interview.md`, `triage-check.md`, and the `setup` skill name. Workers spawn no agents. A spawn that `build-rules.md`, `review.md`, or `triage-check.md` requires is made also for a small step; an optional spawn is not made for work the session can finish in a handful of tool calls, or to check its own work. Why: each agent costs a fresh context, and a required spawn keeps the session's context small.
- When an agent pays: a spawn that the command's files name takes a sizeable, self-contained part of the work (an implementation, a fix round, a review, a research question, a wide code exploration), with a brief that holds what it needs and a short return; one agent, not several, when one can do it (this merges no spawns that those files count, such as one `implementer` per task in `strict`). The session keeps the user dialogue, the decisions and gates, the record, and the states, and does a step that needs them itself. Why: the session's context carries every later step, and a fresh context costs its brief and its reading again.
- Spawning (a contract):
  1. Every spawn runs in the background, also a single agent.
  2. A queue: at most 8 agents run at once. Start the agents of a step together, up to 8; the others wait, and the next one starts when one ends.
  3. Wait for every agent of a step before the next step, and for every agent before the session ends.
  Why: many agents at once share the user's rate limits, a rolling queue keeps each slot busy, and the next step needs all the results.
- Return shape (a contract): when an agent returns, check its result against the `## Return` format of its agent file before you use it; read only that `## Return` section, never the whole file, with `awk '/^## /{p=($0=="## Return")} p' '<plugin root>/agents/<agent>.md'`. Check each field and the last lines (a reviewer's `Checked:` and `Files not read:`). The reading file adds its own checks. When the brief named `specstral result add`, only the list of the step counts (`review-results.md`, `worker-results.md`). A result without its shape, or no result, gets one more spawn of that agent with the same brief (a `merger` none: `review-merge.md`). For an agent that commits (`implementer`, `test-writer`), read `git log` and `git status` first (the client repo: `git log`, then `specstral set <ID> building`, whose refusal is the stop of `build-workspace.md`): the second brief also names the commits of the first run and the uncommitted files that its request explains (any other changed file: step 1 of `build-rules.md`), and asks only for the rest of the work, a commit that also holds those files, and the return. A second result without its shape is a blocker in the unit record's `## Blockers`: `- Agent: <agent> (<step>): no result in its return shape`; go on with the work that does not need that result. In an interview, `setup`, a triage, or a baseline review, the file that names the agent says what to do. Why: a malformed result looks like an empty one, and a silent empty review passes the unit; a whole agent file costs thousands of tokens.
- The interview is one step, so its research agents run while it goes on: ask the batches that need no result, and ask a question that needs a result only after its agent has returned. All of them return before the interview ends. Why: the user's time is scarce, and a question built on a missing fact asks for a guess.
- While an agent, a background command, or a monitor runs, end the turn to wait, and never poll it in the foreground (no sleep loop, no repeated read of its output or status): its end or event restarts the session, and the Stop hook allows that stop. With none of them running, keep working. Why: the end of background work, or a monitor's event, arrives as a new turn; a poll spends the session's context on waiting.

Claude Code: the Agent tool with `run_in_background: true`, `subagent_type: specstral:<agent>`, and the `model` and `effort` parameters. A background command is Bash with `run_in_background: true`, a monitor is the Monitor tool. Each agent's or command's end, and each monitor event, arrives as a task notification that starts a new turn. A background command's time limit goes in the command itself (the test runner's timeout option, or a `timeout` wrapper), and a monitor's loop ends at a deadline.

## Done when

- Every spawned agent has returned, and the session used or recorded its result.
