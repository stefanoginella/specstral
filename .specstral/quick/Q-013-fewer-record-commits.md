---
id: Q-013
title: fewer record commits
type: feature
rigor: lean
status: building
spec_hash: 740b6bc4fe4a1213da373e455a529533d1e7cd11e02f9f2f573e5ba2ad384f42
ac_test_commits:
  - 53056934c86f521bb6d80fb9868ba6c7e0aff114 293dd06b722f
  - 650ef3b685da18bf3aff757cb55f6467abd49108 cd3798a320d0
---

## Spec

Units make too many commits that hold only record lines. In this repo, 41% of the commits of a milestone or a quick change only `.specstral/` files (M-024: 16 of 31); in a sample user project, 25% (one milestone: 23 of 62, 15 of them `docs: record …`). The cause is a habit, not a rule: `architecture/git.md` `## Commits` sets the cadence of the code commits only, so a session commits the record after each task, AC, fix, or test commit. The record changes are the unit's record file, the lines that `specstral set` writes, and the unit's `roadmap.md` rows; the unit's own work in `.specstral/` (a mockup, a research file) is work. Instead, a record change goes in the commit of the work that it records: the checklist tick of T-01 in the T-01 commit, a finding row in its fix commit. A line that names a commit hash cannot be in that commit, so it goes in the next commit of the unit (the `## AC tests` line in the first code commit, a `fixed in <hash>` result in the next fix or the close). When an agent makes the code commits (`strict`), the session's record changes wait and go in one commit per checkpoint. The code commits keep their cadence: one per task, AC, or slice, and one per fix with its reproduction test.

### Acceptance criteria

- AC-01: A `lean` `build`, `quick`, or `uat` run makes a commit of only record changes only for the define or a gate-3 approval, a stop at a blocker, or the close, and each code commit that the session makes holds the record change of the work that it commits, when the unit has two or more ACs.
- AC-02: A `strict` run makes at most one commit that changes only `.specstral/` files per checkpoint (the AC-test record, the end of the implementation, the end of a review or fix round, a stop at a blocker, the close), when the unit has two or more tasks.
- AC-03: The working tree holds no record change when a `build`, `quick`, or `uat` run ends, at its close or at a stop at a blocker.

### Amendments

- D-01: The AC-03 tests also read the uncommitted `.specstral/` files after each git write, and accept only a later commit that stages `.specstral/`; the commit listing labels a merge or an empty commit `other` (F-09, F-12). The AC-02 test stays green on the old prompts, with its reason (F-08), and the one-record-only test stays (F-11).
- D-02: AC-01 names a gate-3 approval and only the session's own code commits, and the goal defines the record changes (F-06, F-15); the AC-03 trace grader accepts any later commit, and the listing grader checks what it staged (F-14).

## Route

quick

## Checklist

- [x] AC-01: a lean build, quick, or uat commits the record with its work
- [x] AC-02: a strict run commits the record once per checkpoint
- [x] AC-03: no record change is left when a run ends
- [ ] review
- [ ] verify

## AC tests

- 5305693: node scripts/eval-suite.ts --out evals/results/q013-red --runs 1 build-lean uat-bug build-strict → build-lean 0.87 (one-record-only-commit, code-commits-carry-record, code-commit-with-record) and uat-bug 0.85 (code-commits-carry-record, code-commit-with-record, no-record-change-left) red; build-strict 1.00, green: its run already made one record commit, at the end (AC-02)



## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | Medium | high | no | agent instructions | plugin/references/build-rules.md:41 | prompt-contradiction: the rule made the `.specstral/` work commits of a design or spike unit record-only commits | fixed in 9c26af1 |
| F-02 | Medium | high | no | agent instructions | plugin/agents/test-writer.md:21 | prompt-contradiction: the staging line left no way to stage the runner files of a harness commit | fixed in 9c26af1 |
| F-03 | Medium | high | yes | agent instructions | plugin/skills/uat/SKILL.md:42 | prompt-contradiction: the uat small change commits the approved spec mid-run, which the rule did not allow | fixed in 9c26af1 |
| F-04 | Medium | medium | no | agent instructions | plugin/references/build-rules.md:41 | prompt-ambiguity: a `lean` implementer's commits left the session's ticks with no commit | fixed in 9c26af1 |
| F-05 | Low | medium | no | agent instructions | plugin/references/build-rules.md:41 | prompt-ambiguity: a fixed finding row was both "with its fix" and "a line that names a commit" | fixed in 9c26af1 |
| F-06 | Medium | medium | yes | spec/intent | plugin/skills/uat/SKILL.md:42 | ac-not-met: the uat small-change spec commit breaks AC-01 (F-03) | blocker |
| F-07 | Medium | medium | no | spec/intent | plugin/references/build-rules.md:41 | ac-not-met: checkpoint commits in a `lean` workspace unit break AC-01 | fixed in 9c26af1 |
| F-08 | Medium | high | no | test quality | evals/build-strict/case.yaml:105 | missing-ac-test: the AC-02 grader was green before the change and does not count commits per checkpoint | accepted: the old prompts already made one record commit in this fixture; the grader still catches a record commit between task commits (D-01) |
| F-09 | Medium | medium | no | test quality | evals/build-lean/case.yaml:119 | shape-only-assertion: the AC-03 grader passes on any later commit, also one that stages only code | blocker |
| F-10 | Medium | medium | no | test quality | evals/build-lean/case.yaml:102 | missing-ac-test: no quick case grades AC-01 or AC-03 | rejected: a quick runs the same build-rules contract that build-lean grades, and quick-small-fix has one AC, outside the condition of AC-01 |
| F-11 | Low | low | no | test quality | evals/uat-bug/case.yaml:87 | test-bloat: a stop at a blocker plus the close fails the grader, though AC-01 allows both | rejected: the scripted answers of these cases lead to no blocker stop (D-01) |
| F-12 | Low | medium | no | correctness | evals/_fixture/commit-listing/eval-pre-commit:17 | edge-path: a merge or an empty commit lists as record-only | blocker |
| F-13 | Low | low | no | simplicity | plugin/agents/implementer.md:38 | scope-creep: the staging line is not in the spec | rejected: the reviewer calls it needed; without it an agent's `git add -A` sweeps the waiting record into a code commit |
| F-14 | Medium | high | no | correctness | evals/build-lean/case.yaml:121 | wrong-result: the AC-03 trace grader fails a run that stages `.specstral/` and commits it in two Bash calls | blocker |
| F-15 | Medium | medium | no | spec/intent | plugin/references/build-rules.md:41 | ac-not-met: the rule's lean implementer, workspace, and `.specstral/` work cases depart from the AC-01 text | blocker |
