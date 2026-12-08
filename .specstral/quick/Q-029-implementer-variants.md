---
id: Q-029
title: implementer variants
type: feature
rigor: lean
status: building
spec_hash: edb3c7ec6efe5e8baf5d81d0fe36bdf7682c26d00b3abeaa83bfe5f716a77c18
ac_test_commits:
  - 64370a118ea4c6e531b051c054704da5c89c5316 edb3c7ec6efe
---

## Spec

The implementer agent tries a probe (a code change that should turn a test red, or an approach it then drops) in the project tree and puts the files back with `git checkout -- <file>` or `git stash`. Such a command matches a user's ask rule such as `Bash(git checkout -- *)`, and an unattended `build` or `quick` stops on a prompt; two real build sessions stopped this way. Q-018 gave the worktree-per-variant rule only to the verifier, the reviewer, the checker, and the test writer. The implementer now follows the same rule: each changed version of the code that a probe needs runs in its own fresh temporary worktree, removed before it returns, and it never puts a changed file back in place in any tree, its own dropped edits included. The code it delivers in the project tree is no version. B-158.

### Acceptance criteria

- AC-01: The prompt lint reports a `variants` error that names `plugin/agents/implementer.md`, when that agent file has no `- Variants:` line or one that differs from the verifier's.
- AC-02: No git command puts a file back in place (`git checkout -- <file>`, `git checkout <rev> <file>`, `git checkout .`, `git restore`, `git stash`, `git reset --hard`), and no temporary worktree of the project is left at the end, when an implementer agent works on a `build`, a `quick`, or a review fix round.

## Route

quick

## Checklist

- [x] AC-01: the prompt lint keeps the implementer's `- Variants:` line equal to the verifier's (rule `variants`)
- [x] AC-02: the implementer runs each probe in its own worktree, never puts a file back in place, and leaves no worktree
- [ ] review
- [ ] verify

## AC tests

- 64370a1: node --test test/lint-prompts.test.ts → 1 failing of 33: Q-029.AC-01, the implementer has no `- Variants:` line equal to the verifier's; AC-02 (eval graders, no paid red run): `no-in-place-revert` red on the implementer in `build-strict` r1 and `review-panel` r1 of `evals/results/v0.17.0-full` (B-158), graders unchanged since
