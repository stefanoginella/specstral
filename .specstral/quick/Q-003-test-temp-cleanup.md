---
id: Q-003
title: test temp cleanup
type: feature
rigor: lean
status: released
changelog:
  - "Fixed: the test suite no longer leaves temp folders in the OS temp dir."
spec_hash: a885be404263e26d5cf3e08943e7f897ee7bb08dfa4b11cfffe0f53214950456
ac_test_commits:
  - 49b8e736e35ae2fb26e5485c7c475a51d5634dc6 a885be404263
---

## Spec

The test suite leaks temp folders. `test/helpers.ts`, `test/lint-prompts.test.ts`, `test/parse.test.ts`, `test/eval-suite.test.ts`, and `test/commit-msg.test.ts` create `specstral-` folders in the OS temp dir and never remove them. One `npm test` run leaves about 400 of them, and they pile up on the developer's machine (about 48,500 folders, 2.5 GB). Each test file removes the temp folders that it creates when its run ends, also when one of its tests fails.

### Acceptance criteria

- AC-01: A run of the test files leaves no `specstral-` folder in the OS temp dir, when all their tests pass.
- AC-02: A test file run leaves none of the temp folders that its tests created in the OS temp dir, when one of its tests fails.

## Route

quick

## Checklist

- [x] AC-01: a run of the test files leaves no specstral- folder
- [x] AC-02: a failing test file leaves none of its temp folders
- [x] review (combined lens; F-01 fixed, re-review clean)
- [x] verify (npm run check passed; no new specstral- folder in the OS temp dir after the run; bundle, smoke evals, and manual check not reached: no src/, plugin/, evals/, or command change)

## AC tests

- 49b8e73: node --test test/temp-cleanup.test.ts → 2 failing: AC-01 left specstral-lint-, -suite-, -commit-msg-, -discover-, -test- folders; AC-02 left 2 specstral-test- folders

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | Medium | high | no | correctness | test/helpers.ts:41 | edge-path: a temp folder sealed at mode 000 makes the exit cleanup throw ENOTEMPTY, and the later folders leak | fixed in 50a9c79 (red: 1 failing: ENOTEMPTY in the exit handler, specstral-test- folders left) |
| F-02 | Low | low | no | test quality | test/temp-cleanup.test.ts:28 | missing edge-case test: the AC-01 test runs only the four leaking test files, not the whole suite | listed |
| F-03 | Low | low | no | correctness | test/helpers.ts:40 | edge-path: a test process killed by a signal skips the exit cleanup | listed |

## Learnings

- A test run with TMPDIR inside this repo writes into the repo: a temp project without git walks up to the outer repo (for example `new Q a` made a stray quick file in `.specstral/quick/`). Point TMPDIR at a `mktemp -d` folder outside it.
- A nested `node --test` inside a test skips its files unless `NODE_TEST_CONTEXT` is removed from its env.
