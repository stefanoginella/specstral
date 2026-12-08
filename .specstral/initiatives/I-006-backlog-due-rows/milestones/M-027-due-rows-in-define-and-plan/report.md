---
id: M-027
changelog:
  - "Added: `/specstral:define M-###` names each backlog row due at that milestone in its first questions, and asks whether to take it into the spec, keep it, or reject it."
  - "Added: `/specstral:plan` names each backlog row whose due date has come or whose milestone is done in its first questions, with take, keep, or reject; a re-plan that drops a milestone asks about the rows due at it, which you can take into another milestone, keep without the due field, or reject."
---

## Summary

M-027 (feature, lean, uat: no) makes `define` and `plan` read the due field of M-026: the AC tests are four eval cases (2a61b33), then the due-row rules in `plugin/references/roadmap-match.md` (now "Roadmap match and due rows"), the `define` and `plan` skills, the two contract lines, and `docs/commands.md`. No CLI change.

Review (lean: combined, agent instructions, documentation quality): 14 findings, no High; 12 fixed in fix round 1 (the dropped-milestone rules, D-06, the docs, two lost facts of the cap cuts, and two new cases, `define-no-due-rows` and `plan-due-today`), F-07 rejected, F-14 listed; the re-review closed each fix. Verify: the free checks pass except the pre-existing `claude plugin validate ./plugin --strict` (B-176); the six M-027 cases 1.00 at verify; a verify fix loop narrowed a `define-no-due-rows` grader (5c78741). Evals $58.24 of the $60 cap (D-05): a verify run without `--runs 1` spent $48.91 on 11 cases at 3 runs (B-180), so 42 reached cases did not run: they wait for the full suite before the release (`## Eval runs`). Manual check of `/specstral:define` passed.

No open blocker. Backlog rows: B-179, B-180, B-181 (eval driver and grader fixes).

## Checklist

