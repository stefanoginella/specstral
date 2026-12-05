---
id: Q-021
title: safe state writes
type: feature
rigor: strict
status: building
spec_hash: 7ff0d3268ab1f3bdcf11b6d28307736732a54cd9e8074073f0b45937f2ed640c
ac_test_commits:
  - 1fbc8b6463ba4abde8046ec3bcb3a103c0fd965b 7ff0d3268ab1
---

## Spec

Two writes of unit state are unsafe. `specstral set <ID> building --ac-tests` records HEAD with no check, so a run after a later docs commit records that commit, `check` then reports tamper, and only a hand edit of `ac_test_commits` repairs it (Q-005, B-065). The Stop hook writes its continuation counter in `.specstral/.local/` with a plain write that follows a symlink, so a planted link there makes the hook overwrite a file outside the project (M-012 F-06, B-058). After this quick, `--ac-tests` records only a commit that `check` accepts as an AC-test commit, `--commit <sha>` names that commit when HEAD is not it, and the Stop hook never writes through a symlink. This quick replays Q-092 (draft PR #22, closed), whose number came from an ID allocation bug.

### Acceptance criteria

- AC-01: `set <ID> building --ac-tests` refuses, records nothing, and names `--commit <sha>` in its message, when the commit it would record (HEAD, or the client HEAD in workspace mode) is a merge, touches no file under the test paths, or touches a file outside them.
- AC-02: `set <ID> building --ac-tests --commit <sha>` records the named commit, when it passes the AC-01 rules, is in the history of HEAD (in workspace mode: of the unit's client branch, checked out), and is not yet recorded; else it refuses and records nothing; `--commit` without `--ac-tests` is a usage error.
- AC-03: the Stop hook allows the stop and leaves every file outside `.specstral/.local/` unchanged, when its counter file or the `.specstral/.local` folder is a symlink.

## Route

quick

## Checklist

- [ ] AC-01: --ac-tests refuses a commit that is no AC-test commit, and names --commit
- [ ] AC-02: --ac-tests --commit records a named AC-test commit in the history of HEAD
- [ ] AC-03: the Stop hook writes nothing through a symlinked counter file or .local folder
- [ ] review
- [ ] verify

## AC tests

- 1fbc8b6: node --test test/ac-tests-record.test.ts test/stop-hook-symlink.test.ts test/ac-tests-reuse-workspace.test.ts → 13 failing: a docs, mixed, merge, or client docs HEAD is recorded (AC-01); --commit is unknown, and a recorded client commit is re-recorded (AC-02); the hook writes through a symlink and blocks (AC-03)

## Blockers

- Gate 3: the goal names the gone unit ID of the replayed quick, which `check` refuses as a reference; reword it to "replays the closed draft PR #22", re-approve, and record a second AC-test commit with `test/ac-tests-reuse.repro.test.ts`?

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | `--ac-tests` refuses any commit that is not one plain commit of test files only: a merge, no test file, or a file outside the test paths | `check` reports a merge and each non-test file of an AC-test commit as tamper (`tamperIssues`), and `build-rules.md` says it holds only test files; a recorded mixed commit fails `check` at once | Refuse only a commit with no test file (the handoff draft) |
| D-02 | Add `--commit <sha>`, and the refusal names it | A refusal alone leaves the user stuck with a docs commit on top; the option alone keeps the silent wrong record. A new option: rigor `strict` (also `src/hooks/**`) | A refusal only, with a rebase or a new AC-test commit as the repair |
| D-03 | A symlinked counter file or `.local` folder: the hook writes nothing and allows the stop | The hook fails open by contract (`architecture/cli.md` `## Hooks`), and a link there is not state that Specstral wrote | Replace the link with a regular file and keep blocking |
| D-04 | Existing tests that record a commit that is not test-only get a test-only fixture commit, with each assertion unchanged; a tamper test of a bad recorded commit writes its `ac_test_commits` item into the fixture directly | The old ACs meant an AC-test commit, so no old AC result changes (no `supersedes`) | Mark the old ACs as superseded by AC-01 |
| D-05 | With no glob under `## Test paths`, `--ac-tests` refuses with rule `test-paths`, as `set done` and `check` do | An `ac-tests` refusal that points to `--commit` is the wrong fix there | The `ac-tests` refusal of AC-01 for that case |
| D-06 | Replaces Q-021.D-05: the `ac-tests` refusal always names `--commit <sha>`, and also `## Test paths` when no glob covers the commit's repo (none, or in workspace mode none under the workspace path) | AC-01 asks for `--commit <sha>` in each refusal (F-05); the workspace case needs the glob fix too (F-04) | D-05 kept, with AC-01 amended at gate 3 |
| D-07 | `--ac-tests` also refuses a commit that `ac_test_commits` already holds, named or HEAD | `work-units.md` `## States`: an amendment needs new AC tests; a re-recorded old commit let `done` pass without them (F-01, F-03) | Leave AC-02's history rule as the only check |
| D-08 | AC-02 also refuses a commit that `ac_test_commits` already holds (F-25, the gate 3 of Q-092 on 2026-12-04) | D-07 narrowed AC-02 without an amendment; the user approved the amended AC-02, which this spec holds | Drop the D-07 refusal |
