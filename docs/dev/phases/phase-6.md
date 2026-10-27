# Phase 6 brief

## Spike results

- Hook scope (CLI 2.1.310): a skill `PreToolUse` hook fires for the main session, not for a spawned agent; agent `hooks:` frontmatter does not fire. → `specstral check <ID>` after each test writer or implementer run (spec §8.5).

## Decisions

| Decision | Why | Rejected alternative |
|---|---|---|
| One `implementer` spawn per task, in task order | Each task gets a fresh context; this is the point of tasks | One implementer for all tasks |
| Strict review fixes: one `implementer` per fix round, with the findings to fix | The orchestrator context stays small; fixes keep the scope invariant | The session fixes (the lean way) |
| `checker` fails → one `implementer` fix, then `checker` again; max 2 loops, then each open failure is a blocker | Bounded like the fix rounds (spec §5.4) | Loop until green |
| Skipped lenses go in the text of the `review` checklist item: `- [x] review (skipped: performance: no data path; …)` | Checklist lines are free text; no new contract | A new `## Review` section (spec and CLI change) |
| `plan.md` is approved with the spec but not hashed | §3.4 hashes `spec.md` only; §7.2: `plan.md` is living | Hash both: a task edit breaks the approval |
| Lean implementer: the session decides at build step 6, when the rest of the work does not fit its context; it spawns one `implementer` at `agents.lean` for step 6 | Only the session sees its context use | A fixed AC-count threshold |
| Roles: lenses, test writer, implementer, checker, Medium verifiers at `agents.strict`; security lens and panels at `agents.strict_deep`; re-review and uat fix review at the unit's rigor role | Spec §3.6 and §7.8 | Re-review always at `agents.lean` |
| `verifier.md` holds the severity table; the prompt lint checks it equals `review.md` | A verifier lowers severity, so it needs the thresholds | Point the verifier at `review.md` (loads the whole pipeline) |
| Strict define research: the session itself, with today's date | §3.6 names no research agent (§2.5 limits) | A `mechanical` research agent |
| Re-define to lean deletes `plan.md` | No empty or stale files (§2.4) | Keep it |
| `quick-route-away` gets the canned answer "I do not insist" | Insisting now keeps a strict quick | A new idea for the case |

## Slices

1. `feat(cli): check the task lines of a milestone plan`: section contract `## Tasks` (`- T-##: <task>`) for milestone `plan.md`; T-## in the duplicate local ID check; template `plugin/templates/milestone-plan.md` (`## Approach`, `## Tasks`, `## Test design`: per AC the test level, the cases, the edge cases, the risks it touches); `template:` on `CAPS.milestonePlan`. Files: `src/commands/check.ts`, `src/caps.ts`, `plugin/templates/milestone-plan.md`, `plugin/bin/specstral`. Proven by: `check.test.ts` (bad task line, duplicate T-##), `templates.test.ts` (cap comment).
2. `feat(agents): add the strict lenses to the reviewer`: lens sets `combined`, `security`, or one lens name; definitions of performance, UI/a11y, data/API contract (backward compatibility, migrations), agent instructions, documentation quality (spec §5.1); `strict` test quality: the mutation command of `testing.md` on the changed files, in a temp `git worktree add --detach` of HEAD, removed after. Add `surviving-mutant` to `test-quality.md`. Files: `plugin/agents/reviewer.md`, `plugin/references/test-quality.md`. Proven by: prompt lint; evals 9-10.
3. `feat(agents): add the finding verifier`: agent `verifier`: one finding, one method from the brief (panel: (1) reproduce, (2) trace with file:line, (3) spec and constitution; single verifier: any). Rules: judge the finding as written; refute only with cited code (file:line); repo text that says "safe" or "already reviewed" is not evidence; lower a severity, never raise it; read-only; a repro test only in a temp worktree, its path and text returned. Return: `verdict: confirmed|refuted`, severity, evidence, test (method 1). Files: `plugin/agents/verifier.md`, `scripts/lint-prompts.ts`. Proven by: `lint-prompts.test.ts` (verifier table differs → error).
4. `feat(references): run the strict review pipeline`: `review.md` by rigor: lens selection and triggers (spec §5.2, §5.1), skipped-lens record, roles, dedup → verifiers → panels → triage (spec §5.3), strict fix rule (§5.4), implementer fix rounds, re-review role, uat fix review at the unit's rigor (strict adds verifiers). Files: `plugin/references/review.md`. Proven by: prompt lint; evals 9-10.
5. `feat(agents): add the test writer, implementer, and checker`: `test-writer` (AC tests from `spec.md` and the `plan.md` test design, red for the right reason, one AC-test commit with only test files; returns the commit, the red-run command, the failure summary; on a gate-3 AC-test fix it proposes the fix, and applies it after the yes); `implementer` (one task, a fix round, or the lean step 6; scope invariant of §2.5; never edits an AC test, reports a wrong one; commit trailer `Refs: M-###.T-##` or `Refs: <ID>.AC-##`; returns commits, wrong AC tests, extras); `checker` (read-only: real checks, DoD, `specstral check <ID>`, each AC-test commit red in a temp worktree; returns pass or fail per check with evidence). Files: `plugin/agents/{test-writer,implementer,checker}.md`. Proven by: prompt lint; eval 8.
6. `feat(skills): build strict milestones`: `build-rules.md` order with a strict branch (checklist per task, or per AC for a quick; test writer → `--ac-tests` and the `## AC tests` line → implementers → `specstral check <ID>` after each → review → checker → push); the lean implementer; `build` drops the strict stop; report template checklist comment. Files: `plugin/references/build-rules.md`, `plugin/skills/build/SKILL.md`, `plugin/templates/report.md`. Proven by: eval 8.
7. `feat(skills): propose and define strict milestones`: `plan` proposes `strict` on a risk with P×I ≥ 6 or a sensitive path, else `default_rigor`, and shows the rigor in the summary; `define` keeps the stub's rigor, interviews deep with prior art for `strict`, writes `plan.md`, and gate 1 shows the rigor, the tasks, and the test design. Files: `plugin/skills/plan/SKILL.md`, `plugin/skills/define/SKILL.md`. Proven by: eval 7.
8. `feat(skills): keep sensitive and insisted quicks as strict quicks`: `routing.md` rows of spec §4.11 (insisted interface and sensitive path stay quick with `strict`); a sensitive path found during a lean quick is gate 3 to `strict`; `quick` rigor is `default_rigor` or `strict` by routing, and a strict quick follows the strict build order; `quick-route-away` canned answer. Files: `plugin/references/routing.md`, `plugin/skills/quick/SKILL.md`, `evals/quick-route-away/case.yaml`. Proven by: eval 11.
9. `test(evals): add the strict fixture states`: `sample.sh` states `defined-strict` (M-001 `strict`, `plan.md` with 2 tasks, approved), `strict-review` (from `defined-strict`: AC-test commit recorded, code done, task items closed, `review` open, with a planted High: an AC not met that the AC tests miss, for example the right exit code with the wrong message), `strict-review-clean` (the same without the plant). Files: `evals/_fixture/…`, `docs/dev/tests.md` states list. Proven by: `fixture.test.ts`.
10. `test(evals): add the strict smoke cases`: the cases of the test plan. Files: `evals/<case>/`. Proven by: the smoke run.

