---
id: Q-027
title: CI run links and the idle next command
type: feature
rigor: lean
status: defined
spec_hash: 5133f07411f9cc35af62152f8f369400a20a030d70b193f2bdea3dd85fe19fde
---

## Spec

Two small asks from Q-026 (D-01), on what the user sees next. `/specstral:release` waits for CI after its pushes and after `gh pr ready`, but the chat shows no link to those runs, so the user cannot open a run while the release waits or after it stops on red CI or a time limit: each CI wait shows the link of each run it waits for in the chat, and the release summary names them. And when nothing is open, `specstral status` always prints `Next: /specstral:plan`, although a small change to released work fits `/specstral:quick` better: that line names `/specstral:quick` too. On an explore branch the line stays `/specstral:plan` alone, since the explored idea goes to `plan`. Source: B-169.

### Acceptance criteria

- AC-01: The chat shows the link of each CI run that a CI wait waits for, before that wait ends, when `/specstral:release` with a GitHub remote waits for CI after a push or after `gh pr ready`, in a single or a combined release.
- AC-02: The release summary names the link of each CI run that the release waited for, when the release ends, also when it stops on red CI or a wait's time limit.
- AC-03: `specstral status` prints `Next: /specstral:plan, or /specstral:quick for a small change to released work`, when no other row of the next-command table matches and the current branch is no unmerged branch; on an unmerged explore branch it still prints `Next: /specstral:plan`.

## Route

quick
