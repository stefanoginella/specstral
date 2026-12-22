---
id: Q-040
title: fewer commits
type: feature
rigor: lean
status: defined
spec_hash: 1c2a919e1c75aa110b8c0d726f6d0744c2a3bef43706f873c1cf8650bd6d7e09
---

## Spec

A unit makes too many commits, and many of them follow each other as `docs` or `fix` commits (B-278). Since 2026-12-04, about 1 in 3 commits of this repo and of a second project changes only `.specstral/` files, and more than 1 in 5 is a fix. The rules cause it: a `strict` unit commits its record after the AC tests, after the code, and after each review round; the project docs in `.specstral/` get commits of their own; and a fix round makes one commit per finding (Q-039: 29 of 55 commits). Instead, a unit makes one commit per step: the approved spec, the AC tests, the code, each fix round, and the close. A long history is hard to read, and each commit that changes `.specstral/` makes the ID scan of `specstral new` slower. In this repo, the update of the eval reach map goes in the close commit too (`architecture/eval-reach.md`).

### Acceptance criteria

- AC-01: A `build`, `quick`, or `uat` run makes a commit that changes only `.specstral/` files only at the approval before the build, at a stop that waits for the user, and at the close, when it builds or fixes a `feature` or `guard` unit at either rigor. (supersedes Q-013.AC-01) (supersedes Q-013.AC-02)
- AC-02: A fix round makes one commit that holds all its fixes with their tests and user docs, and whose message names each finding, failed check, or bug that it fixes, when a review, a failed check, red CI, or `uat` gives the round something to fix.
- AC-03: One commit holds the code, unit tests, and user docs of all the ACs that one agent run builds, and its message names each of these ACs, when a `lean` unit has two or more ACs.

## Route

quick

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | A `lean` unit makes one code commit per agent run, not one per AC. | One agent builds all the ACs in one run, the review reads the whole diff, and the commit message names each AC. | One commit per AC: easier to revert one AC, but 1 to 4 more commits per unit. |
| D-02 | A `strict` unit keeps one code commit per AC or task. | Each one has its own agent run and its own check. | One commit for all: the session would have to commit the code of its agents. |
| D-03 | An approval in the middle of a run gets no commit of its own: the changed spec goes in the next work commit. | It follows the commit of the stop that asked the question, so two `docs` commits stand next to each other. | Keep its own commit. |
| D-04 | No automatic check of record-only commits. | The rules asked for these commits: in the second project, the `strict` units made all 89 of them, and the `lean` units none. A warning would also come after the commit, which is never rewritten. | A `specstral check` warning, or a refusal in the `commit-msg` hook. |
| D-05 | The close keeps its own commit. | The results of verify and CI come after the last work commit. | The close in the last work commit. |
