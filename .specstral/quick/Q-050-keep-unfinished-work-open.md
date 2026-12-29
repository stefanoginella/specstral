---
id: Q-050
title: keep unfinished build work open
type: feature
rigor: lean
status: released
spec_hash: 035157df2902d1c4803b254885d8b0d6f62533fbea90c2470a80ed396cd880ed
ac_test_commits:
  - 7e8f77cb2a127500a55e09bb70e57f54a85961a6 a24d5326035d
  - bd97e3b962ee23fcf1282ee74b190070bcf8449d 33b8c3649ad2
  - 30bbfd2b2d0641e0d9e2b5f5a43b174073aeb702 035157df2902
changelog:
  - "Changed: `/specstral:build` and `/specstral:quick` keep work that the agents could not finish open, go on with the rest, and ask you one question about it at the end; code written after your answer is always reviewed."
  - "Fixed: a yes to a weaker acceptance criterion is no longer lost when the session stops right after your answer."
---

## Spec

`build` and `quick` can treat unfinished work as finished in two places. After an `implementer` run, the session closes every checklist item of that run, also an item that the agent reports as not done, so red work reaches the review as closed (B-314). And after the user answers a question about a weaker acceptance criterion, the code that is still to write can end with no review when the session stops first, because the `review` item is already closed (B-346). Both kinds of work stay open until they are really done, the rest of the work goes on, and the user gets one question about an item that the agents cannot finish. Takes B-314 and B-346.

### Acceptance criteria

- AC-01: `build` and `quick` keep an item open, close the other items of that run, and go on with the next group or task, when an `implementer` returns the item as not delivered and at most 2 more tries do not finish it.
- AC-02: `build` and `quick` ask the user one question about an item that is still open, with the failing check and what was tried, after all other work, and a rerun asks that question again and starts no new tries before the answer, when the tries did not finish the item.
- AC-03: `build` and `quick` open the `review` item again at the user's answer, and close it only after a review of the late code, also in a later session, when the answer to a question about a weaker criterion or an unfinished item leaves code to write.

### Amendments

- D-04: The AC tests are stronger, and no AC changes: the check that the user's hint reaches the late code reads only the brief or the code, not the record (F-14), and a new eval case runs AC-01 and the first question of AC-02 from the first `implementer` run (F-15) (no question asked: a stricter test and a missing case; not taken: only the wording tests and a manual check for AC-01)
- D-05: The eval check `tried-again` of `build-unfinished-first` wanted at least 1 more try, but AC-01 says at most 2, so 0 is right too; it now wants at least 1 `implementer` run for the item before the review (no question asked: a wrong AC test, and AC-01 already asks for what the corrected check reads; not taken: make 1 more try a duty, which repeats a search that already ended)

## Route

quick

## Checklist

- [x] AC-01: an undelivered item stays open after at most 2 more tries, and the other work goes on
- [x] AC-02: one question about a still open item after all other work, asked again by a rerun with no new tries
- [x] AC-03: the `review` item opens again at an answer that leaves code to write
- [x] review: lean, the lenses combined, agent instructions, and documentation quality; 15 findings after dedup, 1 more from an eval run (F-16), and 2 from the re-reviews; 2 fix rounds, each with a re-review; 15 fixed, 3 listed (F-12, F-13, F-18)
- [x] verify: `npm run check` exit 0 at 5bcba57 with the waiting docs; `specstral check Q-050` 0 errors; CI on PR #74 green at 5bcba57; evals $32.24 of the $40 cap: q050-red ($2.34), q050-first ($3.16), q050-green ($6.02: `build-unfinished-first` 0.94, its one failed check corrected by D-05, and `build-unfinished-item` 1.00), and on the final text q050-smoke ($20.72): 10 cases, one run each, all at 1.00; the other reached cases skipped: the cap, for the full suite before the release; manual check: the eval runs of `build`, `quick`, and `uat` ran the changed rules on fresh sample projects, and the session read the trace of `build-unfinished-first`: the `implementer` returned the item, the other 3 closed, the review came first, then one question with the failing test and what was tried

## AC tests

