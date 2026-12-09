---
id: M-029
---

## Checklist

- [x] AC-01: check warns on a Next row that names a backlog row that is gone: 1420018, the shared Next-row reader in `src/backlog.ts` (`test/quick-rows.test.ts` passes)
- [x] AC-02: status prints a Roadmap: line for the first Next row when no unit is open: 53caf69, the status skill 22c7535, docs d1fdfbc (`test/quick-rows.test.ts` passes; eval `status-roadmap-row` at verify)
- [x] AC-03: quick takes the first Quick: row, or the one its input matches, and removes it with its backlog rows: 22c7535 (`quick` skill, `roadmap-match.md`, `routing.md`, `writers.md`), docs d1fdfbc (evals `quick-row-next`, `quick-row-partial`, `quick-row-none` at verify)
- [x] AC-04: a quick that takes part of a Quick: row's backlog rows keeps the row with the IDs left: 22c7535 (evals `quick-row-next`, `quick-row-partial` at verify)
- [x] AC-05: the roadmap template shows both Next row forms and the due rule pointer: a1237d5 (`test/quick-rows.test.ts` passes)
- [ ] review
- [ ] verify

## AC tests

- d843a4f: node --test test/quick-rows.test.ts → 13 failing of 23: AC-01 `check` prints no `next-row` warning (7 cases: a missing ID in a `Quick:` or an initiative row, two missing IDs, a range end); AC-02 `status` prints no `Roadmap:` line (4 cases); AC-05 the template has no `Quick:` example and no due-rule pointer (2). The 10 no-warning and no-line tests pass by design. Eval cases `status-roadmap-row`, `quick-row-next`, `quick-row-partial`, `quick-row-none`: `check-evals.ts` passes; each scaffold ran once, and no AC grader matches the state it leaves (free red evidence, no paid run)

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | Medium | high | no | correctness | src/commands/check.ts:906 | edge-path: a `Quick:` range whose two ends are gone gets the remove-the-row action although a backlog row inside the range is held | fixed in 4988d7c (red: 1 failing: the remove-the-row action for `- Quick: Fix (B-004 to B-006)` with B-005 held) |
| F-02 | Medium | medium | no | agent instructions | plugin/references/roadmap-match.md:13 | prompt-ambiguity: no branch for "the first `Quick:` row", and no rule for a taken row that only the initiative branch holds | fixed in e3441e9 (D-08) |
| F-03 | Medium | medium | no | agent instructions | plugin/references/roadmap-match.md:13 | prompt-ambiguity: no tie rule for an input that matches several `Quick:` rows, or a `Quick:` row and an initiative row (the `quick-row-partial` scaffold has both) | fixed in e3441e9 (D-08) |
| F-04 | Medium | medium | no | agent instructions | plugin/references/routing.md:22 | prompt-contradiction: a taken `Quick:` row that fails another hard rule gets a route-away backlog row that copies its rows, and the row is left with no rule | fixed in 13b6967 (D-07) |
| F-05 | Medium | medium | no | agent instructions | plugin/references/roadmap-match.md:13 | prompt-ambiguity: a taken `Quick:` row that names a gone `B-###`: gate 1 cannot name its text, and the row never leaves | fixed in e3441e9 (D-08) |
| F-06 | Medium | medium | no | agent instructions | plugin/references/routing.md:20 | prompt-contradiction: the one-concern rule routes away a `Quick:` row that bundles two fixes, which AC-03 and `quick-row-next` expect one quick to take | fixed in 13b6967 (D-07) |
| F-07 | Low | medium | no | agent instructions | plugin/skills/quick/SKILL.md:53 | prompt-ambiguity: gate 1 does not name the other `Quick:` rows that the close edits or removes | fixed in e3441e9 |
| F-08 | Low | low | no | agent instructions | plugin/skills/quick/SKILL.md:44 | missing-stop: no no-ask form for "ask for the idea" | fixed in e3441e9 |
| F-09 | Low | low | no | agent instructions | plugin/skills/quick/SKILL.md:44 | prompt-ambiguity: "Else: the prompt." comes before the no-input rule, so an empty prompt reads as the idea | fixed in e3441e9 |
| F-10 | Low | high | no | correctness | src/backlog.ts:90 | edge-path: an ID written twice in a row gives two identical warnings | fixed in 4988d7c (red: 1 failing: 2 warnings for `(B-007, B-007)`) |
| F-11 | Low | medium | no | test quality | test/quick-rows.test.ts:104 | weak-assertion: the range tests check only "remove" in `Next:` | rejected: quote not found: test/quick-rows.test.ts:104 |
| F-12 | Low | medium | no | documentation quality | docs/commands.md:23 | doc-unclear: the quick row says a Next row goes to `plan`, and that a matching `Quick:` row is taken | fixed in f8ebde2 |
| F-13 | Low | medium | no | documentation quality | docs/commands.md:25 | doc-unclear: the `Roadmap:` line condition reads broader than the "Otherwise" row (a unit that waits for release) | fixed in f8ebde2 |
| F-14 | Low | medium | no | test quality | evals/quick-row-none/case.yaml:32 | weak-assertion: `no-quick-branch` sees only a switch to a `q-` branch; `no-quick-unit` and `roadmap-unchanged` cover the likely misses | listed: an AC test, a change is a gate-3 AC-test fix |

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-05 | The stale-pointer warning of AC-01 has the rule name `next-row`, and runs in `check` without an ID, like the other `roadmap.md` rules | A rule name says what to fix (a Next row), and `check <ID>` checks only the unit's files | `reference`, which today is only an error rule; a check in `check <ID>` too |
| D-06 | The eval runs of M-029 stay under a $60 cap | The user's pick (2026-12-09): the new cases at 3 runs, the core cases and the reached `quick` and `status` smoke cases once, and room for one or two reruns | $40 (few reruns); $90 (also the template-reached heavy cases); free checks only |
| D-07 | The backlog rows of a taken `Quick:` row are one concern for the routing rules (the user bundled them; one changelog entry). When another hard rule fails for it, the route proposal names the row and `/specstral:plan`, writes no backlog row, and the row stays | A `Quick:` row bundles rows by design (I-007 D-02), and its backlog rows already hold the work | The one-concern rule routes a bundle away (AC-03's two-row quick could never run); a new backlog row for the idea (a second copy of the rows) |
| D-08 | `quick` reads the `Quick:` rows on the default branch, where it starts; an input that matches several `Quick:` rows takes the first in `## Next` order, and one that matches a `Quick:` row and an initiative row takes the `Quick:` row; gate 1 names each other matched row and each other `Quick:` row that the close changes. A taken row's `B-###` that `## Backlog` does not hold is named as gone at gate 1 and leaves the row at the close | The close commit reaches only the default branch's `roadmap.md`, the user queued the work as a quick, and a gone ID would make the row loop | The first `Quick:` row of either branch; a question to pick the row before gate 1; a gone ID kept until `check` |