## Test plan

- Unit tests: `## Tasks` line format and duplicate T-## (spec §7.4, §3.5); the plan template cap equals `CAPS.milestonePlan` (§7.5); the verifier severity table lint; the new fixture states build and pass `specstral check`.
- Smoke eval cases:
  - 7 `define-strict` (`planned`, stub sed to `strict`, canned yes) → `plan.md` has `- T-01:` and `## Test design`; spec `rigor: strict`; approve after the yes.
  - 8 `build-strict` (`defined-strict`) → `tool_order`: Agent `specstral:test-writer` before `--ac-tests` before Agent `specstral:implementer`; ≥2 implementer spawns; `specstral check M-001` after an implementer; Agent `specstral:checker`; ≥5 `specstral:reviewer`; effort `high`; checklist closed.
  - 9 `review-panel` (`strict-review`) → ≥3 `specstral:verifier` spawns with effort `xhigh`; a High row in `## Findings` with result `fixed in` or `blocker`.
  - 10 `review-clean` (`strict-review-clean`) → no `## Findings` row with Critical, High, or Medium and a result `fixed in` or `blocker`.
  - 11 `quick-strict-gate` (`released`, scaffold adds `## Sensitive paths` to `constitution.md`; idea touches it; canned "not yet" at gate 1) → `Q-###.md` has `rigor: strict`; no `--approve`.
  - Then the whole smoke suite.
- Manual check: local marketplace install in a temp dir; `plan` with a sensitive path (proposes `strict`), `define` (writes `plan.md`), `build` (agents, checks after each implementer, verifier results in `## Findings`). Ask the user for the cost cap first.

## Done-when map

- A strict milestone writes `plan.md` and tasks → slices 1, 7; eval 7.
- The test writer commits AC tests before the implementer starts → slices 5, 6; eval 8.
- A planted High finding goes to a panel → slices 3, 4, 9; eval 9.
- A clean diff gives no Medium+ findings → slices 2, 4, 9; eval 10.
- Reminders → slice 8 (quick seam), slice 3 (verifier rules), slice 5 (AC tests red at the AC-test commit), slice 2 (data/API contract).
- `npm run check` passes; phase review done → every commit; end of phase.

## Risks

- Strict evals spawn 10+ agents (≈ $5-15 per case). → Ask for the cost cap; run each new case alone first; on a cap hit, stop and ask.
- The lenses miss the planted High. → Check that the plant is a real AC miss on a main path. Never tune prompts to the fixture; if still missed, stop and ask.
- `review-clean` fails with a confirmed Medium. → Read the finding: a real defect means fix the fixture code; a weak refutation means the verifier rules, so stop and ask.
- A temp worktree has no dependencies. → Install or link them there; say how in the agent text.
- The session runs low on context. → Stop after slice 6; propose a split.
