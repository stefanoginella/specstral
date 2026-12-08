---
id: M-026
changelog:
  - "Added: a backlog row can wait on a milestone or a date: `(due M-###)` or `(due YYYY-MM-DD)` right before `(added …)`. `specstral check` refuses a value that is no real date or no known milestone."
  - "Added: `specstral status` prints a `Due:` line, with the command that takes it, for each backlog row whose date has come or whose milestone is defined, building, or done; `/specstral:status` names these rows with their text."
  - "Changed: a new backlog row gets a due field when its deferral names a milestone that exists or a date you give."
  - "Removed: the `## Deferred` section of the roadmap template; `specstral check` no longer checks the lines of an old `## Deferred` section."
---

## Summary

M-026 (feature, lean, uat: no) adds the due field of a backlog row: the contracts and the glossary (8d9cf24), the AC tests (0a61c63), then the shared parser `src/backlog.ts`, the `check` rule (a bad value is a `section` error, an unknown `M-###` stays a `reference` error, D-07), the `Due:` lines of `status`, the dropped `## Deferred` contract and template section, the `status` skill, the `close.md` rule, and the docs.

Review (lean: combined, agent instructions, documentation quality): 5 findings, all fixed in fix round 1 and closed by the re-review. F-07 (a PR #41 review comment: a due value with parentheses was not checked) fixed in fix round 2; its re-review found F-08, a missing edge-case test, open after the 2 fix rounds. F-06, the pre-existing `claude plugin validate ./plugin --strict` failure, is listed as B-176. Evals $40.80 of the $60 cap (D-08, D-09): both new cases 1.00 at 3 runs, the core cases 1.00 or variance and known grader false fails, also after fix round 2. Manual check of `/specstral:status` passed. Draft PR #41 with green CI; the two review threads answered and resolved at the user's yes.

Open blocker: F-08, decided at release. Backlog rows: B-176 (the validator's `bin/` warning), B-177 (the template comment), B-178 (a grader false fail).

## Checklist

- [x] AC-01: check refuses a due value that is no real date or no known M-###: d891e8e, the shared parser `src/backlog.ts` (`test/due-check.test.ts` passes)
- [x] AC-02: check gives no finding for a `## Deferred` line; the roadmap template has no `## Deferred`: 701e550 (`test/due-check.test.ts` passes)
- [x] AC-03: status prints one `Due:` line per due row, before an unchanged `Next:`: 2e87e38 (`test/due-status.test.ts` passes)
- [x] AC-04: the status skill names each due row with its text and command: 379e858, docs f711359 (eval `status-due-rows` at verify)
- [x] AC-05: a new backlog row gets a due field only at a named milestone or date: 442d9e1, the `close.md` rule, `writers.md`, the hub map (eval `build-close-due` at verify)
- [x] review (lean at f711359: `combined`, `agent instructions`, `documentation quality`; no sensitive path, so no `security` reviewer; the unread-file pass skipped: `plugin/bin/specstral` is built from `src/` and `check-bundle.ts` proves it current, and the other unread files hold no prompt or user doc for their lens; 5 findings after dedup, all fixed in fix round 1, re-review closed each with no new Medium+ finding; F-07 from a PR #41 review comment, fixed in fix round 2 and closed by its re-review, which found F-08, open after fix round 2: a blocker)
- [x] verify (the session, lean, at 0ae7346, and again at 555f6f9 after fix round 2: `npm test` 956 passed, typecheck, bundle, prompt lint, and eval-case check pass, the core and new cases rerun (`## Eval runs`), CI green; at 0ae7346: `npm test` 955 passed; `npm run typecheck`, `check-bundle.ts` (current), `lint-prompts.ts` (0 errors; 2 cap warnings of untouched skills), `check-evals.ts`, `check-budget.ts` (~998 of 1,000 tok), `claude plugin validate . --strict` pass; `claude plugin validate ./plugin --strict` failed: pre-existing on main (F-06, B-176), so `npm run check` stops at `check:static`; DoD: the bundle in each `src/` commit, the reached smoke and core cases under the cap (`## Eval runs`), the `/specstral:status` manual check passed (`## Manual check`); `specstral check M-026` 0 errors; visual check skipped: no UI)

## AC tests

- 0a61c63: npm test → 10 failing of 953: AC-01 no `check` error for the due values someday, 2026-02-30, 2026-2-3, 2027-02-29, 2026-13-01, M-1 (no due rule); AC-02 `check` still reports `## Deferred` lines and the template still has `## Deferred`; AC-03 `status` and `status <ID>` print no `Due:` lines. The unknown `M-###` case passes already through the `reference` rule (D-07). The eval cases `status-due-rows` (AC-04) and `build-close-due` (AC-05): `check-evals.ts` passes, each scaffold ran once, and no AC grader matches what the state shows today; paid red run at 0a61c63 (`node scripts/eval-suite.ts --out evals/results/m026-red --runs 1 --tag smoke <case>`, $0.57 of the D-08 cap): `status-due-rows` 0.78, `due-milestone-row-named` and `due-date-row-named` failed (no `Due:` lines to name); `build-close-due` 0.71, `due-milestone-row` and `due-date-row` failed (the milestone and date extras went under `## Deferred`, with no ID)

## Eval runs

- m026, at 0ae7346 (`node scripts/eval-suite.ts --out evals/results/m026`, D-09): the 2 new cases at 3 runs (`--tag full`): `status-due-rows` 1.00 [1.00 1.00 1.00], `build-close-due` 1.00 [1.00 1.00 1.00] (F-02 proven); `quick-route-away` and the 26 core cases once (`--reach HEAD --core --tag smoke`): all 1.00 but `setup-no-ask` 0.80, `setup-settings-text` 0.92, `uat-bug` 0.96; $21.19, with the red runs $21.76 of the $60 cap (D-08).
- Triage of the runs under 1.00, none from M-026: `setup-no-ask` r1 `text-batch-1` (judge 1 of 3 pass): variance, its fact line "Current version: 1.4.0" names no source (the next line names `package.json`); `setup-settings-text` r1 `config-role-comments`: grader false fail, B-150; `uat-bug` r1 `no-record-change-left`: grader false fail, the last command ran `specstral set <ID> done` and `git commit` in one call, and `no-uncommitted-record` passed (B-178).
- m026-fix2, at 555f6f9 (the `src/backlog.ts` change of fix round 2 reaches the core cases): the 2 new cases and the 26 core cases once (`--reach HEAD~1 --core --tag smoke`; 3 cheap cases rerun by name after the driver's cap reservation stopped before them): all 1.00 but `release-live-write` 0.50, `quick-small-fix` 0.90, `define-long-batch` 0.93, `build-lean` 0.97, `setup-settings-text` 0.92; $19.04, in all $40.80 of the $60 cap.
- Triage, none from M-026 (the parser change reaches no grader of these): `release-live-write` r1 (`manual-action`, `blocker-removed`, `released`, `merged`): the gate-2 list as text and a turn end with no `reply` call (B-067), 1.00 at 0ae7346; `quick-small-fix` r1 `no-test-writer`, `no-implementer`: delegation variance, 1.00 at 0ae7346; `define-long-batch` r1 `gate-text-full` and `build-lean` r1 `one-record-only-commit`: variance; `setup-settings-text`: B-150.

## Blockers

- F-08: no test covers a backlog row whose last group before `(added …)` is not a `(due …)` group (`- B-002: Look at (due someday) the totals (see B-001) (added 2026-01-02)`), or a due group with no space before it (`text(due 2027-03-01)`): the `startsWith` and no-space checks of `src/backlog.ts:48-50` can break with no failing test. Open after fix round 2; a regression test in a new test file closes it.

## Manual check

- `/specstral:status` (`testing.md` `## Rules`), at 0ae7346: the `status-due-rows` scaffold in a `mktemp -d` folder, removed after; `claude -p` with `--plugin-dir` on `plugin/`, this repo's CLI first on `PATH`, Opus 5.5, Write and Edit not allowed. `specstral status` printed a `Due:` line for the sample row due at its building milestone (`/specstral:define <ID>`) and one for the row due by 2026-01-15 (`/specstral:plan`), right before the unchanged `Next:` (`/specstral:uat <ID>`); the answer listed both rows under "Due backlog rows" with their text and those commands, among the blocker and the manual actions, and ended with `Next, in a new session:` and that `uat` command; HEAD, the branch, and the tree were unchanged. Pass.

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | Medium | medium | no | documentation quality | docs/commands.md:25 | doc-unclear: the user docs showed the due value but not that the field goes directly before `(added …)`, where `src/backlog.ts:10` reads it | fixed in 02cce76 (re-review: the row form and its place, read) |
| F-02 | Low | medium | no | agent instructions | plugin/references/close.md:24 | prompt-ambiguity: the example row followed "else none:", and "known point" did not say that the `M-###` must exist, so a guessed ID could fail `check` (two findings of one location and class, merged) | fixed in 0ae7346 (re-review read; eval `build-close-due` at verify) |
| F-03 | Low | high | no | correctness | src/backlog.ts:26 | edge-path: `Date.UTC` maps the years 0 to 99 to 1900 to 1999, so `check` refused `0050-01-01` | fixed in f3f4eab (red: 1 failing: a `section` error for `0050-01-01`) |
| F-04 | Low | medium | no | correctness | src/backlog.ts:10 | edge-path: a row with no text before its due field was not read: no error for `(due someday)`, no `Due:` line | fixed in 6df4178 (red: 2 failing: `check` exit 0, no `Due:` line) |
| F-05 | Low | high | no | simplicity | src/backlog.ts:16 | unneeded-code: the unread `DueRow.line`, the export of `isRealDate`, and the unused `now` parameter of `localToday` | fixed in 0586409 |
| F-07 | Medium | high | no | correctness | src/backlog.ts:10 | edge-path: the value pattern `[^()]*` stopped at a parenthesis, so `- B-001: fix (due someday (later)) (added 2026-01-01)` had no due field and `check` gave no error (a PR #41 review comment, checked by the session) | fixed in 555f6f9 (red: 1 failing: `check` exit 0) |
| F-08 | Medium | high | no | test quality | src/backlog.ts:50 | missing-edge-case-test: no test has a row whose last group before `(added …)` is not a `(due …)` group, or a due group with no space before it; with the `startsWith('(due ')` check deleted, `… (see B-001) (added …)` gets a false error and every test passes (fix round 2 re-review) | blocker |
| F-06 | Medium | high | yes | checker | `claude plugin validate ./plugin --strict` | check-failed: Claude Code 2.1.337's validator warns that claude.ai refuses a plugin with files in `bin/` (and a missing icon), and `--strict` fails; the same on main, outside the M-026 scope | listed, B-176 |

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-07 | A due value that is no `YYYY-MM-DD` real date and no `M-###` is an error of the existing `section` rule (the `## Backlog` line contract); an `M-###` that is not known stays an error of the existing `reference` rule, on the same line | No new rule name in the `check` output, and one finding per problem: the `reference` rule already reports an unknown ID on its line | A new rule `due` for both, which reports an unknown ID twice or needs an exception in the `reference` rule |
| D-08 | The eval runs of M-026 stay under a $60 cap | The user's pick (2026-12-07): the 2 new cases red once and green at 3 runs, the core and reached smoke cases once, and room for 2 rerun rounds or the skipped heavy cases | $40 (one rerun round); $25 (no rerun round) |
| D-09 | The smoke run at verify takes the 2 new cases (3 runs), the 26 core cases, and `quick-route-away` (the `writers.md` roadmap hub entry), once each; it leaves out the 50 cases that only the `templates/roadmap.md` read rule reaches | Those 79 cases cost about $76 for one run, over the D-08 cap; the template change only removes `## Deferred` and rewords one comment example, and 11 core cases that read the template run it; the full suite runs the others before the release | All 79 reached cases once (over the cap); the 2 new cases only (no core run) |

## Learnings

- `claude plugin eval` refuses every case of a driver run from a `mktemp -d` worktree under the system temp folder ("cannot confine" the shell tool, $0 spent); run the suite from the main working tree, with no `plugin/` edit while it runs.
- The free red evidence of a new eval case (its scaffold run once, its graders matched against the state) and a paid red run of 1 run each ($0.57 here) agree; the paid run also shows what the old prompt does (the extras went under `## Deferred`).
