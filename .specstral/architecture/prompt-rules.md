# Prompt-writing rules

These rules apply to Specstral's own skills, agents, and reference files.

Structure:

- Each prompt gives a goal, invariants, and a definition of done. No step-by-step procedures. Numbered steps only where the order is a contract (example: AC tests are committed before code).
- Each invariant has a short reason (why).
- Say what good looks like: the purpose and the reader of the output, the priorities when goals conflict, and the named failure modes. Give one short good example where format or taste matters. No generic quality words. Why: models already know general quality; they need what is specific to the task.
- Strict on interfaces, free on method. Artifacts, frontmatter, IDs, and CLI calls are exact contracts. How to interview or how to code stays free.
- A rule with an exception names each exception (the command, the file, the case), not a class of units. Why: a class matches more units than the exception means (Q-006 F-09).
- Enforce in code, guide in prose. If the CLI, a hook, lint, or CI can check a rule, check it there and remove it from the prompt.
- Agent prompts put long data first (spec, diff) and the request last, each kind of content in its own tags.

Wording:

- No uppercase emphasis ("MUST", "NEVER", "CRITICAL"). Write "Use X when…".
- No general "double-check" or "verify your work". Where a check matters, name the one concrete check.
- No "think carefully" or "step by step". Effort controls thinking.
- No instructions to write out reasoning. Ask for a short rationale, or for evidence (file:line, test output).
- Host-neutral words: "ask the user", "spawn agent X". A host-specific tool name goes in a one-line adapter note, not in the core text. Why: Codex port (`architecture.md` `## Codex-ready`).
- An outside tool reached through an MCP (a design tool, a browser) goes by its class only, "a design-tool MCP" or "a browser MCP", never a product name or one of its calls, also not in an adapter note (the line above is for the host's own tools); a step that holds for only some tools of a class names the trait it needs ("a tool that keeps the edits until the user saves"); a step that needs a call says what the call does ("read which file is open"). Why: products change or vanish, a product name steers the session away from the tool of that class that it can reach, and the user picks the tools (Q-034).
- A count in a prompt names its unit (each `agents` role is one value). Why: `setup-missing-values` never reached its 5 values (Q-024 learnings).
- Hook messages are short. Why: frequent harness text after tool results can look like prompt injection.

Agents:

- Reviewers report all findings. A separate triage step filters them.
- Implementer agents get a scope invariant: deliver what the spec asks; suggest extras in the report, do not build them. When the checks pass, stop and report. No extra review rounds, no own reviewer subagents. Why: 5.5 models add unrequested tests, docs, and files, and can start their own review rounds at high effort.
- Delegation limits: an orchestrator spawns only the agents its rigor names (`work-units.md` `## Rigor`). `plan` (with its explore), `define`, and `quick` also spawn `researcher` agents for the interview (`commands.md` `## Start, interview, and close routines`), at any rigor. `setup` spawns `explorer` agents for the code facts of a brownfield repo above 100k tokens of tracked text, and a baseline review spawns two (the recon and the coverage critic, [baseline flow](baseline-flow.md)), and one normalizer `reviewer` per free-form import ([import](baseline-import.md)) (`setup-and-plan.md` `## setup`). Workers spawn no agents. No optional agent is spawned for work the session can finish in a handful of tool calls, or to check the session's own work; a spawn that a command's files require is made also for a small step. Why: 5.5 models delegate readily, and each agent costs a fresh context.
- When an agent pays (Q-017): a named spawn goes to a sizeable, self-contained part of the work (an implementation, a fix round, a review, a research question, a wide code exploration), with a brief that holds what it needs and a short return; one agent, not several, when one can do it (this merges no spawns that a command's files count, such as one implementer per task in `strict`). The session keeps the user dialogue, the decisions and gates, the record, and the states, and does a step that needs them itself. Why: the session's context carries every later step, so its reading and edits cost most there; and a fresh context costs its brief and its reading again (Anthropic prompting guidance, read 2026-12-03: Prompting best practices, Prompting Claude Opus 5).
- A session waits for all agents it spawned before it ends. `handoff` too: it writes their results into the handoff file (`commands.md` `## handoff`).
- Agent queue: at most 8 agents run at once. The other agents wait in a queue, and the next one starts when one finishes. This covers every spawn, also the review verifiers and panels. While an agent, a background command, or a monitor runs, the session ends its turn to wait, and never polls it in the foreground: its end or event restarts the session, and the `Stop` hook allows that stop (`cli.md` `## Hooks`). Why: many agents at once share the user's rate limits, and a rolling queue keeps each slot busy.
- Background commands and monitors: the session starts one only to wait for it, gives a command that can hang (a test runner, a watch mode) a time limit, and stops one that it no longer waits for before it ends the turn. Why: the `Stop` hook allows every stop while background work runs, so a forgotten or hung task turns the continuation off, and a poll spends the session's context on waiting.
- Agents never use `--no-verify`, never hard-code values to pass tests, explore the code before they change it, and remove their temporary files.
- Secrets: the `- Secrets:` line (`secrets.md`) is equal, by the prompt lint, in `templates/agents-block.md`, `references/start.md`, and each agent file. Why: a first `setup` run has no block yet, an agent does not read `start.md`, and its agent file is the one text that every host gives it. The `setup` skill also names the rule in its own invariants, before its first read of the project: no read and no command on a secret file until `start.md` is read. Why: in every other command the block is in the context from the start of the session, and a first `setup` run explores the project while it still loads its references (an eval run printed the key lines with a `sed` on `.env` before it had read `start.md`).
- Workspace: the `- Workspace:` line (`workspace.md` `## Agents`) is equal, by the prompt lint (rule `workspace`), in `references/start.md` and each agent file; in workspace mode, each agent brief also names the workspace path (`references/agents.md`). Why: a brief can drop a rule, an agent file cannot. The `AGENTS.md` block holds its own workspace line, only in workspace mode (`project-files.md` `## AGENTS.md managed block`). The `- Workspace writes:` line (`workspace-flow.md` `## Git in the client repo`) is equal, by the prompt lint (rule `workspace-writes`), in `references/build-rules.md`, `agents/implementer.md`, `agents/test-writer.md`, and `agents/checker.md`: the files of the session and the agents that commit, and of the checker with its temporary client worktree (M-019 D-18).
- History and temporary files, for agents and sessions: never rewrite a commit (no `reset` to an earlier commit, `rebase`, `commit --amend`, or squash); a correction is a new commit. The one exception is the explore-branch rebase of `setup-and-plan.md` `## plan`: its commits are unpushed, and no ID or record cites them yet. Temporary files and backups go in `.specstral/.local/tmp/` (gitignored), never in tracked paths or system folders, and are removed at the end; a temporary home or worktree comes from `mktemp -d` and is removed too. Why: AC-test commits are recorded by hash, findings and blockers cite commits, and a pushed branch needs a force push after a rewrite.
- Variants (Q-018, Q-029): the agents that run changed code (the verifier, the reviewer's mutation run, the checker, the test writer, and the implementer) run each changed version of the code that an allowed run needs only to watch a test fail or pass, then drops (a probe: a patch or fix tried against a reproduction test, a change that breaks code to prove a test goes red, a mutation run, which is one version in one worktree), and the unchanged version it compares with, in its own fresh temporary worktree (from `mktemp -d`) of the repo of the run (the project, the client repo, or a run-folder clone; never a copy of the project, never the project tree), never put a changed file back in place (`git checkout -- <file>`, `git restore`, `git stash`, `git reset --hard`, `git checkout <rev> <file>`, `git checkout .`; an agent undoes its own edit in the project tree with an edit), and remove each worktree before they return. The line allows no run of its own, and an agent's own work toward the request in the project tree (the test writer's test files, the implementer's code, an attempt later edited away included) is no version. The `- Variants:` line is equal in their agent files, by the prompt lint (rule `variants`). Why: a command that puts a file back matches a user's ask rule and stops an unattended run, and a fresh worktree needs no undo.
- Dry run and search scope (Q-022): the `- Dry run:` line (a dry run through a script runner is no proof; read the script and run the writing command itself with its own flag, where the agent's other rules allow a run; else the live-write rule holds) and the `- Search scope:` line (a file search in the project, an own temporary worktree, its workspace path, the session scratchpad, and the files of the brief; never the filesystem root or the home folder) are equal in each agent file, by the prompt lint (rules `dry-run` and `search-scope`). The `AGENTS.md` block holds both rules for the sessions (`principles.md` `## Safety`). Why: an agent does not read the block's text as its own rules, and a brief can drop a rule.
- Reads (Q-022): a session reads each file of a skill's `Read first` list in its own call, never several in one `cat`. The `AGENTS.md` block holds the rule, and the setup skill's `## Read first` for a first run, which has no block yet. Why: a long tool result is cut and stored in a file, the read of that file can fail, and the session then works without the reference (B-071: a first setup run lost `start.md` and read a `.env`).
- Research agents get today's date and search for facts that may have changed.
- Return shape: a result that lacks the shape of the agent's `## Return` gets one more spawn with the same brief. For an agent that commits (`implementer`, `test-writer`), the second brief also names the commits of the first run (from `git log`) and asks only for the rest and the return. Why: the same brief would do the work twice. A second such result is a blocker in the unit record: `- Agent: <agent> (<step>): no result in its return shape`; in an interview (no record yet), its fact question goes to the user in a later batch; in `setup`, the session finds the facts of an `explorer` agent itself (`setup-and-plan.md` `## setup`). The user decides an `Agent:` blocker like a finding blocker (`define-build-uat.md` `## uat`, `release-and-quick.md` `## release`), and `uat` can also run the step again. Why: a malformed result looks like an empty one, and a silent empty review passes the unit.

Unattended commands (`build`, `quick` after gate 1):

- Keep working until the checklist is closed. Stop only at a gate or before a risky action.
- Name the early stops to avoid: a progress summary with "next I will…", an offer to continue, a list of non-blocking decisions. Why: a model can end a turn with a report, and the work stops there.

Skill outline. Invariants stay near the top, because only the first ~5,000 tokens of a skill come back after compaction.

```
Goal:              one paragraph: what the output is for, and who reads it
Read first:        files to read
Invariants:        short list, each with a why
Output:            exact artifact format
Return:            what an agent returns (agents only)
Done when:         checkable list
Stop and ask when: short list (unattended commands: also the stops to avoid)
Example:           optional: one short good example, or a pointer to a template
```

`Done when` says when the work is finished. The goal, the whys, the failure modes, and the example say what good looks like. The same text is the rubric for the `llm` graders in evals.

