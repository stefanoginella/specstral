---
id: M-011
---

## Checklist

- [x] AC-01: `status` lists the milestones in row order, and `Next:` names the first not-done one in that order
- [x] AC-02: `status` lists a milestone folder with no row after the rows, in ID order
- [x] AC-03: `check` gives no `reference` finding for an ID that was a row or a milestone folder in the history
- [x] AC-04: `check` still reports an ID that was never a row or a unit file or folder (text only)
- [ ] AC-05: `plan` writes a new row above a `planned` full row with the printed ID, and no row changes its ID
- [ ] AC-06: `plan` puts a row asked above a milestone with a folder below the last index row, and says so
- [ ] AC-07: `plan` deletes a dropped `planned` row with an initiative `D-##` that names its ID, and a later `new M --in` prints a higher ID
- [ ] review
- [ ] verify

## AC tests

- 9d75846: `npm test`; `node scripts/eval-suite.ts --out evals/results/m011 --cap 35 --runs 1 --lanes 3 <the 3 plan-replan cases>`, from a worktree at 9d75846 → `npm test`: 3 failing: status lists by ID (AC-01, AC-02), check reports the history IDs M-005 and M-006 (AC-03); evals red ($1.37): plan-replan-insert renumbers tags to M-004 to put search before it (AC-05), plan-replan-drop deletes the tags row with no `D-##` (AC-07). green: AC-04 and the AC-07 `new M --in` test (today's check and ID scan already give them; they guard what the change keeps), plan-replan-placement (today's plan appends the row and says so)

- 25e427a: `node --test --test-name-pattern=AC-03 test/check.test.ts`, from a worktree at 25e427a → 1 failing: check reports the history IDs M-005 and M-006 (AC-03; the D-04 fix of the other-ref part, gate 3)
