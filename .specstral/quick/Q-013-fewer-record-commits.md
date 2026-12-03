---
id: Q-013
title: fewer record commits
type: feature
rigor: lean
status: building
spec_hash: 293dd06b722f44780411714a914c679d917963444d386af494472e0a860e6846
ac_test_commits:
  - 53056934c86f521bb6d80fb9868ba6c7e0aff114 293dd06b722f
---

## Spec

Units make too many commits that hold only record lines. In this repo, 41% of the commits of a milestone or a quick change only `.specstral/` files (M-024: 16 of 31); in a sample user project, 25% (one milestone: 23 of 62, 15 of them `docs: record …`). The cause is a habit, not a rule: `architecture/git.md` `## Commits` sets the cadence of the code commits only, so a session commits the record after each task, AC, fix, or test commit. Instead, a record change goes in the commit of the work that it records: the checklist tick of T-01 in the T-01 commit, a finding row in its fix commit. A line that names a commit hash cannot be in that commit, so it goes in the next commit of the unit (the `## AC tests` line in the first code commit, a `fixed in <hash>` result in the next fix or the close). When an agent makes the code commits (`strict`), the session's record changes wait and go in one commit per checkpoint. The code commits keep their cadence: one per task, AC, or slice, and one per fix with its reproduction test.

### Acceptance criteria

- AC-01: A `lean` `build`, `quick`, or `uat` run makes a commit that changes only `.specstral/` files only for the define, a stop at a blocker, or the close, and each of its code commits holds the record change of the work that it commits, when the unit has two or more ACs.
- AC-02: A `strict` run makes at most one commit that changes only `.specstral/` files per checkpoint (the AC-test record, the end of the implementation, the end of a review or fix round, a stop at a blocker, the close), when the unit has two or more tasks.
- AC-03: The working tree holds no record change when a `build`, `quick`, or `uat` run ends, at its close or at a stop at a blocker.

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
