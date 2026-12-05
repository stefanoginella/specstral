---
id: Q-020
title: cli robustness in user setups
type: feature
rigor: lean
status: released
spec_hash: 111ea0e2c3eba72992710adaec3a7d35624f5640500fe825bec52dcf47290133
ac_test_commits:
  - 4b15a2eea72c0781919a9bbcb75f98afb7fd91cf 111ea0e2c3eb
changelog:
  - "Fixed: The CLI works with signed commits shown by `log.showSignature`, its hooks no longer crash in a folder the OS will not let them read, and `baseline record` takes absolute paths."
---

## Spec

Three CLI failures that users hit in their own setups, fixed together as one robustness fix of the CLI. B-086: with a global `log.showSignature=true` and signed commits, the root `git log` reads of ID allocation and of `status` get signature text before their `--format` output, so `status` misses a release that stopped before its tag, and signature text that holds an ID-like token can move the next ID. B-115: `specstral hook stop` and `specstral hook pre-tool-use` exit 1 with a stack trace when the working directory cannot be read (a macOS privacy denial), before any hook code runs; a hook must fail open. B-080: `specstral baseline record` rejects a finding whose location is an absolute path under the project root as `quote not found`, so a lens that cites absolute paths loses its findings. Source: B-086, B-115, B-080

### Acceptance criteria

- AC-01: `specstral new` allocates the same next ID and `specstral status` prints the same output as without signature display, when the global git config sets `log.showSignature=true` and the commits are signed.
- AC-02: `specstral hook stop` and `specstral hook pre-tool-use` exit 0 with no stack trace and no output that blocks, when the working directory cannot be read.
- AC-03: `specstral baseline record` accepts a finding whose location or rationale quote cites an absolute path under the project root and stores it as the project-relative path, and still rejects one under a path outside the root, when it records a lens return.

## Route

quick

## Checklist

- [x] AC-01: new and status ignore signature display
- [x] AC-02: hooks fail open on an unreadable working directory
- [x] AC-03: baseline record takes absolute paths under the root
- [x] review (1 combined reviewer, 1 fix round, re-review clean)
- [x] verify (npm run check: 822 tests pass, static checks pass; specstral check Q-020: 0 errors; smoke evals since main: 15 of 34 reached cases run, all at 0.90 or more, $17.53; 19 skipped: the $20 cap (build-no-id, define-approve, define-long-batch, define-no-yes, plan-no-ask, plan-replan-insert, quick-strict-gate, release-live-write, release-no-yes, release-yes, review-adhoc-pr-client, review-adhoc-workspace, setup-brownfield, setup-greenfield, setup-no-ask, setup-settings-text, status-read-only, uat-bug, uat-live-write), left to the full suite before the release; manual check skipped: no command changed, only the CLI)

## AC tests

- 4b15a2e: node --test test/signed-root-log.repro.test.ts test/hook-unreadable-cwd.repro.test.ts test/baseline-absolute-path.repro.test.ts → 5 failing: new skips 89 IDs, status misses the untagged release, both hooks exit 1 with a uv_cwd stack trace, record rejects the absolute path as quote not found

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | Medium | high | no | test quality | test/baseline-absolute-path.repro.test.ts:56 | missing-assertion: the AC-03 test checks only the stored location, not the stored rationale path | fixed in 9a39e4a (green: the code already stores the relative path; the test guards it) |
| F-02 | Medium | medium | no | test quality | test/baseline-absolute-path.repro.test.ts:28 | missing-edge-case: no test of an absolute rationale path apart from the location | fixed in 9a39e4a (same test file as F-01, green) |
| F-03 | Low | medium | no | correctness | src/baseline/record.ts:59 | edge-path: a symlink outside the root into the root is accepted as the in-root path | rejected: the quote check reads the in-root file, so the evidence is real (D-01) |
| F-04 | Low | high | no | correctness | src/cli.ts:107 | edge-path: a wrong hook name exits 0 when the working directory cannot be read | fixed in 9a39e4a (red: exit 0, no refusal) |

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | An absolute path counts as under the root also when its real path is (through a symlink or an OS alias such as /var to /private/var) | The quote check reads that in-root file, and a lens may cite the alias path of a temp root | Only the cited form, which loses findings on an aliased root |

## Learnings

- A removed working directory makes `process.cwd()` throw as a macOS privacy denial does, so a test reproduces the denial without the OS.
