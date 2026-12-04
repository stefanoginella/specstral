---
id: Q-018
title: worktree per variant
type: feature
rigor: lean
status: building
spec_hash: 3d1d8c4fa4baa3592ca4e05542c922d0de5ff991522592fb1264c9a268e39d40
ac_test_commits:
  - fcbb99d93f92b7788fb3baa766d3a704a6827e79 3d1d8c4fa4ba
---

## Spec

The verifier, the reviewer's mutation run, the checker, and the test writer patch code, run the tests, and put the file back with `git checkout -- <file>` (or `git restore`) in their temporary worktree. Such a command matches a user's ask rule such as `Bash(git checkout -- *)`, and an unattended build then stops on a prompt. These agents now run each variant of the code that they test (patched or not) in its own fresh temporary worktree, never put a file back in place, and remove each worktree at the end. The test writer, which works in the project tree, tries a code change only in such a worktree. B-092.

### Acceptance criteria

- AC-01: No `git checkout -- <file>`, `git restore`, `git stash`, or `git reset --hard` runs in an agent's worktree, when a verifier, a reviewer's mutation run, the checker, or the test writer tests a patched and an unpatched variant of the code.
- AC-02: The project holds no temporary worktree (`git worktree list` names only the project itself), when the command that spawned those agents ends.

## Route

quick

## Checklist

- [x] AC-01: the verifier, reviewer, checker, and test writer run each code variant in its own worktree and never put a file back (the `- Variants:` line, prompt lint rule `variants`)
- [x] AC-02: each worktree is removed before the agent returns (the same line)
- [ ] review
- [ ] verify

## AC tests

- 1d0b7d7: node scripts/eval-suite.ts --out evals/results/q018-red --cap 25 --runs 1 --lanes 4 --tag smoke build-strict quick-strict review-panel review-lean-verifier → green: no agent of these cases tests a patched variant, so no revert and no left worktree showed (review-lean-verifier 0.90 on `high-fixed-or-cited`, an M-006 grader); $19.08
- fcbb99d: node scripts/eval-suite.ts --out evals/results/q018-red2 --cap 6 --runs 2 --lanes 2 --tag smoke review-verifier-variants → 0.86 ×2, `worktree-added` red: r1's verifier ran both variants in one `git archive` copy, patched in place by `sed`; r2's ran no code; no `git checkout --` in either run; $2.20
