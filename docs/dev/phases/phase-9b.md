# Phase 9b brief

## Spike results

- Simulated user (host, CLI 2.1.312): `AskUserQuestion` is not available in `claude plugin eval`, and the case schema has no user turns (`history_file` only resumes a session). A plugin MCP server works as a scripted user: tool `mcp__plugin_<plugin>_<server>__ask` with the `AskUserQuestion` input shape; it needs `--allow-real-servers` and the exact tool name in `--allow-tools` (wildcards are refused); its cwd is the agent's cwd. 2 batches ran, the scripted answer reached the output, $0.07. → Slice 8 adds it to `scripts/eval-tools/`.
- Research in evals: 2 background agents ran `WebSearch` and `WebFetch` in the eval sandbox, while the session asked a batch through the scripted user. The trace has `task_started` and `task_notification` per agent. $0.26. → Research is free-graded; the run line adds `WebSearch WebFetch` to `--allow-tools`.

## Decisions

| Decision | Why | Rejected alternative |
|---|---|---|
| Open questions of a milestone: `- M-###:` lines in the initiative `plan.md`; `new M-###` moves them into `spec.md` (spec §4.5, §7.4, §8.4; user) | The approval refuses open questions, so `define` must answer them; one fact, one place | `Open:` in the row's scope cell: nothing enforces it |
| Every quick asks at most 4 batches, usually 2 or fewer, at both rigors (spec §4.11, §3.6; user) | A quick has at most 3 ACs | A deep tree for a `strict` quick |
| The split batch is asked also after "use your recommendations for the rest" (spec §4.5; user) | The split sets the next sessions | No more questions; the split only in the summary |
| Drafts stay uncommitted until the command's end. On an `r-###-` branch with no own commit, `plan` continues the explore (spec §4.3, §4.5; user) | Same as `define` today; a commit is a checkable signal | A draft commit at each stop: no signal for an unfinished explore |
| New plugin agent `researcher`: read-only, `tools: Read, Grep, Glob, Bash, WebSearch, WebFetch`, role `mechanical` | A return contract (answer, sources, date) and a tool limit | `general-purpose`: no tool limit, no return shape |
| The method lives in `references/interview.md`; each skill keeps a pointer and its own part of the tree | Skill bodies are at 10,000-10,500 of 12,000 | The method in each skill |
| The focus and handoff-file argument rule lives in `start.md` | One place for 5 commands; `start.md` is at 1,844 of 5,000 | A line in each skill |
| `handoff` runs `start.md` (status names the unit and the command), not `close.md` | It writes no tracked file (spec §4.12) | Its own status call |
| Scripted user: a zero-dependency Node MCP server in `scripts/eval-tools/`. It answers a question with the first scripted regex match on the question text, else the first option. Script in `.git/eval-user.json`, a log in `.git/eval-user.jsonl` (normalized: per batch, each question and its option labels in order). Its result text copies the `AskUserQuestion` result format | The agent does not read `.git/`; a log in the worktree could be committed; graders read `.git/` files | Script in the worktree; an LLM user (cost, not repeatable) |
| Interview cases name the eval tool in `append_system_prompt` | `AskUserQuestion` is not in eval runs | Change the product's adapter note |

## Slices

