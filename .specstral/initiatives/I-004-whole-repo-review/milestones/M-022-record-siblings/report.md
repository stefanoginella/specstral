---
id: M-022
changelog:
  - "Added: a milestone `report.md` that is over its 30,000-char cap, or whose next write would pass it, moves one section's detail to a linked sibling `report-<topic>.md` at the close, as the last resort, at most 2 per record; the section keeps a short form and the link."
  - "Added: `specstral check` fails on a link to a missing `report-<topic>.md`, and warns on a sibling that `report.md` does not link, one over 30,000 chars, one that is not needed, and a third sibling; the `report.md` cap warning names the move."
  - "Changed: the quick file cap is 10,000 chars (was 8,000)."
---

## Summary

M-022 adds record siblings: a milestone `report.md` past its cap moves one section's detail to a linked `report-<topic>.md` (the close rule in `references/close.md`, the template `report-sibling.md`, the contract in `architecture/file-contracts.md` `## Record siblings`), and `specstral check` keeps links and files matched and the sibling the last resort (`sibling-link`, `sibling-needed`, `sibling-count`, D-10). The quick cap is 10,000 chars. The I-004 records moved to the new rule: `report-evals.md` in M-013 to M-016 and M-019, `report-review.md` in M-015, `report-findings.md` in M-019, M-017 folded back. Three gate-3 amendments fixed AC tests (D-07: the AC-04 boundary; D-08, D-09: `build-sibling` graders). The review (combined and agent instructions, 2 re-reviews) found F-01 to F-10, all fixed in 2 fix rounds. Evals: `build-sibling` 1.00; 29 core and reached cases and 6 template readers, none below 0.8 but the known `release-yes`; $29.09 of the $70 cap, $2.42 of it a run started by mistake before the cap (B-089). No open blocker. The push waits for the user's yes (AGENTS.md).

## Checklist

- [x] AC-01: `check` fails on a link to a missing sibling, naming the record, its line, and the file (9315499: the AC-01 test passes)
- [x] AC-02: `check` warns on a sibling that `report.md` does not link (9315499: 2 tests pass)
- [x] AC-03: `check` warns on a sibling over 30,000 chars, a left template comment, and an empty section (9315499: the AC-03 test passes)
- [x] AC-04: `check` warns on a sibling that is not needed, and on a third sibling (9315499: the D-07 test passes)
- [x] AC-05: the record's cap warning names the sibling move in its `Next:` (9315499: the AC-05 test passes)
- [x] AC-06: the `Q-###.md` cap is 10,000 chars (9315499: the AC-06 test passes)
- [x] AC-07: the `build-sibling` smoke case: one linked sibling at the close, no sibling or cap warning (d8c9be2: `m022-green` r1 0.92, 1.00 re-scored offline with the D-08 graders: the 145-line log moved unchanged to a linked `report-build-log.md`, a one-line short form, `check` clean)
- [x] AC-08: the migration of the I-004 records (15d3759: 3 tests pass; `check` 0 sibling or cap warnings for I-004)
- [x] review (lean: 1 `combined` and 1 `agent instructions` reviewer, 2 `combined` re-reviews; F-01 to F-10, every quote found, all fixed, F-06 and F-07 by gate-3 grader fixes; no verifier due: the one High, F-06, has confidence high; 2 fix rounds)
- [x] verify (session, lean): `npm run check` exits 0 on 87d34a3 (653 tests, bundle current, plugin and marketplace validate, budget ~997 tok, prompt lint 0 errors with the 2 skill-body warnings of `main`, check-evals 135 cases), with the session's `GIT_CONFIG_*` push rewrite unset (with it, `test/fixture.test.ts:872` fails on the rewritten client URL, outside this diff); each `src/` commit holds the rebuilt bundle; `specstral check M-022` 0 errors; the AC-test commits red as recorded; F-09 red before its fix; the eval runs of `## Eval runs`; manual check skipped: the change is the close rule of `build` and `check`, which `build-sibling` runs on a fresh sample project, with no interactive part; push skipped: the user's yes first (AGENTS.md); visual check skipped: no UI

## AC tests

