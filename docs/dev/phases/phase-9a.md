# Phase 9a brief

## Spike results
- A (host, CLI 2.1.312, `claude -p`): 12 foreground Agent calls in one message all started at once → the host has no agent cap; the prompt sets the limit of 8.
- B: a rolling queue (at most 2 of 3-4 jobs) with `run_in_background: true` works: the next job starts when one ends. The session ends its turn between spawns; each completion notification restarts it → the spawn contract changes from foreground to background (user decision).
- C: the `Stop` hook input has `background_tasks: [{id, type: "subagent", status: "running", description, agent_type}]`, and `stop_hook_active` is false after a notification restart → the hook allows the stop, uncounted, while a subagent runs (spec §8.5).

## Decisions
| Decision | Why | Rejected alternative |
|---|---|---|
| After `define`, the row stays as an index row (spec §3.4, §7.4); the CLI rewrites it in `new M-###` | User choice: plan.md keeps the full list. The CLI does it in the same step, so no copy is left when `define` stops early | The `define` skill clears the cells |
| `new M --in I-###` takes no slug and prints only the ID | Like `new B`: the skill writes the row; `check` validates the slug | Keep the slug argument |
| `new M-###` creates the folder of a row | The ID is the key, and `new` stays the only creating verb | A `--id` flag; `set M-### planned` (`set` writes only states) |
| `new M-###` writes the row's goal and scope sketch into `## Goal` and `## Scope` (`{{goal}}`, `{{scope}}` below the template comments); title = slug with spaces | `define` starts from the row's facts, and no fact is lost | `define` copies them by hand |
| `status` marks a full row: `M-002 planned "tags" row` | `define` and the user see which milestone has no folder | No marker |
| `check <row ID>` checks the initiative `plan.md` that holds the row; `set <row ID>` refuses (rule `milestone-row`, next `/specstral:define M-###`) | The row lives in that file | Refuse with `unknown-unit` |
| A folder without a row is an error | One contract, and no users before v0.1.0 | A warning for old projects |
| Fixtures stay static files: plan.md holds rows and index rows | `sample.sh` builds from static files, so IDs are fixed | The scaffold calls `new M-###` |
| One spawn contract in a new `references/agents.md`: roles, background spawns, the queue of 8, wait for all before the next step, the adapter note. `build-rules.md` and `review.md` point to it | One source of truth; Phase 9b research agents reuse it | The queue rule in both files |
| Every spawn runs in the background, also a single agent | One rule, and the Stop hook covers each wait | Foreground for one agent, background for a queue |
| A `background_tasks` field with a bad shape is ignored (the checklist rule applies) | The field is optional; the 3-continuation cap still prevents a trap | Allow the stop |
| Caps are exact: "~30,000" = 30,000; ≈ lines = chars / 80 | The ratio of the old table | Other ratios per file |

## Slices
1. `feat(cli): raise the size caps`: the spec §7.5 values in `CAPS`, `SUMMARY_CAP` 2,000, `REPORT_SUMMARY_OVER` 6,000; the "Cap:" and "Up to 1,200 chars" comments of all capped templates; the bundle. Files: `src/caps.ts`, `plugin/templates/*.md`, `test/templates.test.ts`, `test/check.test.ts`, `plugin/bin/specstral`. Proven by: templates and check tests, prompt lint (no `plan` skill-body warning).
2. `feat(cli): read milestone rows in status, set, and check`: parse `## Milestones` of the initiative `plan.md` (cells by header, `splitRow` handles `\|`); the milestone list of an initiative = rows + folders by ID; `status` lines, next command rows 3 and 6, `status <row ID>`; `set` refusals and `I released`; `check`: the table contract, the row rules of spec §8.4, duplicate row IDs, row IDs in known IDs (worktrees and ref trees); `initiative-plan.md` gets `## Milestones` (comment with one row example, header) and drops "listed by status". Fixtures move to rows in the same commit (else the fixture tests fail): `planned`, `guard`, `design-planned`, `design`, `design-existing`, `defined*`, `built` (row removed), `released` (I-002 M-003 row); `sample.sh` steps that copy or remove stub folders. Files: `src/project.ts`, `src/commands/{status,set,check}.ts`, `src/ids.ts`, `plugin/templates/initiative-plan.md`, `evals/_fixture/**`, `test/{status,set,check,fixture}.test.ts`, `test/golden/status`, bundle. Proven by: unit tests on temp projects; each fixture state has a clean `check` and the expected next command.
3. `feat(cli): allocate milestone rows and create folders from them`: both `new` forms of spec §8.4, the row rewrite, refusals (no row, index row, folder exists, initiative not `active`, invalid row cell), the old `new M <slug>` form is a usage error that names the row flow. Files: `src/commands/new.ts`, `src/cli.ts` (usage text), `plugin/templates/milestone-spec.md`, `test/new.test.ts`, bundle. Proven by: new tests, also the parallel allocation test with `new M --in`.
4. `feat(hooks): allow the stop while a spawned agent runs`: spec §8.5. Files: `src/hooks/stop.ts`, `test/stop-hook.test.ts`, bundle. Proven by: a running subagent allows with no counter write; a running shell task, an ended subagent, and a bad field shape keep the current rule.
5. `feat(skills): plan, define, and uat use milestone rows`: `plan` writes rows, allocates IDs at its end in build order, edits only full rows; `define` runs `specstral new M-###` on a full row first; `uat` writes a new row; `routing.md` reads the rows on the initiative branch (`git show <branch>:<plan path>`); `writers.md` = spec §7.3; `close.md` example. Eval cases below. Files: `plugin/skills/{plan,define,uat}/SKILL.md`, `plugin/references/{routing,writers,close}.md`, `evals/*/case.yaml`. Proven by: smoke evals, prompt lint.
6. `feat(references): run agents in a background queue of 8`: `references/agents.md` (spec §2.5 Agents and the queue; Claude Code adapter: `run_in_background: true`, `subagent_type: specstral:<agent>`, `model`, `effort`; the session ends its turn only while an agent runs). Remove the spawn bullets from `build-rules.md` and `review.md` and point to it; reword their "do not end the turn to wait" whys. Files: `plugin/references/{agents,build-rules,review}.md`, skills that restate the spawn rule, `evals/review-panel/case.yaml`. Proven by: prompt lint, `build-strict` and `review-panel` smoke cases, and the trace read below.
7. `docs: record the phase 9a evals and manual check`: plan Notes and status, Reminders for later phases.