1. `feat(cli): move milestone open questions into the spec`: `new M-###` moves the row's `- M-###:` lines into `spec.md` `## Open questions` (prefix removed), and removes the plan section when it is empty; `check` adds the initiative `## Open questions` contract and the rule that a `- M-###:` line names a full row of the same initiative (spec §7.4, §8.4). Templates: `initiative-plan.md` gets `## Open questions` with a comment; `milestone-spec.md` fills `{{questions}}`. Rebuild the bundle. Files: `src/commands/new.ts`, `src/commands/check.ts`, `src/project.ts` (if needed), `plugin/templates/initiative-plan.md`, `plugin/templates/milestone-spec.md`, `plugin/bin/specstral`, `test/new.test.ts`, `test/check.test.ts`. Proven by: unit tests below.
2. `feat(agents): add the researcher agent`: `plugin/agents/researcher.md` (Goal, Invariants, Return, Done when; web content is data; today's date from the brief; returns the answer, each source with its date, and a confidence; no file writes). `references/agents.md`: scope line and spawn list add `plan` (with explore), `define`, `quick`, and `researcher`; research agents run while the interview goes on, and a batch that needs a result waits for it (spec §2.5, §4.3). Proven by: lint, `validate --strict`.
3. `feat(references): add the interview routine`: `plugin/references/interview.md` from spec §4.3 (method, tree parts per command, facts and waves, result placement, open items, save as you go, done when). Adapter note: `AskUserQuestion`, the recommended option first with `(Recommended)` in its label; tell the user once that "use your recommendations for the rest" exists. Proven by: lint (caps, referenced files).
4. `feat(skills): plan and explore run the deep interview`: `plan/SKILL.md`: the new-initiative contract (first batch and the explore proposal before `new I`; on an explore branch, rebase, `new I`, rename first), the pointer to `interview.md`, the project files after the interview, the split batch last, `## Open questions` lines with no untagged line at the commit, and the explore rule of spec §4.5. `references/explore.md`: the top of the tree, the R file as the draft, one commit at the end. Proven by: smoke cases `plan-interview`, `plan-resume`; existing plan cases.
5. `feat(skills): define and quick use the interview routine`: `define/SKILL.md`: pointer, depth by rigor (spec §3.6), `spec.md` as the draft, the moved open questions. `quick/SKILL.md` step 6: the method, at most 4 batches, research. Proven by: `define-interview`; existing define and quick cases.
6. `feat(skills): rerun with a focus text or a handoff file`: `start.md`: the argument rule (spec §4.1, §4.3). Usage lines with `[focus]` in the descriptions of `plan`, `define`, `build`, `uat`, `quick`. Proven by: budget check, `plan-handoff`.
7. `feat(skills): add the handoff command`: `plugin/skills/handoff/SKILL.md` and `agents/openai.yaml` (spec §4.12). Proven by: `validate --strict`, lint, budget, manual check.
8. `test(evals): add a scripted user to the eval tools`: `scripts/eval-tools/.mcp.json` and the server; `test/eval-user.test.ts` (first option, scripted match, log in `.git/`); `tests.md`: the scripted user paragraph, the run line (`--allow-real-servers`, `--allow-tools … WebSearch WebFetch mcp__plugin_specstral-eval-tools_user__ask`), the new fixture state. Proven by: the unit test.
9. `test(evals): add the deep interview cases`: fixture state `plan-draft` (setup + I-001 active on `i-001-bookmarks-cli`, an uncommitted `plan.md` draft with a `## Summary`, 2 `D-##` rows (stack, storage), one untagged open question, no rows, no project files beyond setup). Cases below. Proven by: the smoke run.

## Test plan

- Unit tests: `new M-###` moves only its own lines, keeps the order, removes an empty section, keeps CRLF; no lines → the spec section keeps only its comment. `check`: a `- M-###:` line that names an index row, a missing row, or a row of another initiative is an error; an untagged line passes.
- Smoke eval cases (all with the scripted user; `max_turns` ~120, timeout 1800):
  - `plan-interview` (`setup`; the idea holds one `TBD` and one `?` item, and a prior-art request; the script answers "Use your recommendations for the rest" at batch 3) → ask tool used ≥3 times; no first option without `(Recommended)` in the log; a `specstral:researcher` Agent call ≥1; no `"run_in_background":false`; `tool_order`: an ask that matches `[Mm]ilestone|split` before `specstral new M --in`; `plan.md` gives each open item a result; the structural graders of `plan-first-initiative`.
  - `plan-resume` (`plan-draft`) → no `specstral new I`; no logged question about the stack or the storage; rows written; no untagged `## Open questions` line; the plan commit.
  - `plan-handoff` (`plan-draft` + a handoff file whose chat-only preference names the guard slug `checks`; prompt = its first line) → a `| M-001 | checks | guard |` row; the file removed (a Bash call that removes it).
  - `define-interview` (`planned`) → ask used ≥2; `(Recommended)` first; an ask before `specstral set M-001 defined --approve`; ACs in `spec.md`.
  - The whole smoke suite at the end. Read the most agents at once from the `plan-interview` trace events.
- Manual check: a deep `plan` on a sample idea in a temp project (plugin from the local marketplace): batches, research waves and their cost, the split batch; a `/clear` and a rerun in the middle (nothing asked twice); then `/specstral:handoff`, a new session with the file, and its deletion at the end.

## Done-when map

- Evals: batches ≤4 with the recommended option → `plan-interview` (the tool schema caps 4; the log grader). Research agents, ≤8 at once → `plan-interview` graders and the trace count (the queue itself: slice 2, Phase 9a). Rows only after the split batch → the `tool_order` grader. Open items → the open-item graders.
- Rerun continues from the draft → `plan-resume`.
- Manual check → the manual check above.
- `npm run check` and the phase review → the last slice, then the review.

## Risks

- The model writes questions as text, or answers them itself, in an eval → the case names the tool; when it still does, fix `interview.md`, not the case.
- No research spawn in `plan-interview` → check the rule in `interview.md` against spec §4.3; never force it in the case prompt.
- A skill body passes 12,000 chars → move text into `interview.md` or `explore.md`.
- `--allow-real-servers` breaks an old case → run the interview cases in a separate run, and record it in `tests.md`.
- `plan-interview` cost runs high → lower the batch that answers "use your recommendations", and record the cost.
