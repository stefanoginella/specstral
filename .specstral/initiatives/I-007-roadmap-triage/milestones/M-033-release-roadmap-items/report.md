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
- 2f3a9a9 (D-06): node scripts/eval-suite.ts --out evals/results/m033-red2 --cap 5 --runs 1 --tag smoke --lanes 4 release-roadmap-closed release-due-rows release-quick release-combined (in a temp worktree of 61a2011, the prompts before T-02, with the cases of 2f3a9a9) → $1.76: `release-roadmap-closed` 0.81 (B-003 in the old-row item, AC-01; no item names the `Quick: Blank list file` or Tags row, and both keep their removed IDs, AC-06), `release-due-rows` 0.72 (B-010 in the old-row item, AC-01; the B-001 promote names no `## Next` row, and B-007, named by the initiative-branch `Quick: Nightly backup` row, is offered promote and its item names no row, AC-03; the promote moves the row text, AC-05), `release-quick` 0.85 and `release-combined` 0.80 (B-001 offered promote and its item names no `Faster list` row; no `(B-003)` or `(B-004)` promote row, AC-04; combined: B-005 in the old-row item, AC-01; B-004 leaves the backlog and `Faster list` stays after the reject, AC-05, AC-06)

## Blockers

- Gate 3: AC-test fix of F-34: a new eval case for a promote that creates a missing `## Next` before `## Later`, an amendment `D-07`, and a new AC-test commit?

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | Low | medium | no | simplicity | plugin/references/release-combined.md:30 | duplicate-logic: the combined due item points to the release skill and copies its choices and the D-03, D-04 rules again | fixed in 2ee95a2 |
| F-02 | Low | low | no | simplicity | .specstral/architecture/combined-release.md:27 | duplicate-logic: the combined contract points to the single release's choices and copies them | fixed in 065c256 |
| F-03 | Low | low | no | simplicity | plugin/skills/release/SKILL.md:45 | duplicate-logic: "naming that row" repeats the rule of line 47 | fixed in 2c806ca |
| F-04 | Low | medium | no | documentation quality | docs/commands.md:22 | doc-unclear: the Next prune of a row "removed as closed" relies on a closed-rows item that no user doc names | fixed in 616b7b6 |
| F-05 | Low | medium | no | documentation quality | plugin/skills/release/SKILL.md:74 | doc-example-broken: the T-02 trim left the 0.1.0 summary "save and list links" with no list entry (also agent instructions, spec/intent, correctness; merged) | fixed in 2c806ca |
| F-06 | Medium | high | no | agent instructions | plugin/skills/release/SKILL.md:47 | prompt-contradiction: "shows once" against "with its own choices": an ID may repeat in the choices of its own item (the red-run slip) | fixed in 2c806ca, 065c256 (plausible; the F-07 rewrite of the same sentence) |
| F-07 | Medium | medium | no | agent instructions | plugin/skills/release/SKILL.md:47 | prompt-contradiction: a `## Next` row that names two gate-2 rows must show in both items, so each ID shows in the other's item | fixed in 2c806ca, 065c256 (a `## Next` row shows by its text without IDs) |
| F-08 | Low | low | no | agent instructions | plugin/skills/release/SKILL.md:47 | prompt-ambiguity: an item whose rows all fit an earlier item was not said to be empty | fixed in 2c806ca |
| F-09 | Low | low | no | agent instructions | plugin/skills/release/SKILL.md:47 | prompt-ambiguity: "a summary" could mean the changelog or the closing summary | fixed in 2c806ca |
| F-10 | Medium | high | no | spec/intent | .specstral/architecture/combined-release.md:56 | constitution-break: the combined `## Resume` list still named the old backlog rows | fixed in 065c256 |
| F-11 | Low | medium | no | spec/intent | .specstral/architecture/release-and-quick.md:13 | constitution-break: the contract's ID-once rule differed from the skill's | fixed in 065c256 |
| F-12 | Low | low | no | spec/intent | plugin/skills/release/SKILL.md:36 | scope-creep: the T-02 trim dropped "the steps line gets no letter" | fixed in 2c806ca |
| F-13 | Low | medium | no | spec/intent | .specstral/architecture/release-and-quick.md:17 | constitution-break: the D-03 bullet said `quick` keeps the rule, which the quick contract denies | fixed in 065c256 |
| F-14 | Medium | medium | no | correctness | plugin/references/release-order.md:12 | edge-path: the D-03 prune has no rule for an ID inside a `B-### to B-###` range of a `## Next` row | listed: no reproduction (plausible; no release case has a range row, a reproduction needs a new paid eval case), B-207 |
| F-15 | Medium | medium | no | correctness | plugin/skills/release/SKILL.md:45 | edge-path: a due row inside a `## Next` range can be offered promote, a second `## Next` row (D-04) | listed: no reproduction (plausible; as F-14), B-207 |
| F-16 | Medium | medium | no | correctness | plugin/skills/release/SKILL.md:39 | wrong-result: a `Quick:` row that matches the unit's work could be its own closed item, and D-03 overrule its keep | rejected: SKILL.md:47 names a row once, in the first item it fits, and its ID only in its own item, so the pointer row shows only in its backlog row's item (verifier) |
| F-17 | Medium | high | no | checker | plugin/references/release-order.md:12 | edge-path: "an initiative row keeps its text" read as unchanged: one `release-roadmap-closed` run of m033-ac left `(B-002)` in Tags (AC-06); no rule for the empty parentheses (also correctness; merged) | fixed in 2ee95a2, 616b7b6, 065c256 |
| F-18 | Low | medium | no | correctness | .specstral/architecture/release-and-quick.md:17 | edge-path: a rejected row stays named in a `## Later` row | rejected: spec.md D-03 names `## Next` rows only |
| F-19 | Low | low | no | correctness | plugin/skills/release/SKILL.md:47 | edge-path: a `## Next` row that the unit branch removed since the merge base can still block a promote | listed |
| F-20 | Medium | medium | no | security | plugin/references/release-order.md:12 | injection: the D-03 edits of `## Next` rows had no file-tools rule; only the promote write did | fixed in 2ee95a2, 065c256 (plausible; no reproduction, the shell choice is the model's; one file-tools rule now covers each `roadmap.md` write of step 2) |
| F-21 | Low | low | yes | security | plugin/skills/release/SKILL.md:45 | injection: the release skill has no rule that roadmap row text is data | listed: pre-existing |
| F-22 | Medium | high | no | test quality | evals/release-roadmap-closed/case.yaml:54 | missing-ac-test: the relaxed named-once graders miss a repeat on a summary line (also release-due-rows, release-quick, release-combined) | fixed in 2f3a9a9 (D-06; proven: m033-ac2) |
| F-23 | Medium | high | no | test quality | evals/release-quick/case.yaml:46 | copy-assertion: gate2-b001-no-promote fails a correct item that says why there is no promote | fixed in 2f3a9a9 (D-06; proven: m033-ac2) |
| F-24 | Medium | high | no | test quality | evals/release-quick/case.yaml:20 | missing-ac-test: no grader checks the promote of B-003 and B-004 and its `## Next` row (also release-combined) | fixed in 2f3a9a9 (D-06; proven: m033-ac2) |
| F-25 | Medium | high | no | test quality | evals/release-combined/scaffold.sh:34 | missing-ac-test: no D-04 gate graders for B-001 in the combined case | fixed in 2f3a9a9 (D-06; proven: m033-ac2) |
| F-26 | Medium | high | no | test quality | evals/release-combined/case.yaml:188 | missing-ac-test: no grader on main's backlog line of the promoted B-004 or the kept B-003 | fixed in 2f3a9a9 (D-06; proven: m033-ac2) |
| F-27 | Medium | high | no | test quality | evals/release-due-rows/scaffold.sh:6 | missing-ac-test: no D-04 row in an initiative release, and no `## Next` row only on the initiative branch | fixed in 2f3a9a9 (D-06; proven: m033-ac2) |
| F-28 | Medium | high | no | test quality | evals/release-roadmap-closed/scaffold.sh:21 | missing-ac-test: no `Quick:` row that keeps another ID after one leaves | fixed in 2f3a9a9 (D-06; proven: m033-ac2) |
| F-29 | Medium | medium | yes | test quality | evals/release-due-rows/case.yaml:60 | missing-ac-test: no taken-and-due row for the AC-02 order | rejected: the due item never reads the initiative branch (SKILL.md:45, spec AC-04), so no row fits both items (as M-028 F-11) |
| F-30 | Low | high | no | test quality | evals/release-due-rows/case.yaml:80 | copy-assertion: the promote grader needs `(B-001)` on the line of the word promote | fixed in 2f3a9a9 (D-06; proven: m033-ac2) |
| F-31 | Low | high | no | test quality | evals/release-quick/case.yaml:52 | copy-assertion: the item graders need the `## Next` row after the row ID (also release-roadmap-closed) | fixed in 2f3a9a9 (D-06; proven: m033-ac2) |
| F-32 | Low | low | no | test quality | evals/release-combined/scaffold.sh:73 | conditional-assertion: the other-form promote path runs only when the session proposes `Quick:` for B-004 | listed |
| F-33 | Medium | high | no | checker | plugin/skills/release/SKILL.md:47 | wrong-result: one `release-quick` run of m033-ac2 named B-002, due at an `M-###`, to say the release does not touch it (AC-04) | fixed in 8bfee8b (proof: m033-ac3) |
| F-34 | Medium | high | no | test quality | evals/release-due-rows/scaffold.sh:100 | missing-ac-test: since the D-06 `## Next` row on i-002-tags, no case has a promote that creates a missing `## Next` before `## Later` (re-review of fix round 1) | open: Gate 3 |

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-05 | The eval runs of M-033 stay under a $50 cap: the red run, the 4 AC cases at 2 runs, the checker's red runs, each reached and core case once, the manual check, and about one rerun round | The user's pick (2026-12-11), from the M-028 cost of the same files ($34) | $30 (reached cases other than release and core wait for the full suite); $70 (a second rerun round) |
