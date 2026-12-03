---
id: Q-015
title: faster ci
type: guard
rigor: lean
status: defined
spec_hash: e100f644baa3473534aafe8dc0847ae296cfff9c22a01c53e8cc81db1f692b48
---

## Spec

A CI run takes 17 to 18 minutes, and the build and release wait for it on each push. The free checks other than `npm test` take about 2 seconds; `npm test` (809 tests) takes the rest. The repo is private, so its runner has 2 vCPUs, and `node --test` then runs one test file at a time (locally, with 16 cores, the same suite takes 2.4 minutes). Each push of a branch with a PR also starts two runs (`push` and `pull_request`), and a tag push runs the checks again on a head that main already checked. CI splits the test suite into parallel shards that together run every test, runs the other free checks in their own job, and starts one run per head. `npm run check` stays the one local command for every free check.

### Acceptance criteria

- AC-01: The CI run of a PR head finishes in under 6 minutes, and its jobs together run every free check of `npm run check` and every test, when a branch with an open PR is pushed. Check: `gh run view` of that run (wall time, green jobs, the test counts of the shards sum to the full count).
- AC-02: A push of a branch with an open PR starts one CI run, and a tag push starts none, when the branch or the tag is pushed. Check: `gh run list --commit <sha>`.
- AC-03: `npm run check` runs every free check of `testing.md` `## Commands` and passes, when run locally. Check: `npm run check`.

## Route

quick

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | Keep every free check in CI on GitHub-hosted runners, and make the run fast | CI is the clean Linux check that `build` and `release` wait for; the local run before each commit stays as it is | The test suite only in a local pre-push hook; a self-hosted runner on the user's Mac |
