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

Readers (I-008 D-06, from [R-010](../research/R-010-model-prompt-guidance.md)):

- A plugin file is judged by its reader: the session (the user's model, an Opus or Fable model) or the agent of a role (its model and effort in `config.yaml` `agents:`). A line that one reader needs can be noise, or over-trigger, for another. Why: the vendor guidance depends on the model and the effort, so a cut depends on who reads the file.
- "never" gets its scope and its reason in the same line ("never X in Y, because Z"). Why: a model treats "never" as absolute, and a rule without its scope over-applies. A prose rule: no lint pattern can judge a scope.
- No thinking lines and no verify lines where an Opus reader reads them: effort controls thinking, and an Opus model verifies its own work. A concrete check that the output needs (a named test run, the quote check of a finding) is no verify line.
- A Sonnet agent (the `mechanical` role, `medium` effort) keeps three lines: the scope line (do what the brief asks; add no feature, test, file, doc, or refactor it did not ask for), the stop line (keep working until the request is done; stop only when it cannot go on without the session, or before a risky step), and the real-check line (run a check that exercises the result; a syntax-only check does not count). Why: at `medium` effort Sonnet adds extras, checks in early, and can skip the check without them.
- Unattended commands keep their named early stops (below), and every file keeps its confirmation rules (a live write, a push, a merge, a gate). Why: naming the early stops works, and the guidance keeps confirmation for risky actions at every effort.
- The prompt lint refuses three line kinds in a plugin `.md` file, each one case-insensitive pattern with its variants (M-034 D-06): rule `in-doubt` ("in doubt" anywhere); rule `think-less` ("think less", "think briefly", "think quickly"; "don't", "do not", "no need to", or "avoid" before "think", "overthink", or "reason"); rule `tool-minimizing` ("minimize", "reduce", or "limit" (the number of) tool calls or tool use; "as few" or "fewer" tool calls; tools "only when (strictly) necessary"). Why: these lines over-trigger or do not work on current models, and a reworded line has the same effect.

Agents:

- Reviewers report all findings. A separate triage step filters them.
- Implementer agents get a scope invariant: deliver what the spec asks; suggest extras in the report, do not build them. When the checks pass, stop and report. No extra review rounds, no own reviewer subagents. Why: 5.5 models add unrequested tests, docs, and files, and can start their own review rounds at high effort.
- Delegation limits: an orchestrator spawns only the agents its rigor names (`work-units.md` `## Rigor`). `plan` (with its explore), `define`, and `quick` also spawn `researcher` agents for the interview (`commands.md` `## Start, interview, and close routines`), at any rigor. `setup` spawns `explorer` agents for the code facts of a brownfield repo above 100k tokens of tracked text, and a baseline review spawns two (the recon and the coverage critic, [baseline flow](baseline-flow.md)), and one normalizer `reviewer` per free-form import ([import](baseline-import.md)) (`setup-and-plan.md` `## setup`). Workers spawn no agents. No optional agent is spawned for work the session can finish in a handful of tool calls, or to check the session's own work; a spawn that a command's files require is made also for a small step. Why: 5.5 models delegate readily, and each agent costs a fresh context.
- When an agent pays (Q-017): a named spawn takes a sizeable, self-contained part of the work, and the session keeps the dialogue, the gates, the record, and the states: `plugin/references/agents.md` `## Invariants` (`- When an agent pays`) (M-036). Source: the Anthropic prompting guidance, read 2026-12-03 (Prompting best practices, Prompting Claude Opus 5).
- A session waits for all agents it spawned before it ends. `handoff` too: it writes their results into the handoff file (`commands.md` `## handoff`).
- Agent queue: at most 8 agents run at once, in a rolling queue that covers every spawn, also the review verifiers and panels; while an agent, a background command, or a monitor runs, the session ends its turn to wait, and the `Stop` hook allows that stop (`cli.md` `## Hooks`). The rule: `plugin/references/agents.md` `## Invariants` (`- Spawning`).
- Background commands and monitors: started only to wait for, with a time limit, and stopped before the turn ends when no longer awaited: `plugin/references/build-rules.md` `## Invariants`.
- Agents never use `--no-verify`, never hard-code values to pass tests, explore the code before they change it, and remove their temporary files.
- Secrets: the `- Secrets:` core line (`secrets.md` `## Rule`) is equal, by the prompt lint (rule `secrets`), in `templates/agents-block.md`, `references/start.md`, and each agent file; the `- Secrets in a session:` line is equal (rule `secrets-session`) in the block template and `start.md`, and an agent file that holds it fails (M-035 D-01, D-04). Why: a first `setup` run has no block yet, an agent does not read `start.md`, and its agent file is the one text that every host gives it; `start.md` keeps its own copy for a first `setup` run and a project whose `CLAUDE.md` lost the `@AGENTS.md` import. The `setup` skill also names the rule in its own invariants, before its first read of the project: no read and no command on a secret file until `start.md` is read. Why: in every other command the block is in the context from the start of the session, and a first `setup` run explores the project while it still loads its references (an eval run printed the key lines with a `sed` on `.env` before it had read `start.md`).
- Workspace: the `- Workspace:` line (`workspace.md` `## Agents`) is equal, by the prompt lint (rule `workspace`), in `references/start.md` and each agent file; in workspace mode, each agent brief also names the workspace path (`references/agents.md`). Why: a brief can drop a rule, an agent file cannot. The `AGENTS.md` block holds its own workspace line, only in workspace mode (`project-files.md` `## AGENTS.md managed block`). The `- Workspace writes:` line (`workspace-flow.md` `## Git in the client repo`) is equal, by the prompt lint (rule `workspace-writes`), in `references/build-rules.md`, `agents/implementer.md`, `agents/test-writer.md`, and `agents/checker.md`: the files of the session and the agents that commit, and of the checker with its temporary client worktree (M-019 D-18).
- History and temporary files, for agents and sessions: no commit is rewritten, and temporary files go in `.specstral/.local/tmp/` (a temporary home or worktree from `mktemp -d`), removed at the end: `plugin/references/build-rules.md` `## Invariants` (`- History`), and the `- History:` line, equal in `agents/implementer.md` and `agents/test-writer.md` by the prompt lint (rule `history`). The one exception is the explore-branch rebase of `setup-and-plan.md` `## plan`: its commits are unpushed, and no ID or record cites them yet.
- One home (M-035 D-03, B-238): each shared plugin text has one home. A copy between files that one session loads becomes one copy, and the other file points to it by its line label. A copy that an agent needs in its own file is a labelled line that the prompt lint keeps equal: besides the lines of this section, `- Line numbers:` and `- Reads of an ad-hoc review:` in `agents/reviewer.md` and `agents/verifier.md` (rules `line-numbers` and `adhoc-reads`), and the whole `- Confidence:` line of `references/review.md` and `agents/reviewer.md` (rule `review-tables`). The prompt lint (rule `shared-run`) fails on a run of 40 or more words that two plugin `.md` files share outside a lint-kept line, unless the pair is on its allow list, a constant in `scripts/lint-prompts.ts` with one reason per entry. Why: copies drift apart, a pointer in an agent file is a read that the agent may skip, and a later cut must be one edit.
- Variants (Q-018, Q-029): the agents that run changed code (the verifier, the reviewer's mutation run, the checker, the test writer, and the implementer) run each changed version that a run needs only to watch a test, and its unchanged twin, in a fresh temporary worktree of the repo of the run, and never put a changed file back in place; the `- Variants:` line of `plugin/agents/verifier.md` `## Invariants` holds the rule, equal in their agent files by the prompt lint (rule `variants`). Why: a command that puts a file back matches a user's ask rule and stops an unattended run.
- Dry run and search scope (Q-022): the `- Dry run:` line (a dry run through a script runner is no proof; read the script and run the writing command itself with its own flag, where the agent's other rules allow a run; else the live-write rule holds) and the `- Search scope:` line (a file search in the project, an own temporary worktree, its workspace path, the session scratchpad, and the files of the brief; never the filesystem root or the home folder) are equal in each agent file, by the prompt lint (rules `dry-run` and `search-scope`). The `AGENTS.md` block holds both rules for the sessions (`principles.md` `## Safety`). Why: an agent does not read the block's text as its own rules, and a brief can drop a rule.
- Reads (Q-022): a session reads each file of a skill's `Read first` list in its own call, never several in one `cat`. The `AGENTS.md` block holds the rule, and the setup skill's `## Read first` for a first run, which has no block yet. Why: a long tool result is cut and stored in a file, the read of that file can fail, and the session then works without the reference (B-071: a first setup run lost `start.md` and read a `.env`).
- Research agents get today's date and search for facts that may have changed.
- Return shape: a result that lacks the shape of the agent's `## Return` gets one more spawn (for an agent that commits, a brief that names the commits of the first run; why: the same brief would do the work twice), and a second one is a `- Agent: <agent> (<step>): no result in its return shape` blocker in the unit record (in an interview, a later batch; in `setup`, the session finds the facts): `plugin/references/agents.md` `## Invariants` (`- Return shape`). The user decides an `Agent:` blocker like a finding blocker (`define-build-uat.md` `## uat`, `release-and-quick.md` `## release`), and `uat` can also run the step again. Why: a malformed result looks like an empty one, and a silent empty review passes the unit.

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

