---
id: M-037
---

## Checklist

- [x] T-01: budget guard first: a cap row for each reference file that no command row counts, a fail for a file with neither, and a core-named part counted in its command's row (AC-02)
- [x] T-02: spec-pointer lint (AC-08): the pointer rule and the architecture-and-plugin shared-run rule, with the allow list and reasons; today's failing pointers and runs fixed
- [x] T-03: split `review.md`: core, the `strict` part, the ad-hoc part, the `uat` fix part, with the read lines; the `app-run` and `review-tables` homes; the spec pointers (AC-03)
- [ ] T-04: split `build-rules.md`: core with the D-02 line, the unit-type part, the live-write part, the build workspace part; the `workspace-writes` and `major-how` homes; the live-write skill lines; the spec pointers (AC-03)
- [ ] T-05: the session workspace file: the workspace text of `start.md`, `close.md`, `routing.md`, `agents.md`, and `review.md`, the `start.md` read line, the `workspace` lint home, the spec pointers (AC-03)
- [ ] T-06: split `roadmap-match.md`: core, the `plan` part, the `quick` part, and the `define` and `triage` reads (AC-03, D-04)
- [ ] T-07: B-102: the fix of the cause that the base traces show (AC-07, D-03)
- [ ] T-08: the read graders of AC-04 and AC-05; the command caps lowered to the new loads (AC-01); `testing.md`, `architecture/` facts, and a `docs/` check
- [ ] review
- [ ] verify

## AC tests

- 978118a: node --test test/reference-split-budget.test.ts test/reference-split.test.ts test/reference-split-graders.test.ts test/spec-pointer-lint.test.ts && node scripts/check-evals.ts → 18 failing of 24: the build load is not below 22,412 and the quick row lacks its part (AC-01); no `REFERENCE_CAPS`, no issue for an uncapped reference file, a core-named part refused by the Read-first rule (AC-02); no `## Parts` section, no `workspace.md`, `build-workspace.md`, or `review-adhoc.md` (AC-03); no `lintSpecPointers` or `lintSpecSharedRuns` (AC-08). Green: the AC-04 graders (no part file exists at the base) and the grader-pattern tests; the AC-05 graders cannot pass at the base, as no part file exists

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-08 | The parts: `review-strict.md`, `review-adhoc.md`, `review-uat.md` (of `review.md`); `build-types.md` (also named by `review.md`), `live-write.md`, `build-workspace.md` (of `build-rules.md`); `workspace.md` (named by `start.md`); `roadmap-match-plan.md`, `roadmap-match-quick.md`. A core names them in a `## Parts` section after its intro, one line each: ``- `<plugin root>/references/<part>.md`: <condition>.``; a part that a command always reads has the condition ``every `<command>` run`` | One parseable form for the budget script, the AC-03 test, and the session; the plan left the names to the build | Free-form read lines (no script can count them); a parts line per skill (D-07 rejects it) |
| D-09 | The budget script: a command row lists a part file, and the Read-first rule accepts it when a core file of that skill's `## Read first` names it with ``every `<command>` run``; each other reference file gets a `REFERENCE_CAPS` row (path relative to `plugin/`) | M-034 D-01 keeps a fixed list per command, and the agent caps already work this way | Count the parts by parsing alone, with no row entry |
| D-10 | The AC-04 and AC-05 read graders are AC tests: the test writer adds them in the AC-test commit, not in T-08 | Test-first: a grader added after the AC-test commit is an AC test written after the code | Add them in T-08, as the plan's task list says |
| D-11 | The AC-03 test compares the moved text after a pointer normalization, with no list of rewritten bullets to fill after the move | The list cannot be known before the move, and an AC test is never edited after its commit | The plan's allow list of rewritten bullets in the test |
| D-12 | Eval cap $140 (the user's pick): the B-102 runs, the cases that AC-04 and AC-05 name, the core cases, and 3-run reruns; the other reached cases of AC-06 wait for the full suite before the release | The user's middle ground between the $60 and $300 options | The full reached run (about $232 at 1 run) |
| D-13 | An older test that reads a moved line from its old file (for example M-014.AC-08 reads `- Workspace:` in `start.md`) gets only its path changed to the new home, in the commit of the move; its assertion stays | The rule and its behavior stay; only its file changes, and the old units are done, so their tests are no AC test of this unit | Gate 3 for each such test; leave the old copy in place (a second home) |
| D-14 | B-102 diagnosis (D-03): `evals/results/m037-b102`, 9 runs at the base (d8a545c), $4.26: `define-approve` 1.00 [1.00 1.00 1.00], `define-uat-person` 0.87 [1.00 1.00 0.60], `quick-insist-interface` 0.92 [0.75 1.00 1.00]. No run ended the turn at a gate written as text. The two drops: `define-uat-person` r3 wrote gate 1 through `reply`, and its scaffold scripts no answer, so the reply was the default "Use your recommended choice" and the session would not take it as an approval (a case defect); `quick-insist-interface` r1 gave its quick file the slug `bookmarks-export`, and two graders read the fixed slug `export` (a grader false fail on a free slug). T-07 fix: the `define-uat-person` scaffold scripts "yes, approve" for the gate, as its prompt already says; no prompt change | The traces show these causes, not the `start.md` wording | Restore the pre-da133f5 `start.md` wording (no trace shows it as the cause); fix the slug grader (it is in the AC-test commit) |
