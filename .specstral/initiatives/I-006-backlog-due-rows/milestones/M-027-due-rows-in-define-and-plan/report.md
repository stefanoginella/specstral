---
id: M-027
---

## Checklist

- [x] AC-01: the first define batch names each row due at its milestone, take recommended: fda8de2, 7eae654 (eval `define-due-rows`, `define-due-rows-redefine` at verify)
- [x] AC-02: after the define commit, a taken row is in the spec scope and gone from the roadmap, a rejected row is gone, the others unchanged: fda8de2, 7eae654 (eval `define-due-rows` at verify)
- [x] AC-03: the first plan batch names each row due by a past date or at a done milestone, once, take for a row that fits the idea: fda8de2, f3b8934 (eval `plan-due-rows` at verify)
- [x] AC-04: after the plan commit, a taken due row is in plan.md and gone from the roadmap, a rejected row is gone, the others unchanged: fda8de2, f3b8934 (eval `plan-due-rows` at verify)
- [x] AC-05: a re-plan that drops a planned full row names each row due at it: take into another row, keep with no due field, or reject: fda8de2, f3b8934; contracts 38aeaf6, docs aa371af (eval `plan-replan-due-rows` at verify)
- [ ] review
- [ ] verify

## AC tests

- 2a61b33: node scripts/eval-suite.ts --out evals/results/m027-red --cap 10 --runs 1 --tag smoke define-due-rows define-due-rows-redefine plan-due-rows plan-replan-due-rows → $1.88: `define-due-rows` 0.53 (the first batch names no due row and offers no take, keep, or reject; the session took B-001 unasked, dropped the due field of B-002, and moved B-003 to the fixture's second milestone), `define-due-rows-redefine` 0.50 (no due row named, also the one only on `main`), `plan-due-rows` 0.73 (the first batch names neither B-002, due by a past date, nor B-003, due at the done fixture milestone, and gives no take or keep recommendation); `plan-replan-due-rows` 1.00, green: the session read `roadmap.md` for the match and knew that `check` refuses a due field of a dropped milestone, so it asked about B-001 to B-003 unprompted; one run, no rule yet makes it a contract

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-05 | The eval runs of M-027 stay under a $60 cap | The user's pick (2026-12-08): the new cases red once and green at 3 runs, the core and reached smoke cases once, and about 2 rerun rounds, as in M-026 | $40 (one rerun round); $25 (no rerun round) |