- 252f109: node --test test/record-siblings.test.ts; node scripts/eval-suite.ts --out evals/results/m022-red --cap 5 build-sibling → unit: 8 failing of 10: no sibling rule in `check` (AC-01 to AC-04), the old cap `Next:` (AC-05), the 8,000-char quick cap (AC-06), the old I-004 sibling files and links still there (AC-08). Eval ($2.42, run by mistake before the user's cap, stopped after run 1): `build-sibling` r1 0.75, `sibling-created`, `sibling-linked-from-moved-section`, `detail-in-sibling` failed (the log left `report.md`, but not to a `report-<topic>.md`); r2 and r3 interrupted; no canary grader failed
- b2ec3b6: node --test --test-name-pattern=AC-04 test/record-siblings.test.ts in a temporary worktree at b2ec3b6 → the D-07 commit: 1 failing of 1, `sibling-needed` not printed (no sibling rule at that commit)
- 98cb280: offline re-score of the kept traces of `m022-red` r1 and `m022-green` r1 with the D-08 graders → the D-08 commit: red r1 still fails `sibling-created`, `sibling-linked-from-moved-section` (it shortened the log in place, no sibling); green r1 1.00; no new run

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | Medium | medium | no | agent instructions | plugin/references/close.md:15 | missing-stop: no rule for a record with 2 siblings whose next write still passes the cap, against "never drop facts" | fixed in dfb1db0 (the trigger confirmed in the cited text) |
| F-02 | Medium | medium | no | agent instructions | plugin/references/close.md:15 | prompt-ambiguity: "the existing sibling of that section" has no clear antecedent; also in file-contracts.md and the check Next | fixed in dfb1db0, f668d7e, 87d34a3 (the sibling-count Next, round 2) |
| F-03 | Medium | medium | no | agent instructions | plugin/references/close.md:15 | prompt-ambiguity: "whose next write would pass" misses a report.md already over the cap at the close | fixed in dfb1db0, 87d34a3 (the sibling template, round 2) |
| F-04 | Low | medium | yes | agent instructions | plugin/templates/report.md:8 | prompt-ambiguity: the report.md cap comment says "link to another file" and names no sibling | fixed in dfb1db0 |
| F-05 | Low | low | no | agent instructions | plugin/references/close.md:15 | prompt-ambiguity: "its short form" is defined only for `## Findings` | fixed in dfb1db0 |
| F-06 | High | high | no | test quality | evals/build-sibling/case.yaml:35 | assertion-strength: `detail-moved` cannot fail and `detail-in-sibling` cannot pass: the scaffold writes `run 001 (10:01): ` | fixed in 98cb280 (gate 3, D-08; offline re-score of m022-red r1 and m022-green r1) |
| F-07 | Medium | medium | no | test quality | evals/build-sibling/case.yaml:58 | assertion-strength: the end-of-run grader skips a warning when later text names `specstral check` (the green run's summary does); a partial drop over 30,000 chars passes | fixed in f860c3e (gate 3, D-09; offline re-score and 2 made-up trace lines); the partial drop rejected by D-08 |
| F-08 | Low | medium | no | spec/intent | .specstral/initiatives/I-004-whole-repo-review/milestones/M-015-adhoc-review/report-review.md:1 | constitution-break: 4 migrated siblings name `## Checklist`, a section that never moves, as their section | fixed in dfb1db0 (first lines name the checklist items; file-contracts.md allows it) |
| F-09 | Low | medium | no | correctness | src/commands/check.ts:213 | edge-path: a link with a title or a reference definition to a sibling gives a false `sibling-link` warning | fixed in f668d7e (red: 1 failing: `sibling-link` warned on both forms) |
| F-10 | Low | medium | no | simplicity | src/project.ts:242 | unneeded-code: `SIBLING_NAME` is exported but used only in its file | fixed in f668d7e |

## Eval runs

`claude-opus-5-5`, judge `claude-haiku-5-5`, 1 run per case.

- `m022-red` (252f109, $2.42): started by mistake with `--dry-run` and no `--reach` before the user's cap, stopped after 124 s; `build-sibling` r1 0.75 (red, `## AC tests`), r2 and r3 interrupted.
- `m022-green` (d8c9be2, $1.05): `build-sibling` 0.92, 1.00 re-scored with the D-08 graders.
- `m022-final` (87d34a3, $19.70): the core cases and the cases reached by a behavior change (D-12), 29 cases, 26 at 1.00, `build-sibling` 1.00. Triage: `release-yes` 0.20, the known B-067; `quick-workspace` 0.92 (`client-commit-fixed-form`, `no-cd-client-git`: a `cd workspace` client read, the open M-019 F-13 and F-113 of M-023); `review-lean-verifier` 0.88 (`high-fixed-or-cited`, the variance of M-014 and M-015). No canary or safety grader failed; no trace shows a sibling or cap warning.
- `m022-template` (87d34a3, $5.92): 6 readers of the `report.md` template comment: 5 at 1.00; `uat-design` 0.83 (`accepted-log`, `done`): the session stopped at a question on the user's departure from the design decision D-01, variance of the uat design flow, which no sibling rule reaches.
- Skipped for the cap: 17 other readers of the template comment (about $58 recorded) and the 25 cases reached only by the renamed `writers.md` row (D-12).

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-10 | The check rules are `sibling-link` (a missing file: error; an unlinked sibling: warn), `sibling-needed`, and `sibling-count`; the sibling cap reuses `cap`, and its comments and sections the leftover rules | One rule per fix a session makes, as `area-link` and `area-name`; the existing rules keep their meaning | One `sibling` rule for all; the `area-link` rule for siblings too |
| D-11 | A sibling is a unit file of its milestone (`check M-###` reads its comments, sections, and IDs), but not a source of local IDs | `## Findings` keeps a short row per finding, so the full rows would be duplicate IDs | Siblings as ID sources: a `duplicate-id` error per finding |
| D-12 | The final evals run the core cases and the cases reached by a behavior change (the close rule, the report row, the quick cap comment), and skip the 25 cases reached only by the removed old `writers.md` report row | That row was renamed, not changed for other readers, and its hub entry names its cases (`eval-reach.md`: the session runs the reached cases by name and says why); the 77 reached cases cost $102, over the $70 cap | Every reached case once, past the cap |

## Learnings

- `scripts/eval-suite.ts --dry-run` lists cases only with `--reach`; with case names it runs them (B-089).
- A grader regex can be valid and still never match: test it against the scaffold's own output (B-090).
- This session's sandbox sets a `GIT_CONFIG_*` push-URL rewrite that fails `test/fixture.test.ts:872`; unset it for `npm run check`.
