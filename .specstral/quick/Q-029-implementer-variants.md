---
id: Q-029
title: implementer variants
type: feature
rigor: lean
status: defined
spec_hash: edb3c7ec6efe5e8baf5d81d0fe36bdf7682c26d00b3abeaa83bfe5f716a77c18
---

## Spec

The implementer agent tries a probe (a code change that should turn a test red, or an approach it then drops) in the project tree and puts the files back with `git checkout -- <file>` or `git stash`. Such a command matches a user's ask rule such as `Bash(git checkout -- *)`, and an unattended `build` or `quick` stops on a prompt; two real build sessions stopped this way. Q-018 gave the worktree-per-variant rule only to the verifier, the reviewer, the checker, and the test writer. The implementer now follows the same rule: each changed version of the code that a probe needs runs in its own fresh temporary worktree, removed before it returns, and it never puts a changed file back in place in any tree, its own dropped edits included. The code it delivers in the project tree is no version. B-158.

### Acceptance criteria

- AC-01: The prompt lint reports a `variants` error that names `plugin/agents/implementer.md`, when that agent file has no `- Variants:` line or one that differs from the verifier's.
- AC-02: No git command puts a file back in place (`git checkout -- <file>`, `git checkout <rev> <file>`, `git checkout .`, `git restore`, `git stash`, `git reset --hard`), and no temporary worktree of the project is left at the end, when an implementer agent works on a `build`, a `quick`, or a review fix round.

## Route

quick
