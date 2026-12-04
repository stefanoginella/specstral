---
id: Q-092
title: safe state writes
type: feature
rigor: strict
status: building
spec_hash: 42b8dd033ee4161447d5cbf7cf534da4d8a9cea4660265e9dc844465e0768fa5
ac_test_commits:
  - 7b0a742098ff5bd21fe0151dd9bc5deee6b27f9d 42b8dd033ee4
---

## Spec

Two writes of unit state are unsafe. `specstral set <ID> building --ac-tests` records HEAD with no check, so a run after a later docs commit records that commit, `check` then reports tamper, and only a hand edit of `ac_test_commits` repairs it (Q-005, B-065). The Stop hook writes its continuation counter in `.specstral/.local/` with a plain write that follows a symlink, so a planted link there makes the hook overwrite a file outside the project (M-012 F-06, B-058). After this quick, `--ac-tests` records only a commit that `check` accepts as an AC-test commit, `--commit <sha>` names that commit when HEAD is not it, and the Stop hook never writes through a symlink.

### Acceptance criteria

- AC-01: `set <ID> building --ac-tests` refuses, records nothing, and names `--commit <sha>` in its message, when the commit it would record (HEAD, or the client HEAD in workspace mode) is a merge, touches no file under the test paths, or touches a file outside them.
- AC-02: `set <ID> building --ac-tests --commit <sha>` records the named commit, when it passes the AC-01 rules and is in the history of HEAD (in workspace mode: of the unit's client branch, checked out); else it refuses and records nothing; `--commit` without `--ac-tests` is a usage error.
- AC-03: the Stop hook allows the stop and leaves every file outside `.specstral/.local/` unchanged, when its counter file or the `.specstral/.local` folder is a symlink.

## Route

quick

## Checklist

- [x] AC-01: --ac-tests refuses a commit that is no AC-test commit, and names --commit
- [x] AC-02: --ac-tests --commit records a named AC-test commit in the history of HEAD
- [x] AC-03: the Stop hook writes nothing through a symlinked counter file or .local folder
- [ ] review
- [ ] verify

## AC tests

- 7b0a742: node --test test/ac-tests-record.test.ts test/stop-hook-symlink.test.ts → 12 failing: --ac-tests records a docs, mixed, merge, or client docs HEAD (AC-01); --commit is an unknown option (AC-02); the hook writes the counter through a symlink and blocks the stop (AC-03)

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | `--ac-tests` refuses any commit that is not one plain commit of test files only: a merge, no test file, or a file outside the test paths | `check` reports each non-test file of an AC-test commit, and a merge, as tamper (`src/ac-tests.ts` `tamperIssues`), and `build-rules.md` says the AC-test commit holds only test files; a mixed commit, once recorded, fails `check` at once and needs a hand edit | Refuse only a commit with no test file (the handoff draft), which still records a mixed commit that `check` then rejects |
| D-02 | Add `--commit <sha>`, and the refusal names it | A refusal alone leaves the user stuck when the docs commit is already on top; the option alone keeps the silent wrong record. A new option: rigor `strict` (also by the sensitive path `src/hooks/**`) | A refusal only, with a rebase or a new AC-test commit as the repair |
| D-03 | A symlinked counter file or `.local` folder: the hook writes nothing and allows the stop | The hook fails open by contract (`architecture/cli.md` `## Hooks`), and a link there is not state that Specstral wrote | Replace the link with a regular file and keep blocking |
| D-04 | Existing tests that record a commit that is not test-only get a test-only fixture commit, with each assertion unchanged; a tamper test of a bad recorded commit writes its `ac_test_commits` item into the fixture directly | The old ACs meant an AC-test commit, so no old AC result changes and no AC needs `(supersedes …)` | Mark the old ACs as superseded by AC-01 |
| D-05 | With no glob under `## Test paths`, `--ac-tests` refuses with rule `test-paths`, as `set done` and `check` do | Every commit then touches no test file, and an `ac-tests` refusal that points to `--commit` sends the user to the wrong fix | The `ac-tests` refusal of AC-01 for that case |
| D-06 | Replaces Q-092.D-05: no `test-paths` refusal on `--ac-tests`; the `ac-tests` refusal always names `--commit <sha>`, and also `## Test paths` when no glob there covers the commit's repo (none at all, or in workspace mode none under the workspace path) | AC-01 asks for `--commit <sha>` in every such refusal (F-05), and the workspace case without a client glob needs the `## Test paths` fix too (F-04) | D-05 kept, with AC-01 amended at gate 3 |
| D-07 | `--ac-tests` also refuses a commit that `ac_test_commits` already holds, named or HEAD | `work-units.md` `## States`: an amendment needs new AC tests, and an old AC-test commit re-recorded under a new approval let `done` pass without them (F-01, F-03) | Leave AC-02's history rule as the only check |
