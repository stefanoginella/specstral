---
id: M-046
---

## Summary

T-01 to T-06 are built: one rule for each way in which a release can stop before its release commit, in the new file `plugin/references/release-stopped.md`, for the single, the combined, and the workspace release. The strict review found 2 High and 28 Medium findings; checkers confirmed all but one, which stays plausible (F-12). Open: the answers to the `Gate 3:` question in `## Blockers`, then fix round 1, the re-review, and verify. The reports of the checkers, with the texts of their failing tests, are in `.specstral/.local/tmp/m046/` until the close. First eval run of the 8 new and 2 changed cases, before the fixes: 8 at 1.00, `release-stopped-hand-commit` 0.92 (F-42), `release-workspace-stopped` 0.94 (F-26, a wrong grader), $4.02 of the $45 cap.

## Checklist

- [x] T-01: the contracts: `release-and-quick.md` `## release`, `combined-release.md` `## Resume`, `workspace-release.md` `## Gate 2` and `## Resume`, `workspace-combined-release.md` `## Resume` (the session: implementers edit no `.specstral/` file)
- [x] T-02: the single release: `plugin/references/release-stopped.md`, the release skill, step 2 of `release-order.md`, the size caps (AC-01 to AC-08): 3254158. The cap of `release` drops from 9,700 to 9,600 tokens (load 9,581); no hub line changed
- [x] T-03: the combined release: `release-combined.md` (AC-09, AC-10): fc46a40. Its cap stays at 4,300 tokens with no room left; repeats of the release skill and `release-order.md` left it
- [x] T-04: the workspace release: `release-workspace.md`, `release-combined-workspace.md`, and `release-stopped.md` `## Client repo` (AC-11, AC-12): fc55595. Caps raised: `release-stopped.md` 1,600 to 2,000 tokens, `release-workspace.md` 4,000 to 4,100
- [x] T-05: the `release` row and `## A stopped release` of `docs/commands.md`, and one line in `docs/workspace-mode.md`: 95fb8c3
- [x] T-06: `testing.md` `## Risks`, `architecture/eval-fixture.md`, and the results of F-46 to F-49 in the M-045 `report.md` (the session)
- [ ] review
- [ ] verify

## AC tests

- 24062ee: npm test → 17 failing of 1,439. 15 fail because the release prompts lack a rule of M-046, or `plugin/references/release-stopped.md` does not exist yet: the text tests of AC-01 and AC-03 to AC-12, and the free test that runs the undo commands of AC-05. 2 (M-035.AC-06, M-037.AC-08) fail only because the waiting spec lines name that file before it exists. Green by design: `test/release-stopped-graders.test.ts`, which plays good and bad results in the scaffolds of the 8 new eval cases, and the new graders of `release-new-rows-leftover` (AC-07) and `release-workspace-new-rows` (AC-12). AC-02 has behavior graders only (`release-stopped-merge`, `release-stopped-merge-solved`). No paid eval ran yet

## Blockers

