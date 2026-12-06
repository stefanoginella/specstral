---
id: Q-027
title: CI run links and the idle next command
type: feature
rigor: lean
status: building
spec_hash: 5133f07411f9cc35af62152f8f369400a20a030d70b193f2bdea3dd85fe19fde
ac_test_commits:
  - eb519429645ac81a495ad10dffcb93bb3d00e664 5133f07411f9
---

## Spec

Two small asks from Q-026 (D-01), on what the user sees next. `/specstral:release` waits for CI after its pushes and after `gh pr ready`, but the chat shows no link to those runs, so the user cannot open a run while the release waits or after it stops on red CI or a time limit: each CI wait shows the link of each run it waits for in the chat, and the release summary names them. And when nothing is open, `specstral status` always prints `Next: /specstral:plan`, although a small change to released work fits `/specstral:quick` better: that line names `/specstral:quick` too. On an explore branch the line stays `/specstral:plan` alone, since the explored idea goes to `plan`. Source: B-169.

### Acceptance criteria

- AC-01: The chat shows the link of each CI run that a CI wait waits for, before that wait ends, when `/specstral:release` with a GitHub remote waits for CI after a push or after `gh pr ready`, in a single or a combined release.
- AC-02: The release summary names the link of each CI run that the release waited for, when the release ends, also when it stops on red CI or a wait's time limit.
- AC-03: `specstral status` prints `Next: /specstral:plan, or /specstral:quick for a small change to released work`, when no other row of the next-command table matches and the current branch is no unmerged branch; on an unmerged explore branch it still prints `Next: /specstral:plan`.

## Route

quick

## Checklist

- [ ] AC-01: each CI wait shows the link of each run it waits for
- [ ] AC-02: the release summary names the CI run links
- [ ] AC-03: the idle `Next:` line names `/specstral:quick` too
- [ ] review
- [ ] verify

## AC tests

- eb51942: node --test test/status-next-quick.test.ts test/release-ci-links.test.ts test/release-ci-links-graders.test.ts → 7 failing: no release text shows the CI run links in the chat or names them in the summary (single and combined); `status` still prints `Next: /specstral:plan` on the default branch with nothing open
