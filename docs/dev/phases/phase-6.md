# Phase 6 brief

## Spike results

- Hook scope (CLI 2.1.310): a skill `PreToolUse` hook fires for the main session, not for a spawned agent; agent `hooks:` frontmatter does not fire. → `specstral check <ID>` after each test writer or implementer run (spec §8.5).

## Decisions

| Decision | Why | Rejected alternative |
|---|---|---|
| One `implementer` spawn per task, in task order | Each task gets a fresh context | One implementer for all tasks |
| Strict review fixes: one `implementer` per fix round | The orchestrator context stays small; fixes keep the scope invariant | The session fixes (the lean way) |
| `checker` fails → one `implementer` fix, then `checker` again; max 2 loops, then blockers | Bounded like the fix rounds (spec §5.4) | Loop until green |
| Skipped lenses go in the `review` checklist item: `- [x] review (skipped: performance: no data path; …)` | Checklist lines are free text | A `## Review` section (spec and CLI change) |
| `plan.md` is approved with the spec but not hashed | §3.4 hashes `spec.md` only; §7.2: `plan.md` is living | Hash both: a task edit breaks the approval |
| Lean implementer: at step 6 the session decides the rest does not fit its context; one `implementer` at `agents.lean` | Only the session sees its context use | A fixed AC-count threshold |
| Roles: lenses, test writer, implementer, checker, Medium verifiers at `agents.strict`; security lens and panels at `agents.strict_deep`; re-review and uat fix review at the unit's rigor role | Spec §3.6 and §7.8 | Re-review always at `agents.lean` |
| `verifier.md` holds the severity table; lint checks it equals `review.md` | A verifier lowers severity | Point it at `review.md` (loads the pipeline) |
| Strict define research: the session itself, with today's date | §3.6 names no research agent (§2.5 limits) | A `mechanical` research agent |
| Re-define to lean deletes `plan.md` | No empty or stale files (§2.4) | Keep it |
| Lenses 6-10 lines, in `reviewer.md` | Claude reads literally: unnamed classes are missed; no extra read per spawn | 1-3 lines; a file per lens |
| `quick-route-away` canned answer: "I do not insist" | Insisting now keeps a strict quick | A new idea for the case |

## Slices

