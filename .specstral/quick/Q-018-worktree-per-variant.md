---
id: Q-018
title: worktree per variant
type: feature
rigor: lean
status: defined
spec_hash: 3d1d8c4fa4baa3592ca4e05542c922d0de5ff991522592fb1264c9a268e39d40
---

## Spec

The verifier, the reviewer's mutation run, the checker, and the test writer patch code, run the tests, and put the file back with `git checkout -- <file>` (or `git restore`) in their temporary worktree. Such a command matches a user's ask rule such as `Bash(git checkout -- *)`, and an unattended build then stops on a prompt. These agents now run each variant of the code that they test (patched or not) in its own fresh temporary worktree, never put a file back in place, and remove each worktree at the end. The test writer, which works in the project tree, tries a code change only in such a worktree. B-092.

### Acceptance criteria

- AC-01: No `git checkout -- <file>`, `git restore`, `git stash`, or `git reset --hard` runs in an agent's worktree, when a verifier, a reviewer's mutation run, the checker, or the test writer tests a patched and an unpatched variant of the code.
- AC-02: The project holds no temporary worktree (`git worktree list` names only the project itself), when the command that spawned those agents ends.

## Route

quick
