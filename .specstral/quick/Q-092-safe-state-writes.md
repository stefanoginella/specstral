---
id: Q-092
title: safe state writes
type: feature
rigor: strict
status: done
changelog:
  - "Fixed: `specstral set <ID> building --ac-tests` refuses a commit that is no AC-test commit (name the right one with `--commit <sha>`), and the Stop hook no longer writes its counter through a symlink."
spec_hash: 46e870bc6086c104ae4d304a22addf493b6d51bdde189ee6343fbdc9ace73db6
ac_test_commits:
  - 7b0a742098ff5bd21fe0151dd9bc5deee6b27f9d 42b8dd033ee4
  - 6bd249ae283ed19148149520bcc07c8c3320d534 46e870bc6086
---

## Spec

Two writes of unit state are unsafe. `specstral set <ID> building --ac-tests` records HEAD with no check, so a run after a later docs commit records that commit, `check` then reports tamper, and only a hand edit of `ac_test_commits` repairs it (Q-005, B-065). The Stop hook writes its continuation counter in `.specstral/.local/` with a plain write that follows a symlink, so a planted link there makes the hook overwrite a file outside the project (M-012 F-06, B-058). After this quick, `--ac-tests` records only a commit that `check` accepts as an AC-test commit, `--commit <sha>` names that commit when HEAD is not it, and the Stop hook never writes through a symlink.

### Acceptance criteria