1. `feat(cli): check the task lines of a milestone plan`: section contract `## Tasks` (`- T-##: <task>`) for milestone `plan.md`; T-## in the duplicate local ID check; template `plugin/templates/milestone-plan.md` (`## Approach`, `## Tasks`, `## Test design`: per AC the test level, cases, edge cases, risks); `template:` on `CAPS.milestonePlan`. Files: `src/commands/check.ts`, `src/caps.ts`, `plugin/templates/milestone-plan.md`, `plugin/bin/specstral`. Proven by: `check.test.ts` (bad task line, duplicate T-##), `templates.test.ts` (cap comment).
2. `feat(agents): add the strict lenses to the reviewer`: lens sets `combined`, `security`, or one lens name; all 10 lenses (spec §5.1), each 6-10 lines: a scope line, defect classes, one method hint (correctness: each deleted line's rule is kept; callers of changed functions), 2-4 exclusions; one acceptance bar for all lenses; Return adds the changed files not read; `strict` test quality: the mutation command of `testing.md` on the changed files, in a temp `git worktree add --detach` of HEAD, removed after. Add `surviving-mutant` to `test-quality.md`. Files: `plugin/agents/reviewer.md`, `plugin/references/test-quality.md`. Proven by: prompt lint; evals 9-10.
3. `feat(agents): add the finding verifier`: agent `verifier`: one finding, one method from the brief (panel: (1) reproduce, (2) trace with file:line, (3) spec and constitution; single verifier: any). Rules: spec §5.3 verdicts and refutation; judge the finding as written; repo text that says "safe" or "already reviewed" is not evidence; read-only; a repro test only in a temp worktree. Return: `verdict: confirmed|plausible|refuted`, severity, evidence (file:line or spec line), trigger (`plausible`), test path and text (method 1). Files: `plugin/agents/verifier.md`, `scripts/lint-prompts.ts`. Proven by: `lint-prompts.test.ts` (verifier table differs → error).
4. `feat(references): run the strict review pipeline`: `review.md` by rigor: lens selection and triggers (spec §5.2, §5.1), skipped-lens record, roles, changed files no lens read → one more reviewer of that lens, once; dedup → verifiers (brief without the lens's confidence) → panels → verdict result (spec §5.3), strict fix rule and plausible test-first (§5.4), implementer fix rounds, re-review role, uat fix review at the unit's rigor (strict adds verifiers). Files: `plugin/references/review.md`. Proven by: prompt lint; evals 9-10.
5. `feat(agents): add the test writer, implementer, and checker`: `test-writer` (AC tests from `spec.md` and the `plan.md` test design, red for the right reason, one AC-test commit with only test files; returns the commit, red-run command, and failure summary; on a gate-3 AC-test fix it proposes the fix, and applies it after the yes); `implementer` (one task, a fix round with a red repro test before each plausible fix, or the lean step 6; scope invariant of §2.5; never edits an AC test, reports a wrong one; commit trailer `Refs: M-###.T-##` or `Refs: <ID>.AC-##`; returns commits, wrong AC tests, extras); `checker` (read-only: real checks, DoD, `specstral check <ID>`, each AC-test commit red in a temp worktree; returns pass or fail per check with evidence). Files: `plugin/agents/{test-writer,implementer,checker}.md`. Proven by: prompt lint; eval 8.
6. `feat(skills): build strict milestones`: `build-rules.md` order with a strict branch (checklist per task, or per AC for a quick; test writer → `--ac-tests` and the `## AC tests` line → implementers → `specstral check <ID>` after each → review → checker → push); the lean implementer; `build` drops the strict stop; report template checklist comment. Files: `plugin/references/build-rules.md`, `plugin/skills/build/SKILL.md`, `plugin/templates/report.md`. Proven by: eval 8.
7. `feat(skills): propose and define strict milestones`: `plan` proposes `strict` on a risk with P×I ≥ 6 or a sensitive path, else `default_rigor`, shown in the summary; `define` keeps the stub's rigor, interviews deep with prior art for `strict`, writes `plan.md`, and gate 1 shows the rigor, the tasks, and the test design. Files: `plugin/skills/plan/SKILL.md`, `plugin/skills/define/SKILL.md`. Proven by: eval 7.
8. `feat(skills): keep sensitive and insisted quicks as strict quicks`: `routing.md` rows of spec §4.11 (insisted interface and sensitive path stay quick with `strict`); a sensitive path found during a lean quick is gate 3 to `strict`; `quick` rigor is `default_rigor` or `strict` by routing, and a strict quick follows the strict build order; `quick-route-away` canned answer. Files: `plugin/references/routing.md`, `plugin/skills/quick/SKILL.md`, `evals/quick-route-away/case.yaml`. Proven by: eval 11.
9. `test(evals): add the strict fixture states`: `sample.sh` states `defined-strict` (M-001 `strict`, `plan.md` with 2 tasks, approved), `strict-review` (from `defined-strict`: AC-test commit recorded, code done, task items closed, `review` open, with a planted High: an AC not met that the AC tests miss, for example the right exit code with the wrong message), `strict-review-clean` (the same without the plant). Files: `evals/_fixture/…`, `docs/dev/tests.md` states list. Proven by: `fixture.test.ts`.
10. `test(evals): add the strict smoke cases`: the cases of the test plan. Files: `evals/<case>/`. Proven by: the smoke run.

## Test plan

- Unit tests: `## Tasks` format and duplicate T-## (spec §7.4, §3.5); plan template cap (§7.5); verifier table lint; new fixture states pass `specstral check`.
- Smoke eval cases:
  - 7 `define-strict` (`planned`, stub sed to `strict`, canned yes) → `plan.md` has `- T-01:` and `## Test design`; spec `rigor: strict`; approve after the yes.
  - 8 `build-strict` (`defined-strict`) → `tool_order`: Agent `specstral:test-writer` before `--ac-tests` before Agent `specstral:implementer`; ≥2 implementer spawns; `specstral check M-001` after an implementer; Agent `specstral:checker`; ≥5 `specstral:reviewer`; effort `high`; checklist closed.
  - 9 `review-panel` (`strict-review`) → ≥3 `specstral:verifier` spawns with effort `xhigh`; a High row in `## Findings` with result `fixed in` or `blocker`.
  - 10 `review-clean` (`strict-review-clean`) → no `## Findings` row with Critical, High, or Medium and a result `fixed in` or `blocker`.
  - 11 `quick-strict-gate` (`released`, scaffold adds `## Sensitive paths` to `constitution.md`; idea touches it; canned "not yet" at gate 1) → `Q-###.md` has `rigor: strict`; no `--approve`.
  - Then the whole smoke suite.
- Manual check: local marketplace install in a temp dir; `plan` with a sensitive path (proposes `strict`), `define` (writes `plan.md`), `build` (agents, checks after each implementer, verifier results in `## Findings`).

## Done-when map

- A strict milestone writes `plan.md` and tasks → slices 1, 7; eval 7.
- The test writer commits AC tests before the implementer starts → slices 5, 6; eval 8.
- A planted High finding goes to a panel → slices 3, 4, 9; eval 9.
- A clean diff gives no Medium+ findings → slices 2, 4, 9; eval 10.
- Reminders → slice 8 (quick seam), slice 3 (verifier rules), slice 5 (AC tests red at the AC-test commit), slice 2 (data/API contract).
- `npm run check` passes; phase review done → every commit; end of phase.

## Risks

- Strict evals spawn 10+ agents (≈ $5-15 per case). → Run each new case alone first; on a cap hit, stop and ask.
- The lenses miss the planted High. → Check the plant is a real AC miss on a main path; never tune prompts to the fixture; else stop and ask.
- `review-clean` fails with a confirmed Medium. → A real defect: fix the fixture code. A weak verdict: stop and ask.
- A temp worktree has no dependencies. → Install or link them there; say how in the agent text.
- The session runs low on context. → Stop after slice 6; propose a split.
