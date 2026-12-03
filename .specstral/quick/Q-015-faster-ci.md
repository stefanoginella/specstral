---
id: Q-015
title: faster ci
type: guard
rigor: lean
status: released
changelog:
  - "Changed: CI runs the test suite in 4 parallel shards and once per PR head, so a run takes about 5 minutes instead of 17."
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

## Checklist

- [x] AC-01: `gh run view 47196201610` (PR #14, head of the CI commit) → green in 4 m 45 s (was 17 to 18 m): `static` 29 s, test shards 2 m 16 s, 4 m 14 s, 4 m 42 s, 2 m 57 s; shard tests 196 + 208 + 199 + 206 = 809, 0 failed
- [x] AC-02: `gh run list --commit <CI commit>` → 1 run (`pull_request`), no `push` run for the branch push; a tag push: by the workflow's `push: branches: [main]` filter with no `tags:`, as no tag was pushed (a tag push needs the user's yes)
- [x] AC-03: `npm run check` → exit 0, every free check of `testing.md` `## Commands`, 809 tests, 0 failed
- [x] review: 1 guard reviewer, 1 Low finding (F-01, listed)
- [x] verify: `npm run check` exit 0; `specstral check Q-015` 0 errors; CI green on PR #14; no `src/`, `plugin/`, or `evals/` change and no command change, so no bundle rebuild, smoke evals, or manual check

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | Keep every free check in CI on GitHub-hosted runners, and make the run fast | CI is the clean Linux check that `build` and `release` wait for; the local run before each commit stays as it is | The test suite only in a local pre-push hook; a self-hosted runner on the user's Mac |
| D-02 | 4 test shards, each with `--test-concurrency=2` | Locally, `test/fixture.test.ts` alone takes 128 s, and node's round-robin shards put more files into the largest shard; 6 shards gave a longest shard of 153 s against 180 s for 4, and each job adds its setup and a rounded-up billed minute | 6 shards; splitting `test/fixture.test.ts` |
| D-03 | `npm run check` runs `npm run check:static`, then `npm test`; the M-013.AC-05 test follows that step to `node scripts/check-evals.ts` | One list of the static checks for the local command and the CI job; the AC result (npm run check runs the eval-case check) is unchanged | A second copy of the static check list in the workflow |

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | Low | medium | no | simplicity | .github/workflows/check.yml:45 | duplicate-logic: the shard step keeps its own copy of the `test` script's glob, and no check compares them | listed: node reads `--test-shard` only before the file list, and a shell variable in the `test` script would tie `npm test` to a POSIX shell; the workflow comment names the copy |

## Learnings

- `test/fixture.test.ts` alone takes 128 s locally, and node shards files round-robin, so its shard is the longest; splitting it is B-135.
- `node --test` reads `--test-shard` only before the file list (a trailing flag is ignored with no error), and refuses `--test-concurrency` in `NODE_OPTIONS`.
