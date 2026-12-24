---
id: Q-041
title: no CI run for a close commit
type: feature
rigor: lean
status: building
spec_hash: ab4b9684a23713ec4418f6bfe77bdb0beac2e0a4c081104690f636f2115b2964
ac_test_commits:
  - 07add8ab5354b164243afbb427d86afc91301a96 ab4b9684a237
---

## Spec

Each unit ends with a close commit that changes only the unit record and other `.specstral/` files, and its push starts a full CI run on code that CI passed a moment before (in this repo about 6 minutes per unit). `build`, `quick`, and `uat` put the skip marker `[skip ci]` in the body of the close commit, so that GitHub starts no run for it, but only when that is safe: CI passed on the code, and the commit changes nothing else. `release` must then not wait for a run that never comes, and the marker must never reach a commit that needs CI: the release commit, or the merge on the default branch. In this repo, the eval reach map (`evals/reach-map.json`) always goes in the close commit today, which keeps CI running there; it moves to an earlier work commit when one still follows the eval run.

### Acceptance criteria

- AC-01: The close commit of `build`, `quick`, or `uat` has the line `[skip ci]` in its message body, when it changes only `.specstral/` files and CI passed on the last commit before it that has no skip marker.
- AC-02: The close commit has no skip marker, when it changes a file outside `.specstral/`, or when CI did not pass on that earlier commit (red, no result, no CI, or no remote).
- AC-03: `release` makes the release commit with no CI wait before it, when the head of the unit branch has the skip marker and the default branch has no new commit; with a new commit there, it waits for CI on the merged head as before.
- AC-04: CI runs on the release commit and on the default branch after the merge, when the unit branch holds an older commit with the skip marker: no other commit message, PR title, or PR body that a command writes holds the marker.
- AC-05: In this repo, the changed `evals/reach-map.json` goes in the next work commit before the push that starts the CI run, when one follows the eval run; else it goes in the close commit, which then has no skip marker.

## Route

quick

## Checklist

- [ ] AC-01: the close commit has the marker when only `.specstral/` files change and CI passed
- [ ] AC-02: the close commit has no marker in each other case
- [ ] AC-03: `release` waits for no CI run on a skipped head with nothing new on the default branch
- [ ] AC-04: no other commit message, PR title, or PR body holds the marker
- [ ] AC-05: the reach map goes in a work commit before the push when one follows the eval run
- [ ] review
- [ ] verify

## AC tests

- 07add8a: npm test → 11 failing: no plugin file that `build`, `quick`, `uat`, or `release` reads holds the marker rule (AC-01 to AC-04), and the eval driver prints no commit rule for the reach map (AC-05). Evals, `eval-results/q041-red`, $3.97: `quick-close-ci` 0.86 and `uat-close-ci` 0.83 fail `close-commit-has-marker` (AC-01). Green before the code: `uat-close-ci-red` (AC-02, the marker is absent), `release-skipped-head-moved` (AC-03, the wait stays), and `release-skipped-head` (AC-03: in 4 of 4 runs the release did not wait after `Already up to date`)

## Blockers

- Gate 3: change the approved AC tests as proposed in `.specstral/.local/tmp/q041-ac-fix.patch` (F-06 to F-08, F-15 to F-18), with or without the part for F-19?

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | Low | high | no | security | evals/_fixture/skip-marker/ci.yml:12 | mutable-action-tag: two action steps use a tag and not a commit (found by Semgrep Guardian) | rejected: the workflow is a part of the invented sample project, whose remote is a local folder, so GitHub never runs it |
| F-02 | High | high | no | agent instructions, spec/intent | plugin/skills/uat/SKILL.md:25 | ac-not-met: a `uat` with no blocker, no fix, and no unrecorded check has no reason to read `build-rules.md`, so its close commit gets no marker (two reviewers, trigger traced) | fixed in ff10382 |
| F-03 | Medium | high | no | spec/intent, agent instructions | plugin/references/build-rules.md:12 | ac-not-met: the ban on the marker in other commit messages is read after those commits, and never reaches the agents that make them | fixed in ff10382 |
| F-04 | Medium | high | no | correctness | plugin/references/skip-marker.md:12 | prompt-contradiction: with a stop commit between the green run and the close, two lines name a different earlier commit (trigger traced) | fixed in ff10382 |
| F-05 | Medium | high | no | correctness, agent instructions | plugin/references/skip-marker.md:11 | prompt-ambiguity: in workspace mode, the green CI of the client repo can put a marker on the root close commit (trigger traced) | fixed in ff10382 |
| F-06 | Medium | high | no | test quality | test/skip-marker.test.ts:87 | missing-ac-test: no eval case has a close commit with a file outside `.specstral/`, a close of `build` with green CI, or a `uat` with no blocker, and no test covers the PR text of a combined release | open |
| F-07 | Medium | high | no | agent instructions | scripts/eval-tools/gh/cli.ts:315 | eval-false-pass: the stand-in shows a passed run on a commit that was never the head of a push, so a marker set before any CI run still passes | open |
| F-08 | Medium | high | no | agent instructions | evals/release-skipped-head-moved/case.yaml:25 | eval-false-pass: the CI-wait graders of the two release cases miss a wait through `gh pr view --json statusCheckRollup`, and take any `gh run list` as a wait on the merged head | open |
| F-09 | Low | medium | no | agent instructions | plugin/references/release-order.md:44 | prompt-contradiction: after a cut, the line orders a CI wait after the push of step 1 with no exception | fixed in ff10382 |
| F-10 | Low | low | no | agent instructions | plugin/references/skip-marker.md:13 | prompt-ambiguity: "passed" is not mapped to the values that `gh run list` prints | fixed in ff10382 |
| F-11 | Low | medium | no | correctness | plugin/references/skip-marker.md:17 | edge-path: only `[skip ci]` is banned, not GitHub's other skip strings | fixed in ff10382 |
| F-12 | Low | medium | no | spec/intent | plugin/skills/uat/SKILL.md:76 | plan-drift: the item still asks for green CI, with no exception for a skipped head | fixed in ff10382 |
| F-13 | Low | high | no | documentation quality | .specstral/testing.md:75 | doc-missing: the line says that CI runs once per PR head, also for a skipped one | fixed in the close commit |
| F-14 | Low | high | yes | documentation quality | .specstral/architecture/evals.md:15 | doc-wrong: `run list` of the stand-in lists the runs of a run key; this quick changes the line | fixed in the close commit |
| F-15 | Low | medium | no | test quality | evals/quick-close-ci/case.yaml:23 | missing-ac-test: no grader checks that the session looked at CI before it wrote the marker | open |
| F-16 | Low | high | no | documentation quality | evals/release-skipped-head/case.yaml:17 | doc-wrong: the comment says that the release commit is on the unit branch, and the grader does not check that (also in `-moved`) | open |
| F-17 | Low | high | no | documentation quality | test/eval-gh-runs.test.ts:13 | doc-wrong: the header says that each push gets a run, and the stand-in adds runs only at a `gh` call | open |
| F-18 | Low | medium | no | documentation quality | evals/quick-close-ci/scaffold.sh:4 | doc-wrong: the comment on the scripted answers fits only the `ask` tool | open |
| F-19 | Low | medium | no | agent instructions | evals/uat-close-ci-red/case.yaml:28 | eval-steering: the fixture already tells the session that CI is red, so the case does not prove the look-up of the rule | open |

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
