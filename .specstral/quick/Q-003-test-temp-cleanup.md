---
id: Q-003
title: test temp cleanup
type: feature
rigor: lean
status: defined
spec_hash: a885be404263e26d5cf3e08943e7f897ee7bb08dfa4b11cfffe0f53214950456
---

## Spec

The test suite leaks temp folders. `test/helpers.ts`, `test/lint-prompts.test.ts`, `test/parse.test.ts`, `test/eval-suite.test.ts`, and `test/commit-msg.test.ts` create `specstral-` folders in the OS temp dir and never remove them. One `npm test` run leaves about 400 of them, and they pile up on the developer's machine (about 48,500 folders, 2.5 GB). Each test file removes the temp folders that it creates when its run ends, also when one of its tests fails.

### Acceptance criteria

- AC-01: A run of the test files leaves no `specstral-` folder in the OS temp dir, when all their tests pass.
- AC-02: A test file run leaves none of the temp folders that its tests created in the OS temp dir, when one of its tests fails.

## Route

quick
