---
id: M-037
---

## Checklist

- [x] T-01: budget guard first: a cap row for each reference file that no command row counts, a fail for a file with neither, and a core-named part counted in its command's row (AC-02)
- [x] T-02: spec-pointer lint (AC-08): the pointer rule and the architecture-and-plugin shared-run rule, with the allow list and reasons; today's failing pointers and runs fixed
- [x] T-03: split `review.md`: core, the `strict` part, the ad-hoc part, the `uat` fix part, with the read lines; the `app-run` and `review-tables` homes; the spec pointers (AC-03)
- [x] T-04: split `build-rules.md`: core with the D-02 line, the unit-type part, the live-write part, the build workspace part; the `workspace-writes` and `major-how` homes; the live-write skill lines; the spec pointers (AC-03)
- [x] T-05: the session workspace file: the workspace text of `start.md`, `close.md`, `routing.md`, `agents.md`, and `review.md`, the `start.md` read line, the `workspace` lint home, the spec pointers (AC-03)
- [x] T-06: split `roadmap-match.md`: core, the `plan` part, the `quick` part, and the `define` and `triage` reads (AC-03, D-04)
- [x] T-07: B-102: the fix of the cause that the base traces show (AC-07, D-03)
- [x] T-08: the read graders of AC-04 and AC-05; the command caps lowered to the new loads (AC-01); `testing.md`, `architecture/` facts, and a `docs/` check
- [ ] review
- [ ] verify

## AC tests

