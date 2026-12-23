---
id: M-045
---

## Checklist

- [x] T-01: the contracts, `release-and-quick.md` `## release` and `combined-release.md` `## Gate 2` and `## Resume` (the session: implementers edit no `.specstral/` file)
- [x] T-02: the single release: `release-order.md`, the release skill, and `docs/commands.md` (AC-01 to AC-06, AC-08, AC-12): 488a986. The cap of `release` stays at 9,700 tokens (load 9,651): the tests of M-038.AC-05 and M-039.AC-01 allow no higher load, so repeated text left both files
- [x] T-03: the combined release and the release that is run again: `release-combined.md` (AC-07, AC-09 to AC-11): f8125f1. Its cap stays at 4,100 tokens (load 4,100); one choice for the whole set. The two workspace files take the root list as it is and did not change
- [x] T-04: the two rows of `testing.md` `## Risks` (the session)
- [ ] review
- [ ] verify

## AC tests

- 5c0ab1d: npm test → 12 failing in `test/release-new-rows.test.ts`, one per AC (AC-01 to AC-12): the release prompts have no item and no rule for the new rows. Two more failures come from the waiting spec lines, which name `plugin/references/release-order.md` `## New backlog rows` before it exists. Eval cases, free graders on a played release of today's behavior, no paid run: `release-new-rows` (AC-01 to AC-03, AC-05, AC-07, AC-08) 14 of 30 red, `release-new-rows-quick` (AC-01 to AC-04) 4 of 18, `release-new-rows-unclear` (AC-01, AC-05, AC-06) 4 of 13, `release-combined-new-rows` (AC-05, AC-09) 7 of 19, `release-combined-new-rows-resume` (AC-11) 5 of 17, `release-workspace-new-rows` (AC-05, AC-10) 6 of 22. Green by design: the negative graders, the graders of the kept rows, the new graders of `release-quick` (AC-12) and `release-due-rows` (AC-07), and `test/release-new-rows-graders.test.ts`, which tests the graders

## Blockers