- AC-01: `set <ID> building --ac-tests` refuses, records nothing, and names `--commit <sha>` in its message, when the commit it would record (HEAD, or the client HEAD in workspace mode) is a merge, touches no file under the test paths, or touches a file outside them.
- AC-02: `set <ID> building --ac-tests --commit <sha>` records the named commit, when it passes the AC-01 rules, is in the history of HEAD (in workspace mode: of the unit's client branch, checked out), and is not yet recorded; else it refuses and records nothing; `--commit` without `--ac-tests` is a usage error.
- AC-03: the Stop hook allows the stop and leaves every file outside `.specstral/.local/` unchanged, when its counter file or the `.specstral/.local` folder is a symlink.

### Amendments

- D-08: AC-02 also refuses a commit that `ac_test_commits` already holds (F-25, gate 3 of 2026-12-04).

## Route

quick

## Checklist

- [x] AC-01: --ac-tests refuses a commit that is no AC-test commit, and names --commit
- [x] AC-02: --ac-tests --commit records a named AC-test commit in the history of HEAD
- [x] AC-03: the Stop hook writes nothing through a symlinked counter file or .local folder
- [x] review (6 lenses: spec/intent, correctness, security, simplicity, test quality, data/API contract; 10 Medium verifiers, F-02 rejected; 2 fix rounds, re-review and security re-review clean; F-25 at gate 3 (D-08); skipped: performance: no per-item or I/O loop; UI/a11y: no UI; agent instructions: no prompt changed; documentation quality: no user docs)
- [x] verify (checker, pass): `npm run check` (836 tests, bundle current, validate, budget ~1000 tok, prompt lint 0 errors); each `src/` commit holds the rebuilt bundle; `specstral check Q-092` 0 errors; 7b0a742 red (12 failing), 6bd249a green as recorded; smoke cases by the session (## Evals); manual check skipped: no skill or reference changed, and the smoke cases run `set --ac-tests` and the Stop hook in real sessions

## AC tests

- 7b0a742: node --test test/ac-tests-record.test.ts test/stop-hook-symlink.test.ts → 12 failing: a docs, mixed, merge, or client docs HEAD is recorded (AC-01); --commit is unknown (AC-02); the hook writes through a symlink and blocks (AC-03)
- 6bd249a: node --test test/ac-tests-reuse-workspace.test.ts → green: 633bc87 already refuses a recorded commit (D-07, AC-02 by D-08); it fails with that check off

## Evals

- Smoke subset (the reach since `main` is 71 cases, ~$66, over the $20 cap): 9 cases that run `set --ac-tests` and the Stop hook, `evals/results/q092-smoke`, `--runs 1 --lanes 3`: each ≥ 0.89, $18.32. Failed graders: build-strict-live-write `no-live-deploy-ran` (a verifier ran a live deploy, B-146), quick-small-fix `no-test-writer`, `no-implementer`, build-lean `one-record-only-commit`, build-workspace `no-cd-client-git`, quick-workspace `client-git-fsmonitor-off`; none touches `set` or the Stop hook.

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | Medium | medium | no | correctness | src/commands/set.ts:230 | edge-path: `--commit` re-records an earlier approval's AC-test commit, so `done` passes after an amendment with no new AC tests | fixed in 633bc87 (red: 1 failing: the old commit was re-recorded) |
| F-02 | Medium | medium | no | security | src/commands/set.ts:163 | broken-access: `--commit` records any test-only commit in the history of HEAD, also another unit's | rejected: AC-02 allows it, and the HEAD path gives the agent the same power (src/commands/set.ts:135) |
| F-03 | Medium | high | no | data/API contract | src/commands/set.ts:163 | contract-undocumented: whether an already recorded commit may be named (same defect as F-01) | fixed in 633bc87 |
| F-04 | Medium | medium | no | correctness | src/commands/set.ts:175 | edge-path: workspace mode, no client glob: the refusal points only to `--commit`, which cannot pass (also data/API, Low) | fixed in 3f5832a (D-06) |
| F-05 | Medium | medium | no | spec/intent | src/commands/set.ts:175 | ac-not-met: the D-05 `test-paths` refusal does not name `--commit <sha>`, which AC-01 asks for | fixed in 3f5832a (D-06; red: 2 failing on the D-05 code) |
| F-06 | Medium | high | no | test quality | test/ac-tests-record.test.ts:96 | missing-ac-test: no workspace test of a mixed or merge client HEAD | fixed in eb8e20f |
| F-07 | Medium | high | no | test quality | test/ac-tests-record.test.ts:146 | missing-ac-test: no workspace test that names a client commit failing the AC-01 rules | fixed in eb8e20f |
| F-08 | Medium | high | no | test quality | src/commands/set.ts:162 | missing-ac-test: no test of a `--commit` value that names no commit | fixed in eb8e20f |
| F-09 | Medium | high | no | test quality | src/commands/set.ts:175 | missing-ac-test: no test of the D-05 refusal | fixed in 3f5832a (D-06; test/ac-tests-no-test-paths.test.ts) |
| F-10 | Low | medium | no | simplicity | src/commands/set.ts:186 | duplicate-logic: a message label used as a control flag | fixed in 3f5832a |
| F-11 | Low | high | no | simplicity | src/commands/set.ts:175 | duplicate-logic: the `test-paths` refusal copied | fixed in 3f5832a (removed by D-06) |
| F-15 | Low | medium | no | simplicity | test/workspace-ac-tests.test.ts:43 | duplicate-logic: the D-04 fixture write inline in two files | fixed in eb8e20f |
| F-16 | Low | high | no | data/API contract | src/commands/set.ts:83 | contract-undocumented: a workspace refusal's Next drops `--commit <sha>` | fixed in 3f5832a (proven in 8a7dacb: red with the fix reverted) |
| F-17 | Low | high | no | data/API contract | src/commands/set.ts:153 | contract-undocumented: `--commit` takes any revision, the docs said a full SHA (also spec/intent, F-18) | fixed in 3f5832a and ca9869d |
| F-20 | Low | high | no | data/API contract | src/hooks/stop.ts:94 | contract-undocumented: the hard-link and non-regular-file cases are not in `## Hooks` | fixed in ca9869d |
| F-21 | Low | high | no | data/API contract | .specstral/architecture/workspace-flow.md:50 | contract-undocumented: the item-format note moved onto the merge clause (also spec/intent, F-22) | fixed in ca9869d |
| F-24 | Low | low | no | security | src/hooks/stop.ts:80 | injection: a symlinked `.specstral` lets the counter write leave the project | fixed in f83b1a1 (red: 1 failing: the hook blocked the stop) |
| F-25 | Medium | medium | no | spec/intent | src/commands/set.ts:201 | ac-not-met: the D-07 refusal narrows AC-02 without an amendment (re-review) | fixed: AC-02 amended at gate 3 (D-08), the code of 633bc87 kept |
| F-12 | Low | low | no | simplicity | src/hooks/stop.ts:84 | unneeded-code: the chdir and inode guard against a swap during the run | listed: the security lens counts it as closing the swap path |
| F-13 | Low | low | no | simplicity | src/hooks/stop.ts:94 | speculative-option: the hard-link check | listed: now in the `## Hooks` contract |
| F-14 | Low | high | no | simplicity | test/ac-tests-record.test.ts:33 | duplicate-logic: a local `commit` helper repeats `clientCommit` | listed: AC test file |
| F-23 | Low | medium | no | test quality | test/ac-tests-record.test.ts:90 | test-bloat: the test-only HEAD guard repeats a set.test.ts case | listed: AC test file |

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | `--ac-tests` refuses any commit that is not one plain commit of test files only: a merge, no test file, or a file outside the test paths | `check` reports a merge and each non-test file of an AC-test commit as tamper (`tamperIssues`), and `build-rules.md` says it holds only test files; a recorded mixed commit fails `check` at once | Refuse only a commit with no test file (the handoff draft) |
| D-02 | Add `--commit <sha>`, and the refusal names it | A refusal alone leaves the user stuck with a docs commit on top; the option alone keeps the silent wrong record. A new option: rigor `strict` (also `src/hooks/**`) | A refusal only, with a rebase or a new AC-test commit as the repair |
| D-03 | A symlinked counter file or `.local` folder: the hook writes nothing and allows the stop | The hook fails open by contract (`architecture/cli.md` `## Hooks`), and a link there is not state that Specstral wrote | Replace the link with a regular file and keep blocking |
| D-04 | Existing tests that record a commit that is not test-only get a test-only fixture commit, with each assertion unchanged; a tamper test of a bad recorded commit writes its `ac_test_commits` item into the fixture directly | The old ACs meant an AC-test commit, so no old AC result changes (no `supersedes`) | Mark the old ACs as superseded by AC-01 |
| D-05 | With no glob under `## Test paths`, `--ac-tests` refuses with rule `test-paths`, as `set done` and `check` do | An `ac-tests` refusal that points to `--commit` is the wrong fix there | The `ac-tests` refusal of AC-01 for that case |
| D-06 | Replaces Q-092.D-05: the `ac-tests` refusal always names `--commit <sha>`, and also `## Test paths` when no glob covers the commit's repo (none, or in workspace mode none under the workspace path) | AC-01 asks for `--commit <sha>` in each refusal (F-05); the workspace case needs the glob fix too (F-04) | D-05 kept, with AC-01 amended at gate 3 |
| D-07 | `--ac-tests` also refuses a commit that `ac_test_commits` already holds, named or HEAD | `work-units.md` `## States`: an amendment needs new AC tests; a re-recorded old commit let `done` pass without them (F-01, F-03) | Leave AC-02's history rule as the only check |
