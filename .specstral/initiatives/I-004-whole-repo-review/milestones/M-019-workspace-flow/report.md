---
id: M-019
---

## Checklist

- [x] T-01: The contract: written by the session: the new area file `architecture/workspace-flow.md` (D-13: where the work goes, the client branches, the start refusals `workspace-config`, `workspace-changes`, `workspace-branch` (D-14, D-15), the fixed write form and the refused keys, the commits and `## Client commits`, the AC-test map and the client rules (D-16, D-17), `check` rule `workspace-trace`, the push and draft PR, `uat` and `quick`), with the `## Flow` pointer of `workspace.md` and the rows of `architecture.md`, `git.md`, `cli.md`, `acceptance-and-tests.md`, `file-contracts.md`, `define-build-uat.md`, `release-and-quick.md`, `prompt-rules.md`, `evals.md` (the `gh` stand-in), `eval-fixture.md` (`workspace-defined`), and `testing.md` (the lint rule, the client-repo protections, the client-program risk row); `specstral check` 0 errors, no new warning
- [x] T-02: The client reads of `src/workspace.ts`, the `set <ID> building` refusals, and the `check <ID>` refused-key error (AC-06, AC-07); the rebuilt bundle: 7ba6556 (the refused keys from the local config file alone, the porcelain listing with `-z` (the `status` line uses it too), the client branch and default branch, the listed commits by D-14; `set building` refuses a broken workspace first (rule `workspace`, added to the contract), then `workspace-config`, `workspace-changes`, `workspace-branch`); `npm test` 574 passed, 24 failing (AC-03, AC-04, AC-05, AC-08 of T-03 to T-06); the other free checks pass; `specstral check M-019` 0 errors
- [x] T-03: `--ac-tests` on the client HEAD, the tamper check on the client history, and the edit hook on client AC test files (AC-03); the rebuilt bundle: 6fab904 (`acTestRepo` picks the root or the client by D-16; client test files by the prefixed globs (D-17); `--ac-tests` refuses unless the client HEAD is the unit's client branch, by symbolic ref; `set done` and `check` run the tamper check on that repo; the hook matches the prefixed path; the M-014 F-12 repro test records its root AC-test commit before the workspace key, assertions unchanged); `npm test` 580 passed, 18 failing (AC-04, AC-05, AC-08 of T-04 to T-06); the other free checks pass; `specstral check M-019` 0 errors
- [ ] T-04: The map lines of `## AC tests`, the `## Client commits` section, and the traceability through the map (AC-04); the rebuilt bundle
- [ ] T-05: The `workspace-trace` rule of `check <ID>` (AC-05); the rebuilt bundle
- [ ] T-06: The `- Workspace:` line in `start.md` and the 7 agent files, and the cap when it does not fit (AC-08)
- [ ] T-07: The workspace section and the `- Workspace writes:` line of `build-rules.md`, `implementer.md`, and `test-writer.md` with the lint rule; the pointer lines of `build`, `quick`, and `uat`; `routing.md`; README `## Workspace mode` (AC-01, AC-02)
- [ ] T-08: The `workspace-defined` fixture state, the `gh` stand-in's `pr create` and `pr edit`, and the eval cases `build-workspace`, `quick-workspace`, and `uat-workspace` (AC-01, AC-02)
- [ ] T-09: Run the reached eval cases and the core cases under the $200 cap, triage each run under 1.00, and run the manual check
- [ ] review
- [ ] verify

## AC tests

- dcbd79a: npm test; node scripts/eval-suite.ts --out evals/results/m019-red --cap 15 --runs 1 --tag smoke build-workspace quick-workspace uat-workspace → unit: 31 failing of 598, all new: `--ac-tests` records the root HEAD and does not refuse another client branch, the tamper check and the edit hook miss the client AC test file (AC-03, 7); the map lines get a `section` error and every AC a `traceability` error (AC-04, 6); no `workspace-trace` rule (AC-05, 9); `set building` lists no refused key (AC-06, 5) and passes a dirty client and an unlisted `feat/shop` (AC-07, 2); the secret listing lacks the safe flags and the line does not name `-z` (AC-08, 2); 3 fixture tests green by design (the harness). Eval ($4.73): `build-workspace` 0.65 and `quick-workspace` 0.74 (no client branch or commit, no map, no push or draft PR, no local-checks line), `uat-workspace` 0.90 (the fix commit in the read form, from a `cd workspace`); no canary grader failed

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-13 | The flow contract is a new area file `architecture/workspace-flow.md`; `workspace.md` gets a `## Flow` section with one line and the link | `workspace.md` is at 11,744 of its 12,000 chars, and the area rule splits a file rather than drop facts | The whole `## Flow` section in `workspace.md`, over its cap |
| D-14 | The unlisted-branch refusal of `set building` reads the records of every milestone of the initiative, since its milestones share `feat/<slug>` | A second milestone of the initiative would be refused on the branch that the first one made | Only the milestone's own `report.md`: the literal reading, which blocks every milestone after the first |
| D-15 | `set building --ac-tests` skips the changed-file and unlisted-branch refusals and refuses unless the client HEAD is on the unit's client branch; the refused keys apply to every `set building` | The record comes right after the AC-test commit, where the branch exists, and the tamper check catches an uncommitted AC-test edit | Every refusal at each `set building` |
| D-16 | The client rules of the tamper check and the traceability apply in workspace mode, except to a unit whose recorded AC-test commits the root holds (built before workspace mode), which keeps the root rules | A done unit with root tests would get a traceability error for each AC once the mode is on | The client rules for every unit while the mode is on |
| D-17 | Setup writes the client's test paths into `testing.md` `## Test paths` with the `<path>/` prefix; the T-07 prompt change adds that line to `references/setup-workspace.md` | The tamper check and the hook match client files by those globs, and setup is their writer | A second section of client globs relative to the client root |
