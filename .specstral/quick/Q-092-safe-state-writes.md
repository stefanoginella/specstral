---
id: Q-092
title: safe state writes
type: feature
rigor: strict
status: building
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
- [ ] review
- [ ] verify

## AC tests

- 7b0a742: node --test test/ac-tests-record.test.ts test/stop-hook-symlink.test.ts → 12 failing: --ac-tests records a docs, mixed, merge, or client docs HEAD (AC-01); --commit is an unknown option (AC-02); the hook writes the counter through a symlink and blocks the stop (AC-03)
- 6bd249a: node --test test/ac-tests-reuse-workspace.test.ts → green: 633bc87 already refuses a commit that ac_test_commits holds (D-07, amended into AC-02 by D-08); with that check turned off, the test fails

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | Medium | medium | no | correctness | src/commands/set.ts:230 | edge-path: `--commit` re-records an AC-test commit of an earlier approval, so `done` passes after an amendment with no new AC tests | fixed in 633bc87 (red: 1 failing: the old commit was re-recorded) |
| F-02 | Medium | medium | no | security | src/commands/set.ts:163 | broken-access: `--commit` records any test-only commit in the history of HEAD, also another unit's | rejected: AC-02 allows any such commit (Q-092-safe-state-writes.md:19), and the HEAD path gives the build agent the same power (src/commands/set.ts:135) |
| F-03 | Medium | high | no | data/API contract | src/commands/set.ts:163 | contract-undocumented: whether an already recorded commit may be named (same defect as F-01) | fixed in 633bc87 |
| F-04 | Medium | medium | no | correctness | src/commands/set.ts:175 | edge-path: in workspace mode with no client glob, the refusal points only to `--commit`, which cannot pass (also data/API contract, Low) | fixed in 3f5832a (D-06) |
| F-05 | Medium | medium | no | spec/intent | src/commands/set.ts:175 | ac-not-met: the D-05 `test-paths` refusal does not name `--commit <sha>`, which AC-01 asks for | fixed in 3f5832a (D-06; red: 2 failing on the D-05 code) |
| F-06 | Medium | high | no | test quality | test/ac-tests-record.test.ts:96 | missing-ac-test: no workspace test of a mixed or merge client HEAD | fixed in eb8e20f |
| F-07 | Medium | high | no | test quality | test/ac-tests-record.test.ts:146 | missing-ac-test: no workspace test that names a client commit failing the AC-01 rules | fixed in eb8e20f |
| F-08 | Medium | high | no | test quality | src/commands/set.ts:162 | missing-ac-test: no test of a `--commit` value that names no commit | fixed in eb8e20f |
| F-09 | Medium | high | no | test quality | src/commands/set.ts:175 | missing-ac-test: no test of the D-05 refusal | fixed in 3f5832a (D-06 replaced it; its test is `test/ac-tests-no-test-paths.test.ts`) |
| F-10 | Low | medium | no | simplicity | src/commands/set.ts:186 | duplicate-logic: a message label used as a control flag | fixed in 3f5832a |
| F-11 | Low | high | no | simplicity | src/commands/set.ts:175 | duplicate-logic: the `test-paths` refusal copied | fixed in 3f5832a (removed by D-06) |
| F-15 | Low | medium | no | simplicity | test/workspace-ac-tests.test.ts:43 | duplicate-logic: the D-04 fixture write inline in two files | fixed in eb8e20f |
| F-16 | Low | high | no | data/API contract | src/commands/set.ts:83 | contract-undocumented: a workspace refusal's Next drops `--commit <sha>` | fixed in 3f5832a (proven in 8a7dacb: red with the fix reverted) |
| F-17 | Low | high | no | data/API contract | src/commands/set.ts:153 | contract-undocumented: `--commit` takes any revision, the comment and contract said a full SHA (also spec/intent, F-18) | fixed in 3f5832a and ca9869d |
| F-20 | Low | high | no | data/API contract | src/hooks/stop.ts:94 | contract-undocumented: the hard-link and non-regular-file cases are not in `## Hooks` | fixed in ca9869d |
| F-21 | Low | high | no | data/API contract | .specstral/architecture/workspace-flow.md:50 | contract-undocumented: the item-format parenthetical moved onto the merge clause (also spec/intent, F-22) | fixed in ca9869d |
| F-24 | Low | low | no | security | src/hooks/stop.ts:80 | injection: a symlinked `.specstral` lets the counter write leave the project | fixed in f83b1a1 (red: 1 failing: the hook blocked the stop) |
| F-25 | Medium | medium | no | spec/intent | src/commands/set.ts:201 | ac-not-met: the D-07 refusal of an already recorded commit narrows AC-02 without an amendment (re-review) | fixed: AC-02 amended at gate 3 (D-08), the code of 633bc87 kept |
| F-12 | Low | low | no | simplicity | src/hooks/stop.ts:84 | unneeded-code: the chdir and inode guard against a swap during the run | listed: the security lens counts it as closing the swap path |
| F-13 | Low | low | no | simplicity | src/hooks/stop.ts:94 | speculative-option: the hard-link check | listed: now in the `## Hooks` contract |
| F-14 | Low | high | no | simplicity | test/ac-tests-record.test.ts:33 | duplicate-logic: a local `commit` helper repeats `clientCommit` | listed: AC test file |
| F-23 | Low | medium | no | test quality | test/ac-tests-record.test.ts:90 | test-bloat: the test-only HEAD guard repeats a set.test.ts case | listed: AC test file |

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