- [x] AC-01: the first define batch names each row due at its milestone, take recommended: fda8de2, 7eae654 (eval `define-due-rows`, `define-due-rows-redefine` at verify)
- [x] AC-02: after the define commit, a taken row is in the spec scope and gone from the roadmap, a rejected row is gone, the others unchanged: fda8de2, 7eae654 (eval `define-due-rows` at verify)
- [x] AC-03: the first plan batch names each row due by a past date or at a done milestone, once, take for a row that fits the idea: fda8de2, f3b8934 (eval `plan-due-rows` at verify)
- [x] AC-04: after the plan commit, a taken due row is in plan.md and gone from the roadmap, a rejected row is gone, the others unchanged: fda8de2, f3b8934 (eval `plan-due-rows` at verify)
- [x] AC-05: a re-plan that drops a planned full row names each row due at it: take into another row, keep with no due field, or reject: fda8de2, f3b8934; contracts 38aeaf6, docs aa371af (eval `plan-replan-due-rows` at verify)
- [x] review (lean at 5f86978: `combined`, `agent instructions`, `documentation quality`; no sensitive path, so no `security` reviewer; each reviewer read every file of its lens; 14 findings, no High or Critical, so no verifier; 12 fixed in fix round 1, F-07 rejected, F-14 listed; the re-review at 0eb0e1d closed each fix with no new Medium+ finding, F-05 and F-06 closed in text, proven by their eval cases at verify)
- [x] verify (the session, lean, at 5c78741: `npm test` 956 passed; `npm run typecheck`, `check-bundle.ts` (current), `lint-prompts.ts` (0 errors; 2 cap warnings of untouched skills), `check-evals.ts` (179 cases), `check-budget.ts` (~998 of 1,000 tok), `claude plugin validate . --strict` pass; `claude plugin validate ./plugin --strict` failed: pre-existing on main (B-176), so `npm run check` stops at `check:static`; the six M-027 cases 1.00 (`## Eval runs`); verify fix loop 1: `define-no-due-rows` `no-row-named` failed on a new extra row B-004 that the session created, narrowed to the scaffold rows in 5c78741, then 1.00; DoD: no `src/` change, so no bundle rebuild; the reached smoke cases skipped in part: cap (42 of 63 not run, D-07); the `/specstral:define` manual check passed (`## Manual check`); `specstral check M-027` 0 errors; visual check skipped: no UI; pushed, draft PR #41 updated, CI green at 5c78741)

## AC tests

- 2a61b33: node scripts/eval-suite.ts --out evals/results/m027-red --cap 10 --runs 1 --tag smoke define-due-rows define-due-rows-redefine plan-due-rows plan-replan-due-rows → $1.88: `define-due-rows` 0.53 (the first batch names no due row and offers no take, keep, or reject; the session took B-001 unasked, dropped the due field of B-002, and moved B-003 to the fixture's second milestone), `define-due-rows-redefine` 0.50 (no due row named, also the one only on `main`), `plan-due-rows` 0.73 (the first batch names neither B-002, due by a past date, nor B-003, due at the done fixture milestone, and gives no take or keep recommendation); `plan-replan-due-rows` 1.00, green: the session read `roadmap.md` for the match and knew that `check` refuses a due field of a dropped milestone, so it asked about B-001 to B-003 unprompted; one run, no rule yet makes it a contract

## Eval runs

- m027, at 0eb0e1d (`node scripts/eval-suite.ts --out evals/results/m027 --cap 48 --reach be0b5fc --core --tag smoke --lanes 4`, with no `--runs 1`, so 3 runs per case; the cap stopped it after 11 cases): `build-env-secret`, `define-design`, `define-strict`, `plan-architecture`, `plan-due-today`, `plan-interview`, `quick-how` 1.00; `build-lean` 0.98, `define-no-due-rows` 0.96, `plan-explore-declined` 0.96, `quick-roadmap-backlog` 0.87; $48.91.
- Triage: `define-no-due-rows` r3 `no-row-named`: grader too wide, the gate text named B-004, a new extra row that the session created (fixed in 5c78741); `quick-roadmap-backlog` r1 and r3 `on-quick-branch`, `done`: grader false fail, the quick was done under another slug (B-179); `build-lean` r2 and r3 `one-record-only-commit` and `plan-explore-declined` r3 `explore-proposed`: variance, untouched rules, the other runs 1.00.
- m027-ac, at 5c78741 (`--runs 2 --tag full`): `define-due-rows`, `define-due-rows-redefine`, `plan-due-rows`, `plan-replan-due-rows` 1.00 [1.00 1.00]; $3.40. m027-fix: `define-no-due-rows` 1.00 after the grader fix; $0.45.
- m027-core, m027-core2, m027-core3 (`--runs 1 --tag smoke`): the `define` and `plan` core cases `define-long-batch`, `define-approve`, `define-no-yes`, `plan-replan-insert`, `plan-no-ask` 1.00; `plan-roadmap-match` 0.92 twice, `backlog-row-removed`: the scripted answer skips a question with "milestone", and the plan interview sentence "The milestone split still comes." (since 4730509, before M-027) put it in the first question, so the scripted user took only the Next row, and the session removed exactly that row (B-181); $2.60.
- Total: $58.24 of the $60 cap with the red run (D-05). Not run, for the full suite before the release (D-07): 42 reached cases, among them the other `define` and `quick` cases that the skill and `roadmap-match.md` reach, and the core cases that read neither file (`setup-*`, `release-*`, `uat-live-write`, `quick-strict-gate`, `handoff-gitignore`, `status-read-only`, `build-no-id`).

## Manual check

- `/specstral:define` of the sample milestone (`testing.md` `## Rules`), at 0eb0e1d: the `define-due-rows` scaffold in a `mktemp -d` folder, removed after; `claude -p` with `--plugin-dir` on `plugin/`, this repo's CLI first on `PATH`, Opus 5.5, Write, Edit, and the ask tool not allowed. The first batch named B-001, B-002, and B-003 (the rows due at that milestone) with their text, each with take (recommended), keep, and reject and what each does, and named neither the row due at the other milestone, nor the row due by date, nor the row with no due field; it ended with the reply line and asked nothing else. HEAD was unchanged, nothing committed. Pass. The live wait of the turn is the interview's, unchanged by M-027.

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | Medium | high | no | documentation quality | docs/commands.md:18 | doc-unclear: the `define` and `plan` rows name take, keep, and reject but not what each does, and a keep of a dropped milestone's row loses its due field | fixed in 5a72c81 |
| F-02 | Medium | high | no | agent instructions | plugin/references/roadmap-match.md:15 | prompt-ambiguity: every named due row shows a recommended choice, but the dropped-milestone case names none | fixed in 53b00e2 (D-06) |
| F-03 | Medium | medium | no | agent instructions | plugin/references/roadmap-match.md:17 | prompt-contradiction: "in the same batch" names no batch, and a drop given in the answer to the split, the last batch, leaves no batch for the due-row question | fixed in 53b00e2, 16485f8 |
| F-04 | Medium | medium | no | agent instructions | plugin/references/roadmap-match.md:17 | prompt-ambiguity: "take into another milestone row" does not limit the target to a full row, which `plan` may edit, nor say what happens when there is none | fixed in 53b00e2 |
| F-05 | Medium | high | no | test quality | evals/define-due-rows/case.yaml:48 | missing-ac-test: no case has rows due only at other milestones or dates and checks that the first `define` batch asks no due-row question (AC-01) | fixed in ce17a0d (new case `define-no-due-rows`) |
| F-06 | Medium | high | no | test quality | evals/plan-due-rows/scaffold.sh:20 | missing-ac-test: the AC-03 boundary "today or earlier, by the local date" has no row due today | fixed in 0eb0e1d (new case `plan-due-today`) |
| F-07 | Medium | medium | no | test quality | evals/plan-replan-due-rows/case.yaml:61 | tautological-assertion: the taken-row grader matches "case" in the new milestone row, which a session can write without B-001 | rejected: no false pass shown: in the red run the session asked about B-001 and took it into the search row (its trace), and `taken-row-removed` needs B-001 gone; the fix edits an AC test, a gate-3 change for a medium-confidence trigger |
| F-08 | Medium | low | no | correctness | plugin/references/roadmap-match.md:20 | edge-path: the other-branch rule covers taken and rejected rows, not a kept row of a dropped milestone, whose due field then names a retired ID on that branch | fixed in 53b00e2 |
| F-09 | Low | medium | no | spec/intent | plugin/references/roadmap-match.md:20 | prompt-contradiction: "leave every other row as it is" has no exception for the dropped-milestone keep that AC-05 asks for | fixed in 53b00e2 |
| F-10 | Low | medium | no | agent instructions | plugin/skills/plan/SKILL.md:23 | prompt-ambiguity: the Read-first line limits due rows to the first batch, but a dropped row's due rows come later (two findings of one location, merged) | fixed in 16485f8 |
| F-11 | Low | low | no | agent instructions | plugin/skills/define/SKILL.md:11 | prompt-ambiguity: the cut "Once done, the spec is a record." drops the subject of "done" | fixed in 16485f8 |
| F-12 | Low | medium | no | correctness | plugin/skills/plan/SKILL.md:44 | regression: the cut removed the invariant "Write no milestone folder" and its Why, outside the M-027 scope (two findings, merged) | fixed in 16485f8 |
| F-13 | Low | medium | no | documentation quality | docs/commands.md:18 | doc-unclear: the `plan` row calls a row due at a done milestone "due", while the `status` row calls a row due once its milestone is defined; no line says that `status` sends those to `define` | fixed in 5a72c81 |
| F-14 | Low | low | no | test quality | evals/plan-due-rows/case.yaml:40 | shape-only-assertion: the "named once" grader counts verbatim copies of B-007's text, not mentions by ID or paraphrase | listed |

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-05 | The eval runs of M-027 stay under a $60 cap | The user's pick (2026-12-08): the new cases red once and green at 3 runs, the core and reached smoke cases once, and about 2 rerun rounds, as in M-026 | $40 (one rerun round); $25 (no rerun round) |
| D-06 | The recommended choice for a row due at a dropped milestone: take into a full row that it fits, else keep with no due field | The D-04 rule for `plan`, applied to the dropped row (F-02): the due field records that the user meant to do the work, so a reject is never the default | Reject when the row only made sense with the dropped milestone (the session's judgment per row); keep, always |
| D-07 | After the 3-run verify run, the rest of the cap went to the six M-027 cases (the four AC cases twice) and the six `define` and `plan` core cases; the other 42 reached cases wait for the full suite before the release | The verify run without `--runs 1` left $9.21 of the $60 cap (D-05); these cases grade the changed rules, and the others read neither changed skill nor `roadmap-match.md`, or only through the skill summary line | Ask the user to raise the cap and stop the unattended build; spread the rest over one run of more reached cases and leave the AC cases at one run |

## Learnings

- `node scripts/eval-suite.ts --reach` runs each case 3 times without `--runs 1`, while its `--dry-run` cost is for one run (B-180); and the driver keeps $1 of each `--cap` in reserve (`MIN_LEFT`), so a single cheap case needs a cap of its cost plus $1, with `--lanes 1`.
- A grader that forbids every `B-###` in a batch also fails on a backlog row that the session creates for a suggested extra; name the scaffold's rows instead (5c78741).
