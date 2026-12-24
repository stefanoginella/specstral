---
id: Q-041
title: no CI run for a close commit
type: feature
rigor: lean
status: defined
spec_hash: ab4b9684a23713ec4418f6bfe77bdb0beac2e0a4c081104690f636f2115b2964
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

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | The marker stands on its own line in the message body, never in the subject. | A merge message can copy commit subjects (git's `merge.log` setting), and a marker there would skip CI on the default branch. | The marker at the end of the subject. |
| D-02 | The marker is kept out of the PR title and body too. | In this repo GitHub writes both into the merge commit (`merge_commit_message: PR_BODY`, read 2026-12-24), so a marker there would skip CI on `main`. | Only commit messages. |
| D-03 | The acceptance commit of a `uat` with no fix gets the marker too, right after a skipped close commit of `build`. | No code changed since the CI run that passed. The user's choice. | Only a CI pass on the commit directly before it counts: one more CI run per milestone. |
| D-04 | The test of an older skipped commit is public proof plus this repo: the approval commit of this quick has the marker, its PR shows CI on a later head, and its release merge shows CI on `main`. The close adds a manual action for that last look. | GitHub's docs: a marker applies only to the runs of its own commit (docs.github.com, "Skipping workflow runs", read 2026-12-24). In 8 merges of 4 public repos from 2026-12-20 to 2026-12-23, the merged head had `[skip ci]` and the push runs on the merge commit passed. The user's choice. | Public proof only; a private test repository. |
| D-05 | The reach map gets no commit of its own: with no work commit after the eval run, it stays in the close commit, and CI runs for it. | No extra commit in the history (as in Q-040). The user's choice, which narrows the input "commit it before the CI run". | A commit of its own before the push, so that the close commit stays skippable. |
| D-06 | `release` trusts the marker on the head and does not look for an earlier CI pass. | A wait on a skipped head never ends, and the release commit runs CI on the same code before the merge. | A check of the CI result of the commit before it. |