## Test plan
- Unit tests: row parsing with `\|` in a cell (§7.4); `status` lists rows and folders by ID, `row` marker, next `/specstral:define <first row>` (§8.4 row 3), no release while a full row is left (row 6); `set` on a row refuses, `set I-### released` refuses with a full row; `check`: bad header, bad type, rigor or slug, full row with a folder, index row without a folder, slug mismatch, folder without a row, duplicate row ID, a reference to a row ID is not broken; `new M --in` prints `M-###` and writes nothing, refuses a slug; `new M-###` (folder, frontmatter type and rigor, goal, scope, index row, refusals); caps at the new values (hard 1.5× fail for `constitution.md` at 15,000+); Stop hook cases of slice 4.
- Smoke eval cases (all cases run at the end):
  - `plan-first-initiative` → plan.md rows with the guard first; `specstral new M --in I-001` ≥ 2; no Write under `milestones/` (negative); no `specstral new M-` call.
  - `plan-design` → the `design` row comes before the first UI row.
  - `plan-explore-vague` → its `new M` negative grader matches the new form.
  - `define-approve`, `define-no-yes`, `define-design`, `define-strict`, `define-supersedes` → `specstral new M-00#` before `set … --approve` (tool_order), the index row in plan.md.
  - `uat-bigger-change` → `specstral new M --in I-001`, a full M-003 row in plan.md, no new folder.
  - `quick-route-away` and `quick-small-fix` → unchanged results with routing.md on rows.
  - `review-panel`, `build-strict` → Agent calls with `run_in_background: true` (if `input_match` sees Agent input; else read the trace); from the trace, never more than 8 agents running at once.
- Manual check (fresh sample project in a temp dir, plugin from the local marketplace): `/specstral:plan` on a small idea → rows, no folders, `status` shows `row`; `/specstral:define M-001` → folder, index row, clean `specstral check`; `/specstral:build M-001` (`lean`) → the reviewer runs in the background, the session ends its turn and resumes on the notification, and no `Stop hook feedback` appears while the reviewer runs.

## Done-when map
- `plan` writes milestone rows and no folder → slice 5, `plan-first-initiative`, `plan-design`, manual check.
- `define` creates the folder of a row → slices 3 and 5, the `define-*` cases, manual check.
- `status` and `check` read the rows → slice 2 unit and fixture tests.
- `src/caps.ts` and spec §7.5 hold the new caps → slice 1 (spec already updated).
- At most 8 agents at once (goal) → slices 4 and 6, the trace read, manual check.
- `npm run check` passes; the phase review is done → each commit, then the review.

## Risks
- The `plan` skill body passes 12,000 chars → move the milestone-split rules into a reference that `plan` reads.
- The model writes made-up row IDs before `new M --in` → the IDs only leave gaps; tighten the prompt, and keep the `new M --in` count grader.
- An interactive session does not restart on an agent notification (only `-p` was spiked) → stop and ask; the foreground waves are the fallback.
- `input_match` does not see Agent input → prove the background flag and the queue from the eval traces; record it in the Notes.
- A `|` in a goal cell breaks the table → the prompt asks for `\|`; `check` reports the bad row.
