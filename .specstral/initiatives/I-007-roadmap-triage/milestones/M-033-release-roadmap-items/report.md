---
id: M-033
---

## Checklist

- [x] T-01: Update the contracts: `architecture/release-and-quick.md` `## release` and `architecture/combined-release.md` `## Gate 2`, by D-01 to D-04 and I-007 D-08 (the session: implementers edit no `.specstral/` file)
- [x] T-02: Update the prompts and docs: the release skill's gate-2 list, `release-order.md` step 2, `release-combined.md`, and the `release` row of `docs/commands.md`; `npm run check` green (AC-01 to AC-06): af8f4e2, f0b6406, c975671 (the release skill body 11,953 → 11,950 chars)
- [ ] review
- [ ] verify

## AC tests

- 621922b: node scripts/eval-suite.ts --out evals/results/m033-red --cap 5 --runs 1 --tag smoke --lanes 4 release-roadmap-closed release-due-rows release-quick release-combined → $1.78: `release-roadmap-closed` 0.71 (B-003 still in the old-row item, AC-01; no item names the `## Next` change of B-001 or B-002, and the `Quick: Blank list file` row and the `(B-002)` of Tags stay after the removes, AC-06; B-002 named three times, again in a choice and in the empty due line, so `gate2-b002-once` and `gate2-b002-no-due-choice` fail, AC-02), `release-due-rows` 0.77 (B-010 in the old-row item, AC-01; the B-001 promote names no `## Next` row, AC-03; the promote moves the row text to `## Next` with no `(B-001)` and removes the backlog row, AC-05), `release-quick` 0.96 (promote offered for B-001, which a `Quick:` row names, AC-04), `release-combined` 0.92 (B-005 in the old-row item, AC-01; the B-004 promote has no `(B-004)`, AC-05; the `Quick: Faster list` row stays after the reject of B-001, AC-06). The AC-test commit also updates `test/release-gate-list-graders.test.ts`, whose listing test faked the old promote.

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-05 | The eval runs of M-033 stay under a $50 cap: the red run, the 4 AC cases at 2 runs, the checker's red runs, each reached and core case once, the manual check, and about one rerun round | The user's pick (2026-12-11), from the M-028 cost of the same files ($34) | $30 (reached cases other than release and core wait for the full suite); $70 (a second rerun round) |