- 978118a: node --test test/reference-split-budget.test.ts test/reference-split.test.ts test/reference-split-graders.test.ts test/spec-pointer-lint.test.ts && node scripts/check-evals.ts → 18 failing of 24: the build load is not below 22,412 and the quick row lacks its part (AC-01); no `REFERENCE_CAPS`, no issue for an uncapped reference file, a core-named part refused by the Read-first rule (AC-02); no `## Parts` section, no `workspace.md`, `build-workspace.md`, or `review-adhoc.md` (AC-03); no `lintSpecPointers` or `lintSpecSharedRuns` (AC-08). Green: the AC-04 graders (no part file exists at the base) and the grader-pattern tests; the AC-05 graders cannot pass at the base, as no part file exists
- 336de1d: node --test test/reference-split-budget.test.ts test/reference-split.test.ts test/reference-split-graders.test.ts test/spec-pointer-lint.test.ts && node scripts/check-evals.ts → 1 failing of 30: the AC-03 rule check finds 7 rules moved without their Why (6 in `review-strict.md`, F-01; 1 in `workspace.md`, F-11); the reviewers' 5 repro cuts now fail; green: the reworked AC-04, AC-05, AC-07, and AC-08 checks pass at the head, and go red against the 978118a graders and scaffold
- 85a9739: node --test test/reference-split-graders.test.ts → on the 336de1d case files, 2 failing of 6: a broken copy of an AC-05 read grader, and two graders under one name in build-strict (D-19, F-43)

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | High | medium | no | spec/intent | plugin/references/review-strict.md:9 | ac-not-met: the `strict` lens and panel rules moved without their Why, which stayed in `review.md` (panel 3/3 confirmed) | fixed in fe82adb (red: 336de1d AC-03, 6 rules moved without their Why) |
| F-02 | High | medium | no | security | plugin/references/start.md:9 | insecure-default: a `setup` that turns workspace mode on reads the client repo before the `workspace:` key exists, so it never reads `workspace.md` and its safe git form (also spec/intent; panel 3/3 confirmed) | fixed in 6fc8eb1 |
| F-03 | Medium | high | no | agent instructions | plugin/references/triage-merge.md:13 | prompt-contradiction: triage needs the range-split rule of the plan part, but the core says triage reads only the core (also spec/intent, correctness) | fixed in 1527725 |
| F-05 | Medium | medium | no | agent instructions | plugin/references/build-rules.md:10 | prompt-ambiguity: the live-write part is read only before a write, but its deploy, no, and refused rules apply with no write | fixed in 54c5a58 |
| F-10 | Low | high | no | spec/intent | plugin/skills/quick/SKILL.md:54 | stale-pointer: the deploy rule is named in `build-rules.md`, now in `live-write.md` (verifier lowered from Medium) | fixed in 592c8b5 |
| F-11 | Medium | medium | no | spec/intent | plugin/references/workspace.md:11 | ac-not-met: the routing workspace rule moved without its Why; its workspace clause stayed in `routing.md` | fixed in fe82adb (red: 336de1d AC-03, 1 rule moved without its Why) |
| F-12 | Medium | medium | no | spec/intent | evals/define-uat-person/scaffold.sh:11 | constitution-break: T-07 changed the scaffold of an AC-07 case after the AC-test commit, with no gate 3 (also test quality: AC-07 was green at the base) | accepted: D-16 approves the scaffold fix |
| F-13 | Medium | medium | no | spec/intent | report.md:30 | ac-not-met: D-12 runs only part of the AC-06 reached cases, with no spec amendment | accepted: D-17 amends AC-06 |
| F-14 | Medium | medium | no | correctness | evals/reach-hubs.json:45 | edge-path: the `## Parts` hub entries map no cases, so a change of the read rule reaches no part-read case | fixed in d1852ef |
| F-15 | Medium | medium | no | correctness | evals/define-uat-person/scaffold.sh:11 | edge-path: the scripted approval matches any text batch with "approv" and "M-0" anywhere (verdict plausible: a long interview batch) | fixed in 336de1d (D-16: the approval match tightened; an interview line with "who approves the look" no longer matches) |
| F-16 | Medium | high | no | test quality | test/reference-split.test.ts:74 | missing-ac-test: the AC-03 check skips sentences under 4 words, so a cut of "Never `--no-verify`." passes | fixed in 336de1d (D-15) |
| F-17 | Medium | high | no | test quality | test/reference-split.test.ts:103 | missing-ac-test: a rule that another reference also holds can be cut from its own file | fixed in 336de1d (D-15) |
| F-18 | Medium | high | no | test quality | test/reference-split.test.ts:72 | missing-ac-test: a Why moved away from its rule passes | fixed in 336de1d (D-15) |
| F-19 | Medium | high | no | test quality | test/reference-split.test.ts:27 | missing-ac-test: the normalization drops data paths and common words anywhere, so a rule changed beyond its pointers passes (also spec/intent :28) | fixed in 336de1d (D-15) |
| F-20 | Medium | high | no | test quality | evals/build-lean/case.yaml:191 | missing-ac-test: the AC-04 graders miss a Grep or other read of a part | fixed in 336de1d (D-15) |
| F-21 | Medium | high | no | test quality | evals/build-strict/case.yaml:155 | missing-ac-test: 9 AC-05 graders do not check that the read comes before the step | fixed in 336de1d (D-15) |
| F-22 | Medium | high | no | test quality | test/spec-pointer-lint.test.ts:55 | missing-ac-test: no AC-08 test of a pointer with several sections | fixed in 336de1d (D-15) |
| F-23 | Medium | medium | no | spec/intent | test/reference-split-graders.test.ts:14 | ac-not-met: the AC-04 test allows a read of `setup-workspace.md` or `release-workspace.md` | fixed in 336de1d (D-15) |
| F-43 | High | high | no | test quality | evals/build-strict/case.yaml:155 | missing-ac-test: 336de1d holds each AC-05 order grader 3 times under one name in 9 cases; copy 1 needs `<part>.md.md` and fails every correct run (re-review 2; panel 3/3 confirmed) | fixed in 85a9739 (red: 2 failing on the 336de1d case files) |
| F-44 | Medium | low | no | correctness | evals/define-uat-person/scaffold.sh:12 | edge-path: the scripted approval misses gate-1 wordings without "approve" before the milestone ID or "as written" (re-review 2) | listed: no reproduction (every gate-1 question of the 6 kept define runs matches) |
| F-04 | Medium | medium | no | agent instructions | plugin/references/review.md:33 | prompt-contradiction: the spawn lists name only core files | rejected: review.md:26-27 still name the panel and its role; review.md:39 and :69 point to `review-strict.md` |
| F-06 | Medium | medium | no | agent instructions | plugin/references/build-rules.md:53 | prompt-ambiguity: the core live-write line lost the unit-branch push exception | rejected: build-rules.md:30 orders the step-9 push with no yes, and agents-block.md:15 exempts it |
| F-07 | Medium | medium | no | spec/intent | plugin/references/build-rules.md:53 | regression: the test-mode proof rule lives only in the part | rejected: agents-block.md:15 holds it in every set-up session |
| F-08 | Medium | medium | no | agent instructions | plugin/references/build-workspace.md:3 | prompt-contradiction: the intro delays the read past step 1 (also security) | rejected: the intro is inside the part, read with its line 9; its lead (the core gives no timing) fixed in 11e5a9f |
| F-09 | Medium | medium | no | agent instructions | plugin/references/review.md:39 | prompt-ambiguity: "at both rigors" invites lean trigger lenses (also spec/intent) | rejected: review.md:35 closes the lean spawn list; the spawn-per-trigger rule is in `review-strict.md` |
| F-24 | Low | high | no | spec/intent | plugin/skills/uat/SKILL.md:18 | stale-pointer: the Read-first line says `build-rules.md` holds the live-write rules | fixed in acb6bcd |
| F-25 | Low | high | no | agent instructions | plugin/skills/plan/SKILL.md:23 | stale-pointer: the Read-first line says the core holds the no-input rule | fixed in 42d9ba4 |
| F-26 | Low | high | no | spec/intent | plugin/references/close.md:22 | missing-why: the rotate-row bullet lost its Why | fixed in 934c776 |
| F-28 | Low | high | no | correctness | scripts/check-budget.ts:152 | edge-path: a row that leaves out an every-run part passes | fixed in dfc8fdf |
| F-29 | Low | medium | no | correctness | scripts/check-budget.ts:107 | edge-path: a substring match takes a narrower condition for an every-run one | fixed in dfc8fdf |
| F-40 | Low | high | no | agent instructions | .specstral/testing.md:13 | prompt-contradiction: the budget row says a row file must be in `## Read first`, which a part is not | fixed in the spec text of round 1 |
| F-42 | Low | low | no | spec/intent | .specstral/architecture/secrets.md:22 | contract-dropped: the quote-check skip and the verdict citation left the spec | fixed in the spec text of round 1 |
| F-27 | Low | medium | no | spec/intent | plugin/references/build-rules.md:43 | plan-drift: some workspace clauses stay in the build-rules core | listed (+11 more Low: F-30 pointer form only with `plugin/`; F-31 pre-existing uat duplicate; F-32 parts with no `## Done when`; F-33 pre-existing slug graders; F-34, F-35, F-36, F-37, F-38, F-39, F-41 in AC-test files, with gate 3) |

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