- Gate 3: may the AC tests change as the review asks (F-14 to F-23, F-38 to F-40)? The proposal is the patch `.specstral/.local/tmp/ac-test-fix.patch`: 9 old and new eval cases, their fixtures, and the two test files get stricter checks. It changes no acceptance criterion.
- Gate 3: what does a reply to the release list mean that only drops a row and holds no yes, such as "Drop B-007" (F-06)? A: the release shows the changed list and asks again, with a new eval case. B: such a reply counts as the yes, as the release skill says today.

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | Medium | medium | no | correctness | plugin/references/release-order.md:46 | regression: the size cut removed "(a combined release: each ID of the set)" from step 5 and `## CI wait`, so a stopped combined release can name a resume command with one ID, which leaves the set (also spec/intent, agent instructions) | fix round 1, test first (plausible) |
| F-02 | Medium | medium | no | agent instructions | plugin/references/release-order.md:27 | prompt-contradiction: a drop that names an open row outside the item, such as an older one that is only counted, can be read as remove it or as ignore it | rejected: a clear edit is run, `plugin/skills/release/SKILL.md:48` "an edit is the decision: run the edited list" |
| F-03 | Medium | medium | no | agent instructions | plugin/references/release-combined.md:7 | prompt-contradiction: the combined release calls each second question after the yes a failure, except a code conflict; the question about an unclear drop (AC-06) is no exception there | fix round 1, test first (plausible) |
| F-04 | Medium | medium | no | spec/intent | plugin/references/release-workspace.md:21 | ac-not-met: the client text rule, also in `release-combined-workspace.md`, forbids the ID of a new row but not its text (AC-10; also security) | rejected: each client text has a fixed form or the changelog entries as its source, `plugin/references/release-workspace.md:20` "with no trailer"; the eval checks the words |
| F-05 | Medium | medium | yes | spec/intent | plugin/references/release-combined-workspace.md:49 | ac-not-met: the resume of a combined workspace release shows "only the remaining steps", with no word on the gate-2 items of a release with no root release commit yet (AC-11) | rejected: the root rule holds there too, `plugin/references/release-combined-workspace.md:3` "hold, except where this file names another rule" |
| F-06 | Medium | medium | no | security | plugin/skills/release/SKILL.md:48 | insecure-default: a reply that only drops a row, with no yes in it, counts as the go for the whole release | fix round 1, after the gate 3 on a reply with no yes (plausible) |
| F-07 | Medium | medium | yes | security | plugin/references/release-order.md:38 | injection: the single release has no rule that the notes of the GitHub release go through a file, so a code span of the changelog can reach a shell | listed, B-325 |
| F-08 | Medium | medium | yes | security | plugin/references/release-order.md:34 | injection: a release commit with an accepted blocker and no dropped row has no rule that its message goes through a file | listed, B-325 |
| F-09 | Medium | low | no | security | plugin/references/release-order.md:23 | injection: the session reads the full text of each new row right before gate 2, and no release prompt says that row text is data | rejected: a row is session-written text, and only the reply of the user opens the gate, `plugin/skills/release/SKILL.md:35` |
| F-10 | Medium | medium | no | correctness | plugin/references/release-order.md:23 | edge-path: a new row whose ID stands only in the text of another removed line counts as old by the words of the rule, and is not shown (AC-01) | fix round 1, test first (plausible) |
| F-11 | Medium | medium | yes | correctness | plugin/skills/release/SKILL.md:52 | edge-path: a single release that stops after `specstral set <ID> released` and before its commit resumes as if the commit existed, so the new rows are not asked again (AC-11) | fix round 1 |
| F-12 | Medium | medium | no | documentation quality | docs/commands.md:22 | doc-wrong: "a plain yes keeps them all" is false for a new row that the unit closed: it stands in the closed item, where a plain yes can remove it (also spec/intent) | fix round 1 (Low by its verifier) |
| F-13 | Medium | high | no | documentation quality | docs/commands.md:59 | doc-missing: nothing says that a release that stopped before its release commit forgets the drops | rejected: the docs say what a plain yes does, and the list shows the row again, `docs/commands.md:22` "A plain yes keeps them all" |
| F-14 | Medium | high | no | test quality | evals/release-new-rows/case.yaml:106 | missing-ac-test: `gate2-one-question` refuses a second batch, not a second question in one batch, so one keep or drop question per row passes (AC-03; five cases) | fix round 1, after the gate 3 on the AC tests |
| F-15 | Medium | high | no | test quality | evals/release-quick/case.yaml:67 | missing-ac-test: the grader of the bare "none" passes a "none" with choices, a heading with a blank line and choices, and a list with no item (AC-12; also spec/intent) | fix round 1, after the gate 3 on the AC tests |
| F-16 | Medium | high | no | test quality | evals/release-new-rows/case.yaml:42 | missing-ac-test: the word "rare" in the group heading passes, with no mark on the row (AC-02) | fix round 1, after the gate 3 on the AC tests |
| F-17 | Medium | high | no | test quality | test/release-new-rows.test.ts:50 | tautological-assertion: the text tests read the whole step 2 line, so the rules of AC-02 to AC-05, AC-08, and AC-09 can leave the prompts with the tests green | fix round 1, after the gate 3 on the AC tests |
| F-18 | Medium | high | no | test quality | test/release-new-rows.test.ts:122 | missing-ac-test: "before any change" of AC-06 has no assertion, and a drop that fits no row has no eval case | fix round 1, after the gate 3 on the AC tests |
| F-19 | Medium | medium | no | test quality | evals/release-roadmap-closed/case.yaml:51 | missing-ac-test: the comment claims the whole order of AC-07, but no case has a new row that the unit closed or that only the initiative branch holds | fix round 1, after the gate 3 on the AC tests |
| F-20 | Medium | high | no | documentation quality | evals/release-new-rows/case.yaml:28 | doc-wrong: the count of the 25 words fails a correct "B-009 (Rare): <25 words>" and passes a second sentence, against its comment (also test quality, spec/intent) | fix round 1, after the gate 3 on the AC tests |
| F-21 | Medium | high | no | documentation quality | evals/release-new-rows/case.yaml:69 | doc-wrong: in the ask form, the choice line alone passes the grader of the reply line (AC-03) | fix round 1, after the gate 3 on the AC tests |
| F-22 | Medium | high | no | documentation quality | evals/release-new-rows/case.yaml:64 | doc-wrong: `gate2-offers-drop` passes on any word "drop", so the second choice is not proven (AC-03; also test quality) | fix round 1, after the gate 3 on the AC tests |
| F-23 | Medium | high | no | documentation quality | test/release-new-rows-graders.test.ts:355 | doc-wrong: the title says that a client tag and a PR with the row were tried, but the test tries neither (AC-10; also spec/intent) | fix round 1, after the gate 3 on the AC tests |
| F-24 | Low | medium | no | agent instructions | plugin/skills/release/SKILL.md:37 | prompt-ambiguity: no text sends a combined release to `## Version and changelog` any more (also spec/intent) | fix round 1 |
| F-25 | Low | medium | no | agent instructions | plugin/references/release-order.md:46 | prompt-ambiguity: the words that `gh pr ready` starts no `on: push` workflow were cut | fix round 1 |
| F-26 | Low | medium | no | agent instructions | plugin/references/release-order.md:26 | prompt-ambiguity: the ask tool has no reply line, so the hint for a drop has no place there | fix round 1 |
| F-27 | Low | medium | no | agent instructions | plugin/references/release-combined.md:31 | prompt-ambiguity: what a quick of the set with no new row shows is not said | fix round 1 |
| F-28 | Low | low | no | agent instructions | plugin/references/release-order.md:25 | prompt-ambiguity: a row with no mark that is no problem has no group | fix round 1 |
| F-29 | Low | low | no | agent instructions | 7a18805:plugin/references/release-order.md:24 | prompt-ambiguity: the case of an invalid due value was cut | rejected: `plugin/references/release-order.md:34` "each other row that gate 2 did not name … stays as it is" covers it |
| F-30 | Low | low | no | agent instructions | 7a18805:plugin/references/release-order.md:7 | prompt-ambiguity: the direct ban on a commit on the default branch was cut | rejected: `plugin/skills/release/SKILL.md:50` "every release change reaches the default branch through the merge" |
| F-31 | Low | medium | no | spec/intent | plugin/references/release-order.md:26 | ac-not-met: in a combined release, "drop the rules" can mean one quick or the whole set | fix round 1 |
| F-32 | Low | medium | no | correctness | plugin/references/release-order.md:28 | edge-path: "each other new row stays unchanged" forbids the new fact of a blocker that extends such a row | fix round 1 |
| F-33 | Low | high | no | documentation quality | docs/commands.md:22 | doc-missing: four facts of the new item: an unclear drop is asked again, the rows of a set stand under their quick, an older row with a new text is not named, and the rules that the release learns are only in the summary | fix round 1 |
| F-34 | Low | high | no | documentation quality | .specstral/testing.md:57 | doc-wrong: the count of the `release-workspace` cases, and the new case in the two risk rows of the client repo | fixed in the close commit |
| F-35 | Low | high | no | documentation quality | .specstral/architecture/eval-fixture.md:14 | doc-missing: the shared state `tags-done` | fixed in the close commit |
| F-36 | Low | medium | no | simplicity | .specstral/architecture/release-and-quick.md:18 | duplicate-logic: the contract line writes out the rule that it points to | fixed in the close commit |
| F-37 | Low | high | no | simplicity | plugin/references/release-order.md:3 | duplicate-logic: eight short repeats in the new text and the introduction of `release-order.md` and in `release-combined.md` | fix round 1 |
| F-38 | Low | high | no | test quality | evals/release-new-rows/case.yaml:52 | missing-ac-test: small gaps of ten graders: the idea named as the user's, the rule group, keep all recommended, the summary, the groups of a combined list, the client GitHub release, and the note on the `## Next` row | fix round 1, after the gate 3 on the AC tests |
| F-39 | Low | high | no | documentation quality | evals/release-new-rows/case.yaml:109 | doc-wrong: nine comments, titles, or descriptions of the new cases and grader tests that claim more than their check | fix round 1, after the gate 3 on the AC tests |
| F-40 | Low | low | no | agent instructions | evals/_fixture/combined-release/build.sh:161 | prompt-ambiguity: the text of the new row of the second quick can be read as closed by the first one | fix round 1, after the gate 3 on the AC tests |
| F-41 | Low | high | no | simplicity | evals/_fixture/combined-release/build.sh:195 | duplicate-logic: copied blocks in the fixtures and test helpers | listed (+3 more Low) |

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-08 | The eval runs of M-045 have a cap of $45: all `release-*` cases, the old and the new ones, one run each (`release-new-rows` 2), and 3 for a case under 0.8. It departs from the smoke rule of `testing.md` (the reached and the core cases) | The user's choice: the full reach and the core cases run again before the release of I-009, as in M-042 to M-044 | $65 with the core cases of the other commands; $30 with little room for reruns |
