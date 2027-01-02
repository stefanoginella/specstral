# Agents

The spawn contract of every command. `<plugin root>` is the folder that holds this `references/` folder.

## Goal

Each spawned agent starts with a fresh context, the model of its role, and a brief it can act on. The session gets every result before its next step. Failure modes to avoid: a malformed or empty result taken as a clean one; a turn that ends while no agent, background command, or monitor runs, which stops an unattended command.

## Invariants

- Roles: model and effort come from `agents.<role>` in `.specstral/config.yaml` (`"<model> <effort>"`); set both on each spawn. The file that names an agent gives its role. Why: the config holds the models, and rigor changes who does the work.
- Spawn only the agents that `build-rules.md`, `review.md`, `baseline-review.md`, `interview.md`, `triage-check.md`, and the `setup` skill name. Workers spawn no agents, except the `review-lead`, for its review. A spawn that `build-rules.md`, `review.md`, or `triage-check.md` requires is made also for a small step; an optional spawn is not made for work the session can finish in a handful of tool calls, or to check its own work. Why: each agent costs a fresh context, and a required spawn keeps the session's context small.
- When an agent pays: a spawn that the command's files name takes a sizeable, self-contained part of the work (an implementation, a fix round, a review, a research question, a wide code exploration), with a brief that holds what it needs and a short return; one agent, not several, when one can do it (not where those files count them, such as one `implementer` per task in `strict`). The session keeps the user dialogue, the decisions and gates, the record, and the states, and does a step that needs them itself. Why: the session's context carries every later step.
- Spawning (a contract):
  1. Every spawn runs in the background, also a single agent. In the foreground: a `review-lead` in a headless session, and the agents of a lead. Why: a headless session ends its background work, and a lead that ends loses its agents' results.
  2. A queue: at most 8 agents run at once. Start the agents of a step together, up to 8; the next one starts when one ends.
  3. Wait for every agent of a step before the next step, and for every agent before the session ends.
  Why: many agents at once share the user's rate limits, a rolling queue keeps each slot busy, and the next step needs all the results.
- Agent files: before the first brief of an agent, read only its brief part and its `## Return`, never the whole file: `awk '/^The brief gives/{p=1} /^## /{p=($0=="## Return")} p' '<plugin root>/agents/<agent>.md'`. Why: the rest costs thousands of tokens.
- Return shape (a contract): when an agent returns, check its result against the `## Return` format of its agent file before you use it; read only that `## Return` section, never the whole file, with `awk '/^## /{p=($0=="## Return")} p' '<plugin root>/agents/<agent>.md'`. Check each field and the last lines (a reviewer's `Checked:` and `Files not read:`). The reading file adds its own checks. When the brief named `specstral result add`, only the list of the step counts (`review-results.md`, `worker-results.md`). A result without its shape, or no result, gets one more spawn of that agent with the same brief (a `merger` none: `review-merge.md`; a `review-lead`: `review-lead.md`). For an agent that commits (`implementer`, `test-writer`), read `git log` and `git status` first (the client repo: `git log`, then `specstral set <ID> building`, whose refusal is the stop of `build-workspace.md`): the second brief also names the commits of the first run and the uncommitted files that its request explains (any other changed file: step 1 of `build-rules.md`), and asks only for the rest of the work, a commit that also holds those files, and the return. A second result without its shape is a blocker in the unit record's `## Blockers`: `- Agent: <agent> (<step>): no result in its return shape`; go on with the work that can do without. In an interview, `setup`, a triage, a baseline review, or a code map, the file that names the agent says what to do. Why: a malformed result looks like an empty one, and a silent empty review passes the unit.
- The interview is one step, so its research agents run while it goes on: ask the batches that need no result, and ask a question that needs a result only after its agent has returned. All of them return before the interview ends. Why: the user's time is scarce, and a question built on a missing fact asks for a guess.
- While an agent, a background command, or a monitor runs, end the turn to wait, and never poll it in the foreground (no sleep loop, no repeated read of its output or status): its end or event starts a new turn, and the Stop hook allows that stop. With none of them running, keep working. Why: a poll spends the session's context.

Claude Code: the Agent tool with `run_in_background: true` (foreground: `false`, when the tool has it), `subagent_type: specstral:<agent>`, and the `model` and `effort` parameters. A background command is Bash with `run_in_background: true`, a monitor is the Monitor tool. A background command's time limit goes in the command itself (the test runner's timeout option, or a `timeout` wrapper), and a monitor's loop ends at a deadline.

## Done when

- Every spawned agent has returned, and the session used or recorded its result.
