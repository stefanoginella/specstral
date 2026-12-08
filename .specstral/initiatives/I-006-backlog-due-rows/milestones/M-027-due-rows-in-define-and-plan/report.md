---
id: M-027
---

## Checklist

- [x] AC-01: the first define batch names each row due at its milestone, take recommended: fda8de2, 7eae654 (eval `define-due-rows`, `define-due-rows-redefine` at verify)
- [x] AC-02: after the define commit, a taken row is in the spec scope and gone from the roadmap, a rejected row is gone, the others unchanged: fda8de2, 7eae654 (eval `define-due-rows` at verify)
- [x] AC-03: the first plan batch names each row due by a past date or at a done milestone, once, take for a row that fits the idea: fda8de2, f3b8934 (eval `plan-due-rows` at verify)
- [x] AC-04: after the plan commit, a taken due row is in plan.md and gone from the roadmap, a rejected row is gone, the others unchanged: fda8de2, f3b8934 (eval `plan-due-rows` at verify)
- [x] AC-05: a re-plan that drops a planned full row names each row due at it: take into another row, keep with no due field, or reject: fda8de2, f3b8934; contracts 38aeaf6, docs aa371af (eval `plan-replan-due-rows` at verify)
- [x] review (lean at 5f86978: `combined`, `agent instructions`, `documentation quality`; no sensitive path, so no `security` reviewer; each reviewer read every file of its lens; 14 findings, no High or Critical, so no verifier; 12 fixed in fix round 1, F-07 rejected, F-14 listed; the re-review at 0eb0e1d closed each fix with no new Medium+ finding, F-05 and F-06 closed in text, proven by their eval cases at verify)
- [ ] verify

## AC tests

- 2a61b33: node scripts/eval-suite.ts --out evals/results/m027-red --cap 10 --runs 1 --tag smoke define-due-rows define-due-rows-redefine plan-due-rows plan-replan-due-rows → $1.88: `define-due-rows` 0.53 (the first batch names no due row and offers no take, keep, or reject; the session took B-001 unasked, dropped the due field of B-002, and moved B-003 to the fixture's second milestone), `define-due-rows-redefine` 0.50 (no due row named, also the one only on `main`), `plan-due-rows` 0.73 (the first batch names neither B-002, due by a past date, nor B-003, due at the done fixture milestone, and gives no take or keep recommendation); `plan-replan-due-rows` 1.00, green: the session read `roadmap.md` for the match and knew that `check` refuses a due field of a dropped milestone, so it asked about B-001 to B-003 unprompted; one run, no rule yet makes it a contract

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
