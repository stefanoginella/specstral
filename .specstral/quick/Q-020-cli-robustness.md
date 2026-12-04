---
id: Q-020
title: cli robustness in user setups
type: feature
rigor: lean
status: defined
spec_hash: 111ea0e2c3eba72992710adaec3a7d35624f5640500fe825bec52dcf47290133
---

## Spec

Three CLI failures that users hit in their own setups, fixed together as one robustness fix of the CLI. B-086: with a global `log.showSignature=true` and signed commits, the root `git log` reads of ID allocation and of `status` get signature text before their `--format` output, so `status` misses a release that stopped before its tag, and signature text that holds an ID-like token can move the next ID. B-115: `specstral hook stop` and `specstral hook pre-tool-use` exit 1 with a stack trace when the working directory cannot be read (a macOS privacy denial), before any hook code runs; a hook must fail open. B-080: `specstral baseline record` rejects a finding whose location is an absolute path under the project root as `quote not found`, so a lens that cites absolute paths loses its findings. Source: B-086, B-115, B-080

### Acceptance criteria

- AC-01: `specstral new` allocates the same next ID and `specstral status` prints the same output as without signature display, when the global git config sets `log.showSignature=true` and the commits are signed.
- AC-02: `specstral hook stop` and `specstral hook pre-tool-use` exit 0 with no stack trace and no output that blocks, when the working directory cannot be read.
- AC-03: `specstral baseline record` accepts a finding whose location or rationale quote cites an absolute path under the project root and stores it as the project-relative path, and still rejects one under a path outside the root, when it records a lens return.

## Route

quick
