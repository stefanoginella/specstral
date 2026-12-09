---
id: M-029
---

## Checklist

- [ ] AC-01: check warns on a Next row that names a backlog row that is gone
- [ ] AC-02: status prints a Roadmap: line for the first Next row when no unit is open
- [ ] AC-03: quick takes the first Quick: row, or the one its input matches, and removes it with its backlog rows
- [ ] AC-04: a quick that takes part of a Quick: row's backlog rows keeps the row with the IDs left
- [ ] AC-05: the roadmap template shows both Next row forms and the due rule pointer
- [ ] review
- [ ] verify

## AC tests

- d843a4f: node --test test/quick-rows.test.ts → 13 failing of 23: AC-01 `check` prints no `next-row` warning (7 cases: a missing ID in a `Quick:` or an initiative row, two missing IDs, a range end); AC-02 `status` prints no `Roadmap:` line (4 cases); AC-05 the template has no `Quick:` example and no due-rule pointer (2). The 10 no-warning and no-line tests pass by design. Eval cases `status-roadmap-row`, `quick-row-next`, `quick-row-partial`, `quick-row-none`: `check-evals.ts` passes; each scaffold ran once, and no AC grader matches the state it leaves (free red evidence, no paid run)

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-05 | The stale-pointer warning of AC-01 has the rule name `next-row`, and runs in `check` without an ID, like the other `roadmap.md` rules | A rule name says what to fix (a Next row), and `check <ID>` checks only the unit's files | `reference`, which today is only an error rule; a check in `check <ID>` too |
| D-06 | The eval runs of M-029 stay under a $60 cap | The user's pick (2026-12-09): the new cases at 3 runs, the core cases and the reached `quick` and `status` smoke cases once, and room for one or two reruns | $40 (few reruns); $90 (also the template-reached heavy cases); free checks only |
