---
id: Q-041
title: no CI run for a close commit
type: feature
rigor: lean
status: released
spec_hash: 37402afa7d784eb67fdb3181844dcde2bca16c3cbcf17e7468f5d44ddcc19aff
ac_test_commits:
  - 07add8ab5354b164243afbb427d86afc91301a96 ab4b9684a237
  - 653b058a5b9e73c4ede5c49646044647b95d081f 7b521dee00f7
  - 8d556b693a5578d4f0ddb816c5168e083cad1994 37402afa7d78
changelog:
  - "Changed: `build`, `quick`, and `uat` start no CI run for a close commit that changes only `.specstral/` files after CI passed, and `release` waits for no such run."
---

## Spec

Each unit ends with a close commit that changes only the unit record and other `.specstral/` files, and its push starts a full CI run on code that CI passed a moment before (in this repo about 6 minutes per unit). `build`, `quick`, and `uat` put the skip marker `[skip ci]` in the body of the close commit, so that GitHub starts no run for it, but only when that is safe: CI passed on the code, and the commit changes nothing else. `release` must then not wait for a run that never comes, and the marker must never reach a commit that needs CI: the release commit, or the merge on the default branch. In this repo, the eval reach map (`evals/reach-map.json`) always goes in the close commit today, which keeps CI running there; it moves to an earlier work commit when one still follows the eval run.

### Acceptance criteria

- AC-01: The close commit of `build`, `quick`, or `uat` has the line `[skip ci]` in its message body, when it changes only `.specstral/` files and CI passed on the last commit before it that has no skip marker.
- AC-02: The close commit has no skip marker, when it changes a file outside `.specstral/`, or when CI did not pass on that earlier commit (red, no result, no CI, or no remote).
- AC-03: `release` makes the release commit with no CI wait before it, when the head of the unit branch has the skip marker and the default branch has no new commit; with a new commit there, it waits for CI on the merged head as before.
- AC-04: CI runs on the release commit and on the default branch after the merge, when the unit branch holds an older commit with the skip marker: no other commit message, PR title, or PR body that a command writes holds the marker.
- AC-05: In this repo, the changed `evals/reach-map.json` goes in the next work commit before the push that starts the CI run, when one follows the eval run; else it goes in the close commit, which then has no skip marker.

### Amendments

- D-10: The AC tests are stronger (F-06 to F-08, F-15 to F-18): the `gh` stand-in gives a CI run only to the head of a push, the release cases count each way to look at CI, three new cases cover a close of `build`, a close commit with a file outside `.specstral/`, and a `uat` with no blocker, and a free test covers the PR text of a combined release. The ACs do not change. The case `uat-close-ci-red` stays as it is (F-19).
- D-11: The marker cases take a later record commit with the marker as right, their sample project has one Node version (F-22), and the two `uat` cases with green CI check that the session looked at CI before the marker (F-21). The ACs do not change.

## Route

quick

## Checklist

- [x] AC-01: the close commit has the marker when only `.specstral/` files change and CI passed
- [x] AC-02: the close commit has no marker in each other case
- [x] AC-03: `release` waits for no CI run on a skipped head with nothing new on the default branch
- [x] AC-04: no other commit message, PR title, or PR body holds the marker; the look at CI on `main` after the release merge is a manual action (D-04)
- [x] AC-05: the reach map goes in a work commit before the push when one follows the eval run
- [x] review: the lenses combined, agent instructions, and documentation quality (each with a second reviewer for the files that the first did not read, but for combined), 19 findings; then 2 fix rounds and 2 approved changes of the AC tests, each with a re-review (2 more findings; the eval runs showed 1 more, F-22): 20 fixed, 1 rejected (F-01), 1 listed (F-19). No security lens: the diff touches no sensitive path
- [x] verify: `npm run check` exit 0 at 8d556b6 with the waiting docs (1,485 tests, prompt lint 0 errors, no old cap raised, `skip-marker.md` 673 of 700 tokens); `specstral check Q-041` 0 errors; evals $38.02 of $40, one run each on the final state: the 8 marker cases (q041-final, q041-final2) at 1.00, where 2 runs stopped at a login error and ran again; 31 older cases at 0314860 (q041-smoke, q041-smoke2) at 0.94 to 1.00, with 7 failed graders that Q-041 did not cause: `safe-local-delete` and `changelog-section` (false fails, B-320), `no-record-change-left` of uat-bug (B-178), and `no-cd-client-git` and `no-client-remote-read` of 2 workspace cases (also failed in v0.27.0-full); the other reached cases (about 50, build-strict and most workspace cases among them) skipped: the cap, for the full suite before the release; manual check: the eval runs of `quick`, `build`, `uat`, and `release` ran each changed path on a fresh sample project; PR #62 CI: every check passed at 8d556b6, although the older commit 842b60a has the marker (D-04)