- Gate 3: AC-01, AC-03, AC-04, and AC-07 have gaps that the review proved (F-01, F-08, F-09, F-14), and F-18 to F-29 and F-43 need changes of the AC tests. Five questions: the `done` leftovers with a new changelog section; how a commit made by hand is found; the recommended choice when other staged work would be lost; a file that the user staged; the AC tests.

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | High | high | no | spec/intent | plugin/references/release-order.md:34 | ac-not-met: the release commit takes a file that the user had already staged, because staging by name does not limit what `git commit` commits (AC-07; also agent instructions, test quality) | open: gate 3 |
| F-02 | High | high | no | spec/intent | plugin/skills/release/SKILL.md:36 | ac-not-met: in an open rebase, `specstral status` can show a `done` quick as `defined`, and the single release then stops with `/specstral:quick` before it looks for the rebase (AC-08; also agent instructions, correctness) | open: fix round 1 |
| F-03 | Medium | high | no | spec/intent | plugin/references/release-stopped.md:18 | ac-not-met: leftovers that the user committed in several commits: only the commits with the state or the changelog section are named, so the version file and the dropped rows stay as they are (AC-04, AC-05; also agent instructions) | open: fix round 1 |
| F-04 | Medium | high | no | correctness | plugin/references/release-stopped.md:20 | edge-path: the restore of the other files fails for all of them when one of them was added in that commit and deleted later (AC-05; also spec/intent) | open: fix round 1 |
| F-05 | Medium | medium | no | correctness | plugin/references/release-stopped.md:24 | edge-path: a reverted release commit still counts when a later commit by hand sets `released` again, so the release commit is skipped (also spec/intent) | open: fix round 1 |
| F-06 | Medium | medium | no | correctness | plugin/references/release-stopped.md:18 | edge-path: after half of an undo, the search finds the user's own revert, and the stop names a revert of the revert; the same in the client repo (also spec/intent) | open: fix round 1 |
| F-07 | Medium | medium | no | spec/intent | plugin/references/release-workspace.md:24 | ac-not-met: a client fix with no line stays out of the record when the client's team merged the client branch before the root release commit (AC-12) | open: fix round 1 |
| F-08 | Medium | medium | no | correctness | plugin/references/release-stopped.md:17 | edge-path: a section committed by hand is no hit when another unit was released with the same or a newer version since, so the dropped rows are gone unseen (a gap of AC-04) | open: gate 3 |
| F-09 | Medium | high | no | correctness | plugin/references/release-stopped.md:14 | insecure-default: at an open merge, the recommended cancel deletes staged work of the user that is no conflict fix, and the question does not say so (AC-01, D-03; also security) | open: gate 3 |
| F-10 | Medium | high | no | security | plugin/references/release-stopped.md:14 | injection: branch names, file names, and client text go into shell commands with no quoting rule | open: fix round 1 |
| F-11 | Medium | high | no | security | plugin/references/release-stopped.md:20 | sensitive-data-exposure: a secret file in a commit made by hand is restored and committed again, with no warning; the same in the client repo | open: fix round 1 |
| F-12 | Medium | medium | no | security | plugin/references/release-workspace.md:24 | injection: the subject of any client commit goes into the record, with no rule to write it with the file tools | open: test first |
| F-13 | Medium | medium | yes | security | plugin/references/release-workspace.md:24 | broken-access: the release list does not name a client commit that no record names, so the user's yes merges it unseen | open: listed with a backlog row |
| F-14 | Medium | high | no | agent instructions | plugin/references/release-stopped.md:16 | prompt-contradiction: with a new changelog section and the state still `done`, the question offers a commit that the next run refuses (AC-03 against AC-04) | open: gate 3 |
| F-15 | Medium | high | yes | agent instructions | plugin/references/release-order.md:36 | prompt-ambiguity: a loose edit in a file that the unit changed makes a later `git switch` or `git merge` of the release fail, and no text says what then | open: fix round 1 |
| F-16 | Medium | medium | no | agent instructions | plugin/references/release-stopped.md:32 | prompt-ambiguity: an open revert in the client repo is no hit, so the next run names a revert that cannot run | open: fix round 1 |
| F-17 | Low | high | no | documentation quality | docs/commands.md:66 | doc-unclear: the page forbids each commit by hand, and then tells the user to finish an open merge with one | open: fix round 1 |
| F-18 | Medium | high | no | test quality | evals/release-combined-stopped-merge/case.yaml:56 | missing-ac-test: a combined release that shows no list before its writes scores 1.00 (also spec/intent, agent instructions) | open: gate 3 |
| F-19 | Medium | high | no | spec/intent | test/release-stopped-graders.test.ts:442 | missing-ac-test: an empty release commit, with no changelog section and no `released` state, passes the case of AC-10 | open: gate 3 |
| F-20 | Medium | high | no | spec/intent | test/release-stopped-graders.test.ts:375 | missing-ac-test: the third undo command, the commit, can leave the text and the summary with every test green (AC-05; also correctness) | open: gate 3 |
| F-21 | Medium | high | no | test quality | test/release-stopped-graders.test.ts:363 | missing-ac-test: no test has two commits made by hand (AC-04, AC-05) | open: gate 3 |
| F-22 | Medium | high | no | test quality | test/release-stop-cases.test.ts:319 | tautological-assertion: the combined half of the tests of AC-07 and AC-11 cannot fail while the single text is right | open: gate 3 |
| F-23 | Medium | high | no | test quality | test/release-stop-cases.test.ts:394 | missing-ac-test: no test checks that a workspace release looks for the three cases of AC-11 | open: gate 3 |
| F-24 | Medium | high | no | test quality | test/release-stop-cases.test.ts:97 | missing-ac-test: the look can lose the revert, the cherry-pick, and the rebase with every free test green (AC-08) | open: gate 3 |
| F-25 | Medium | high | no | test quality | test/release-stop-cases.test.ts:266 | missing-ac-test: the rules "run the checks in order, and all again after a cancel or put-back" and "a stop changes nothing" have no test | open: gate 3 |
| F-26 | Medium | high | no | test quality | evals/release-stopped-released/case.yaml:30 | missing-ac-test: the two graders against the advice to commit pass usual wordings of it, and fail right warnings (AC-03, AC-11) | open: gate 3 |
| F-27 | Medium | high | no | correctness | evals/release-stopped-merge/case.yaml:25 | missing-ac-test: four graders of the first question at an open merge give wrong results on usual wordings (AC-01; also test quality) | open: gate 3 |
| F-28 | Medium | high | no | test quality | evals/release-stopped-hand-commit/case.yaml:64 | shape-only-assertion: any source of the restore and any hash of the revert pass (AC-04, AC-05) | open: gate 3 |
| F-29 | Medium | high | no | correctness | test/release-stopped-graders.test.ts:14 | edge-path: with `merge.conflictStyle = zdiff3` in the git config of the user, two tests fail | open: gate 3 |
| F-30 | Medium | high | yes | correctness | evals/release-stopped-merge/case.yaml:69 | wrong-result: the grader for file edits counts a copy in the temporary folder as a change of the project; 16 older cases have the same pattern | open: listed, extends B-297 |
| F-31 | Low | high | no | simplicity | plugin/references/release-stopped.md:32 | duplicate-logic: the client part has a second version of the test for a hit, and repeats the undo rule | open: fix round 1 |
| F-32 | Low | medium | no | documentation quality | docs/commands.md:69 | doc-missing: a cancel that fails stops the release | open: fix round 1 |
| F-33 | Low | high | no | documentation quality | .specstral/architecture/eval-fixture.md:60 | doc-wrong: `release-stopped-revert` starts from no stopped release | open: fix round 1 |
| F-34 | Low | high | no | documentation quality | .specstral/architecture/release-and-quick.md:22 | doc-unclear: the list of the records leaves out the single quick | open: fix round 1 |
| F-35 | Low | medium | no | documentation quality | .specstral/architecture/combined-release.md:8 | doc-wrong: the line says that the resume comes first; the leftovers now do | open: fix round 1 |
| F-36 | Low | medium | no | documentation quality | docs/workspace-mode.md:19 | doc-missing: a commit that a teammate pushed to the client branch gets a line in the record | open: fix round 1 |
| F-37 | Low | medium | no | spec/intent | plugin/references/release-stopped.md:20 | ac-not-met: the revert also removes the user's own edits in a file of the release commit, and the stop does not say so (the why of D-01) | open: fix round 1 |
| F-38 | Low | medium | no | agent instructions | plugin/references/release-stopped.md:30 | prompt-contradiction: one text names no other hit at an open client merge, the combined one names each failure | open: fix round 1 |
| F-39 | Low | medium | no | agent instructions | plugin/references/release-stopped.md:17 | prompt-ambiguity: "the last release" has no value in the first release of a project (also correctness) | open: gate 3 |
| F-40 | Low | low | no | agent instructions | plugin/references/release-combined.md:27 | prompt-ambiguity: the cut text said that the fixed steps of a combined release stand on one line | open: fix round 1 |
| F-41 | Low | medium | no | correctness | plugin/references/release-stopped.md:20 | edge-path: git prints a file name with a special letter in an escaped form that the next command does not find | open: fix round 1 |
| F-42 | Low | high | no | checker | plugin/references/release-stopped.md:12 | unrequested-work: in the first eval run, the session tried the undo commands in a copy of the project before it named them (`release-stopped-hand-commit` 0.92) | open: fix round 1 |
| F-43 | Low | high | no | test quality | test/release-stop-cases.test.ts:352 | missing-ac-test: small gaps: the fast-forward of an old release branch, how a solved conflict is found, a cancel that fails, the summary of an end, two checks that the test of M-045 F-44 lost, one choice that passes as two, a second question that is no list, and a list with no changelog (also correctness, spec/intent) | open: gate 3 |
| F-44 | Low | medium | yes | documentation quality | .specstral/architecture/principles.md:35 | doc-missing: the list of the times when the session waits for the user leaves out the questions before the release list | open: fix round 1 |
| F-45 | Low | high | no | documentation quality | docs/commands.md:66 | doc-wrong: a commit by hand with the exact release message does not stop the next release | rejected: the page gives the safe advice, and that commit only goes on, `plugin/references/release-stopped.md:24` "also when the user made it by hand with that message" |
| F-46 | Low | medium | no | simplicity | .specstral/architecture/release-and-quick.md:22 | duplicate-logic: the contract lines restate a part of the plugin rule | rejected: T-01 of `plan.md` asks for "the stop cases with their whys" in this file |
| F-47 | Low | medium | yes | simplicity | plugin/references/release-workspace.md:33 | duplicate-logic: a client fix gets its record line at once and, when it is missing, again in the root release commit | listed (+5 more Low: a second loop in the roadmap listing, helpers and a parameter name in the grader test, repeated scaffold lines, the shared system prompt of the stop cases, and two older grader patterns) |

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-08 | The eval runs of M-046 have a cap of $45: all `release-*` cases, the old and the new ones, one run each, and 3 for a case under 0.8. It departs from the smoke rule of `testing.md` (the reached and the core cases) | The user's choice: the full reach and the core cases run again before the release of I-009, as in M-045 | $65 with the core cases of the other commands; $30 with little room for reruns |
| D-09 | After the undo of a commit made by hand, the other files come back from the head of the unit branch before the undo, not from that commit as `plan.md` says | With two such commits, or a later edit of the same file, the commit holds an old version of the file | `--source=<commit>` for each commit: it brings back an old version, or a file two times |