- 7e8f77c: node --test test/unfinished-work.test.ts → 11 of 11 failing: `build-rules.md` and `ac-changes.md` hold no rule for an unfinished item; node scripts/eval-suite.ts --out eval-results/q050-red --cap 6 --runs 1 build-unfinished-item → 0.94 ($2.34), failed grader `review-open-before-late-code`: the session opens the `review` item again only after the late code is committed (AC-03); the other graders pass on the old text
- bd97e3b: node scripts/eval-suite.ts --out eval-results/q050-first --cap 7 --runs 1 build-unfinished-first → 0.88 ($3.16; 0.81 with one grader made stricter after the run), 3 failing: the session marked AC-04 as waiting with no `implementer` run, and its question names no failing check
- 30bbfd2: the changed check scored on the kept traces of eval-results/q050-green and q050-first → green: the rules are already built (cf5210d); it passes on q050-green, whose other checks all passed (0.94, $4.51), and fails on q050-first, where no `implementer` got AC-04

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | Medium | high | no | documentation quality, spec/intent | .specstral/architecture/principles.md:29 | doc-missing: the gate table does not name the question about an unfinished item | fixed in the close commit |
| F-02 | Low | medium | no | documentation quality | README.md:114 | doc-wrong: a small quick that the session builds itself has no such tries and no such question | fixed in cf5210d |
| F-03 | Low | high | no | documentation quality | evals/_fixture/ac-change/build.sh:4 | doc-wrong: the header of the fixture script does not name its new user | fixed in cf5210d |
| F-04 | Medium | high | no | agent instructions | plugin/references/build-rules.md:24 | prompt-contradiction: a rerun may do no work on a `verify` item that waits, but the question about it needs that run first | fixed in cf5210d (red: step 1 limits the stop to no unfinished item) |
| F-05 | Medium | high | no | correctness, agent instructions | plugin/references/ac-changes.md:25 | edge-path: no file holds what was tried until the late question, so a session that stops in between cannot ask it | fixed in cf5210d (red: the mark has no `tried:`) |
| F-06 | Medium | high | no | agent instructions, correctness | plugin/references/ac-changes.md:24 | prompt-contradiction: the next `implementer` is not told that the red test of the open item is not its work | fixed in cf5210d (red: no rule for the later briefs) |
| F-07 | Medium | high | no | correctness, agent instructions | plugin/references/ac-changes.md:24 | edge-path: the 2 more tries also fit an open finding or failed check of a fix run, against the round limits | fixed in cf5210d (red: no limit to an item of step 6) |
| F-08 | Medium | high | no | agent instructions | plugin/references/ac-changes.md:23 | prompt-ambiguity: a later session cannot tell whether a full review or a re-review of the late code closes the `review` item (the session read both lines: they differ) | fixed in cf5210d (red: the item names no late code) |
| F-09 | Medium | high | no | agent instructions | plugin/references/ac-changes.md:26 | prompt-ambiguity: no rule puts the hint and the earlier tries in the brief of the next `implementer` (the session checked the brief rules: none does) | fixed in cf5210d (red: no rule for the brief of a new try) |
| F-10 | Medium | high | yes | agent instructions | plugin/references/ac-changes.md:20 | edge-path: after a yes, the mark leaves before the amendment is written, so a session that stops in between loses the answer | fixed in cf5210d (red: the amendment does not come first) |
| F-11 | Low | medium | no | agent instructions | plugin/references/ac-changes.md:24 | prompt-ambiguity: 2 tries per item or per run, when one run leaves several items open | fixed in cf5210d |
| F-12 | Low | medium | no | agent instructions | plugin/references/ac-changes.md:25 | prompt-ambiguity: a stop between the tries starts their count again | listed |
| F-13 | Low | medium | no | agent instructions | plugin/references/build-rules.md:34 | prompt-contradiction: the two lists of allowed spawns do not name `ac-changes.md`; step 6 points to it | listed |
| F-14 | Low | high | no | test quality | evals/build-unfinished-item/case.yaml:51 | tautological-assertion: the hint check passes on the record alone | fixed in bd97e3b |
| F-15 | Low | medium | no | test quality | evals/build-unfinished-item/case.yaml:37 | missing-ac-test: no eval case runs AC-01 or the first question of AC-02 | fixed in bd97e3b |
| F-16 | Medium | high | no | test quality | plugin/references/build-rules.md:29 | edge-path: the session can judge an item impossible by itself, mark it, and ask, with no `implementer` run and no failing check (seen in the first run of `build-unfinished-first`) | fixed in cf5210d (red: step 6 does not name an item that looks impossible) |
| F-17 | Medium | high | no | correctness | plugin/references/ac-changes.md:24 | edge-path: the late code of an unfinished item is its first code, but only 1 `combined` reviewer reads it, so a lens that its files need is missed (the session checked the `- Rounds:` line of `review.md`: it is for fixes of reviewed code) | fixed in 5bcba57 (red: no sentence gives late code a first review) |
| F-18 | Medium | medium | yes | correctness | plugin/references/ac-changes.md:24 | edge-path: the late code of a waiting change gets only a re-review, also when it is the first code of its AC, so a lens that its files need can be missed (the contract of Q-047) | listed |

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | The question about an unfinished item comes after all other work, the review included, and nothing is pushed while its check fails. | It is the rule for a weaker criterion (Q-047): the user answers once, with the facts, and CI sees only green heads. | Stop and ask at once: the rest of the work waits for the user. |
| D-02 | The 2 more tries come right after the run that left the item open, before the next group or task. | Later work can build on the item. | All tries at the end: a later task builds on red code. |
| D-03 | The question offers: try again with a hint from the user, change the criterion, or leave the item open and end. | Each answer has a clear next step, and no answer closes red work. | Close the item with a blocker for `uat` or `release`: unfinished work then counts as done. |

## Learnings

- An eval case that starts at the late question passed almost completely on the old rules; only a case that starts at the first agent run showed that the session skips the agent for an item that looks impossible.