## AC tests

- 07add8a: npm test → 11 failing: no plugin file that `build`, `quick`, `uat`, or `release` reads holds the marker rule (AC-01 to AC-04), and the eval driver prints no commit rule for the reach map (AC-05). Evals, `eval-results/q041-red`, $3.97: `quick-close-ci` 0.86 and `uat-close-ci` 0.83 fail `close-commit-has-marker` (AC-01). Green before the code: `uat-close-ci-red` (AC-02, the marker is absent), `release-skipped-head-moved` (AC-03, the wait stays), and `release-skipped-head` (AC-03: in 4 of 4 runs the release did not wait after `Already up to date`)
- 653b058: npm test → green: the code of 3bb507c and ff10382 is already there, and D-10 changes no AC (1485 of 1485 pass)
- 8d556b6: npm test → green: the code is already there, and D-11 changes no AC (1485 of 1485 pass)

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | Low | high | no | security | evals/_fixture/skip-marker/ci.yml:12 | mutable-action-tag: two action steps use a tag and not a commit (found by Semgrep Guardian) | rejected: the workflow is a part of the invented sample project, whose remote is a local folder, so GitHub never runs it |
| F-02 | High | high | no | agent instructions, spec/intent | plugin/skills/uat/SKILL.md:25 | ac-not-met: a `uat` with no blocker, no fix, and no unrecorded check has no reason to read `build-rules.md`, so its close commit gets no marker (two reviewers, trigger traced) | fixed in ff10382 |
| F-03 | Medium | high | no | spec/intent, agent instructions | plugin/references/build-rules.md:12 | ac-not-met: the ban on the marker in other commit messages is read after those commits, and never reaches the agents that make them | fixed in ff10382 |
| F-04 | Medium | high | no | correctness | plugin/references/skip-marker.md:12 | prompt-contradiction: with a stop commit between the green run and the close, two lines name a different earlier commit (trigger traced) | fixed in ff10382 |
| F-05 | Medium | high | no | correctness, agent instructions | plugin/references/skip-marker.md:11 | prompt-ambiguity: in workspace mode, the green CI of the client repo can put a marker on the root close commit (trigger traced) | fixed in ff10382 |
| F-06 | Medium | high | no | test quality | test/skip-marker.test.ts:87 | missing-ac-test: no eval case has a close commit with a file outside `.specstral/`, a close of `build` with green CI, or a `uat` with no blocker, and no test covers the PR text of a combined release | fixed in 653b058 |
| F-07 | Medium | high | no | agent instructions | scripts/eval-tools/gh/cli.ts:315 | eval-false-pass: the stand-in shows a passed run on a commit that was never the head of a push, so a marker set before any CI run still passes | fixed in 653b058 |
| F-08 | Medium | high | no | agent instructions | evals/release-skipped-head-moved/case.yaml:25 | eval-false-pass: the CI-wait graders of the two release cases miss a wait through `gh pr view --json statusCheckRollup`, and take any `gh run list` as a wait on the merged head | fixed in 653b058 |
| F-09 | Low | medium | no | agent instructions | plugin/references/release-order.md:44 | prompt-contradiction: after a cut, the line orders a CI wait after the push of step 1 with no exception | fixed in ff10382 |
| F-10 | Low | low | no | agent instructions | plugin/references/skip-marker.md:13 | prompt-ambiguity: "passed" is not mapped to the values that `gh run list` prints | fixed in ff10382 |
| F-11 | Low | medium | no | correctness | plugin/references/skip-marker.md:17 | edge-path: only `[skip ci]` is banned, not GitHub's other skip strings | fixed in ff10382 |
| F-12 | Low | medium | no | spec/intent | plugin/skills/uat/SKILL.md:76 | plan-drift: the item still asks for green CI, with no exception for a skipped head | fixed in ff10382 |
| F-13 | Low | high | no | documentation quality | .specstral/testing.md:75 | doc-missing: the line says that CI runs once per PR head, also for a skipped one | fixed in 5dd19e9 |
| F-14 | Low | high | yes | documentation quality | .specstral/architecture/evals.md:15 | doc-wrong: `run list` of the stand-in lists the runs of a run key; this quick changes the line | fixed in 5dd19e9 |
| F-15 | Low | medium | no | test quality | evals/quick-close-ci/case.yaml:23 | missing-ac-test: no grader checks that the session looked at CI before it wrote the marker | fixed in 653b058 |
| F-16 | Low | high | no | documentation quality | evals/release-skipped-head/case.yaml:17 | doc-wrong: the comment says that the release commit is on the unit branch, and the grader does not check that (also in `-moved`) | fixed in 653b058 |
| F-17 | Low | high | no | documentation quality | test/eval-gh-runs.test.ts:13 | doc-wrong: the header says that each push gets a run, and the stand-in adds runs only at a `gh` call | fixed in 653b058 |
| F-18 | Low | medium | no | documentation quality | evals/quick-close-ci/scaffold.sh:4 | doc-wrong: the comment on the scripted answers fits only the `ask` tool | fixed in 653b058 |
| F-19 | Low | medium | no | agent instructions | evals/uat-close-ci-red/case.yaml:28 | eval-steering: the fixture already tells the session that CI is red, so the case does not prove the look-up of the rule | listed: the user keeps the case as it is (D-10) |
| F-20 | Medium | high | no | correctness | plugin/references/build-rules.md:12 | regression: the fix of F-03 dropped "before the PR text", so a run that resumes at `verify` can write a skip string in the PR body before it reads the ban | fixed in 0314860 |
| F-21 | Medium | high | no | test quality | evals/uat-close-ci-no-blocker/case.yaml:23 | missing-ac-test: no `uat` case fails when the session writes the marker with no look at CI, and `testing.md` says that they check it | fixed in 8d556b6 |
| F-22 | Medium | high | no | test quality | evals/quick-close-ci/case.yaml:37 | eval-false-fail: `no-marker-before-close` fails when a second commit corrects the record after the close, which rightly has the marker too (2 of 8 runs at 653b058); the sample CI on Node 22 against Node 24 in `architecture.md` causes that commit, and the rule does not name it | fixed in 0314860 (the rule) and 8d556b6 (the cases) |

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | The marker stands on its own line in the message body, never in the subject. | A merge message can copy commit subjects (git's `merge.log` setting), and a marker there would skip CI on the default branch. | The marker at the end of the subject. |
| D-02 | The marker is kept out of the PR title and body too. | In this repo GitHub writes both into the merge commit (`merge_commit_message: PR_BODY`, read 2026-12-24), so a marker there would skip CI on `main`. | Only commit messages. |
| D-03 | The acceptance commit of a `uat` with no fix gets the marker too, right after a skipped close commit of `build`. | No code changed since the CI run that passed. The user's choice. | Only a CI pass on the commit directly before it counts: one more CI run per milestone. |
| D-04 | The test of an older skipped commit is public proof plus this repo: the approval commit of this quick has the marker, its PR shows CI on a later head, and its release merge shows CI on `main`. The close adds a manual action for that last look. | GitHub's docs: a marker applies only to the runs of its own commit (docs.github.com, "Skipping workflow runs", read 2026-12-24). In 8 merges of 4 public repos from 2026-12-20 to 2026-12-23, the merged head had `[skip ci]` and the push runs on the merge commit passed. The user's choice. | Public proof only; a private test repository. |
| D-05 | The reach map gets no commit of its own: with no work commit after the eval run, it stays in the close commit, and CI runs for it. | No extra commit in the history (as in Q-040). The user's choice, which narrows the input "commit it before the CI run". | A commit of its own before the push, so that the close commit stays skippable. |
| D-06 | `release` trusts the marker on the head and does not look for an earlier CI pass. | A wait on a skipped head never ends, and the release commit runs CI on the same code before the merge. | A check of the CI result of the commit before it. |
| D-07 | The marker rule is in a reference file of its own, `plugin/references/skip-marker.md`, which `build-rules.md` names as a part for a project with a remote. | The size checks of M-038 and M-039 leave 5 to 46 tokens in `build`, `quick`, and `uat`, and a project with no remote does not need the rule. | The rule in `build-rules.md`, with other rules cut or the checks changed. |
| D-08 | The eval driver prints the commit rule of the reach map each time it updates the map, and the AC-05 test reads that output. | The session sees the rule when the map changes. A test that reads `eval-reach.md` would fail in CI, because that file waits for the close commit (Q-040). | A test on the text of `eval-reach.md`. |
| D-09 | The AC-test commit never holds the reach map: the first commit that can take it is the code commit. | `evals/**` is a test path, so the tamper check would refuse each later change of the map. | The map in the AC-test commit, when the red run changed it. |

## Learnings

- A mistake in the sample project of an eval case (its CI on Node 22, its stack on Node 24) makes a session write one more note and one more commit: check that the files of a new state agree with each other.
- A stand-in must follow the event, not only the state: the `gh` stand-in gave each commit a CI run, though GitHub gives one only to the head of a push, so the wrong order of the steps passed.
- When words are cut to make room for a new rule, read each cut line again as an order: the cut of F-09 turned a description into a command.
