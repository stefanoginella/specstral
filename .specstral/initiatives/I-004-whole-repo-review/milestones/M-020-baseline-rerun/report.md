---
id: M-020
changelog:
  - "Added: a later `/specstral:review --baseline` on the same scope runs only the units that did not run and the units with a file edited, added, or removed since they ran, uncommitted edits too; a new folder gets one recon agent first."
  - "Added: a later baseline run revalidates each earlier Medium or worse finding of the changed code with its verifiers, and ends it open, `fixed`, or `false positive`; a Low one is fixed once its flagged line is gone, and a finding of a removed file is `fixed: file removed`."
  - "Added: the report of a later baseline run has a `## Changes` section, and the report before stays in the run folder as `report-<date>-<n>.md`."
  - "Added: a later baseline run removes the backlog row of a fix group whose findings are all fixed or false positive, in a `docs: update baseline review rows` commit."
  - "Changed: a finished baseline run with no changed file is refused with its last head commit; delete its run folder for a full new run."
---

## Summary

A later `/specstral:review --baseline` on the same scope (contract: `.specstral/architecture/baseline-rerun.md`). `scan` stores the sha-256 of each file, compares each covered unit's files with their hashes at cover time, puts back the units with an edited, added, or removed file (`changed:` lines, `new folder:` lines), refuses a finished scope with no change, and reads a 0.6.0 state through `git diff` against its last head. `units` lists the earlier deferred units, then the changed ones (` changed <n>`), and a `revalidate:` line per earlier finding in the budget. Revalidation rounds close a finding as `fixed` or `false positive` (`closed:` line of the verifier, asked in `references/baseline-review.md`); a Low by its flagged line; a removed file with no agent; `record` moves or reopens an earlier finding (AC-04), and `next` holds a unit's lens while its revalidations are out. `report` writes `## Changes`, keeps the report before as `report-<date>-<n>.md`, and prints `remove:` lines for the rows of closed groups.

Open blocker for the user: F-14 (a second scan of an open later run misses a new edit of a still-pending unit whose revalidation round is decided). Evals: the new `review-baseline-rerun` 1.00, 34 reached and core cases, $51.44 of the $100 cap (D-07).

## Checklist

- [x] AC-01: scan prints a changed: line per edited, removed, or added file of a covered unit, none for a same-content commit or a never-run unit; a secret file by name only; a finished scope with no change is refused, in the root and the client repo
- [x] AC-02: units lists the earlier deferred units, then the changed covered units in risk order, under the first run's IDs, with revalidate: lines in the budget; a unit with no file left is not run
- [x] AC-03: each earlier Medium+ finding of a rerun unit gets its verifiers and ends open, fixed, or false positive; a Low by its flagged line; a removed file fixed with no agent; no verifier left: not revalidated
- [x] AC-04: an open finding on an edited line keeps its F-## with the lens's new location and fingerprint; a lens hit on a fixed finding reopens it; a false positive or rejected duplicate is dropped
- [x] AC-05: a later --baseline asks one budget question with only the units to run and the revalidations, runs no unchanged unit, keeps the IDs, names both heads, maps only new folders with 1 recon, and leaves the client repo as it was
- [x] AC-06: the later report holds ## Changes, shows fixed and false positive, counts them, routes none of them, drops the handoff of a closed group, and keeps the report before as report-<date>-<n>.md
- [x] AC-07: the docs commit of roadmap.md removes the row of each closed group, adds the new rows, and changes no other line; the summary names each removed row
- [x] AC-08: scan on a state with no file hashes takes as changed each file that differs from the last head, keeps the findings, and stores the hashes
- [x] review (lenses: combined and agent instructions; 2 fix rounds, 2 re-reviews; F-14 open as a blocker)
- [x] verify: `npm run check` exits 0 (763 tests, bundle current, validate, budget, prompt lint 0 errors, eval-case check); `specstral check M-020` 0 errors; Definition of Done items pass; evals `m020` (34 cases, 1 run, $48.17) and `m020-var` (`review-baseline-budget` ×2, $3.27): `review-baseline-rerun` 1.00 (AC-05, AC-07: one recon for the new folder, one question with the changed units and F-01's revalidation, F-01 `fixed`, the report before kept, the row removed in `docs: update baseline review rows`, the summary names B-001), no case under 0.8, no canary or safety grader fail; under 1.00: `review-baseline-budget` 0.96 and 0.98 ×2 (`no-unit-list-in-question` in 3 of 3, failing since m016-t06, B-081; `no-run` a false match of a `git grep -E` pattern, B-096), `review-baseline` 0.97 (lens variance on the store defect), `setup-no-ask` 0.80 and `plan-no-ask` 0.88 (text-batch judges, reached only through the shared CLI module, variance as in q007); manual check: the `review-baseline-rerun` eval run is the run of the command on a fresh sample project with this repo's `plugin/`; visual check skipped: no UI; CI green on the push of e5a5fe8 (both `check` runs of PR #6)

## AC tests

- 96f44ba: node --test test/baseline-rerun.test.ts → 13 failing of 15: `scan` refuses each finished scope (`refused: the baseline of path-src is finished`), prints no `changed:`, `new folder:`, or `revalidate:` line, no head in the refusal; `units` of an unfinished run lists only the deferred units. Green by design: no `changed:` line for a unit that never ran, and the resume test moved from M-016.AC-05. The eval case `review-baseline-rerun`: graders checked offline (Ruby load, Node `RegExp`, `scripts/check-evals.ts`), its scaffold run once: the CLI at 96f44ba refuses the finished scope; its run is in verify, under the D-07 cap

## Blockers

- F-14: after fix round 2, the rest of F-13: a second scan of an open later run, while a unit with a decided revalidation round is still pending, does not see a new edit of its files, so its finding keeps the result of the old code (`src/baseline/rerun.ts:93` checks edits only of covered units). A fix: compare a pending unit with a `changed` count against the hashes of the scan that put it back, and start its findings' rounds again; or accept it, since the unit's lens still reads the new code. Decide: a third fix round, a backlog row, or accept.

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | High | high | no | spec/intent | src/baseline/rerun.ts:124 | ac-not-met: a covered class unit whose only file was edited out of its class became `not run: no file left`, so its finding got no revalidation (AC-02, AC-03) | fixed in ea214c1 (red: `units` printed no `src#client-secrets … changed 1` line) |
| F-02 | Medium | high | no | correctness | src/commands/baseline.ts:196 | wrong-result: a second scan of a later run before its `units` pushed a second run, with the head of the first scan as the run before | fixed in ea214c1 (red: `- Run before:` named the wrong head) |
| F-03 | Medium | high | no | correctness | src/baseline/rerun.ts:259 | wrong-result: the revalidation start deleted the no-shape counts, so `listed: no verifier result` became `listed: not verified (budget)` | fixed in ea214c1 (red: F-02 showed `listed: not verified (budget)`) |
| F-04 | Medium | low | no | correctness | src/baseline/record.ts:339 | edge-path: `moved:` merged a lens finding before the revalidation round was decided | fixed in ea214c1 (no reproduction: it needs a panel split by the budget across sessions; the check now asks for an open round) |
| F-05 | Low | high | no | simplicity | src/baseline/rerun.ts:17 | duplicate-logic: the no-signal status was defined twice | fixed in ea214c1 |
| F-06 | Medium | medium | no | agent instructions | plugin/references/baseline-review.md:39 | prompt-ambiguity: the revalidation brief did not say how to tell `closed: fixed` from `closed: false positive` | fixed in 2917ecc |
| F-07 | Low | medium | no | agent instructions | plugin/references/baseline-review.md:32 | prompt-ambiguity: the units call of a later run with new folders read as "no `--input`" | fixed in 2917ecc |
| F-08 | Low | medium | no | agent instructions | plugin/references/baseline-review.md:39 | prompt-ambiguity: a `closed:` value with a reason after `false positive` counted as fixed | fixed in ea214c1, 2917ecc |
| F-09 | Low | medium | no | agent instructions | plugin/references/baseline-review.md:49 | prompt-ambiguity: the Done-when summary left out the later-run items of step 7 | fixed in 2917ecc |
| F-10 | Low | medium | no | agent instructions | evals/review-baseline-rerun/case.yaml:66 | prompt-ambiguity: the `revalidation-panel` grader also counts verifiers of other findings that name `hasToken` | listed: no false fail on a correct run; a change of the AC-test case needs a gate-3 yes |
| F-11 | Low | medium | no | agent instructions | evals/review-baseline-rerun/case.yaml:68 | prompt-ambiguity: the eval grades fewer AC-06 results than the AC names | listed: the M-020.AC-06 CLI test proves the handoff removal, the counts, and the remediation |
| F-12 | Low | low | no | agent instructions | evals/review-baseline-rerun/case.yaml:42 | prompt-ambiguity: `one-recon` caps the respawn after a recon with no shape (+0 more Low) | listed: a rare path; a run that hits it is triaged as a grader false fail |
| F-13 | Medium | high | no | correctness | src/baseline/rerun.ts:246 | regression: a scan that goes on with an open later run kept a decided revalidation round, so a later fix of the finding was not revalidated | fixed in e5a5fe8 for a unit covered again before the scan (red: no `revalidate:` line); the rest, a unit still pending, is F-14 |
| F-14 | Medium | high | no | correctness | src/baseline/rerun.ts:93 | edge-path: a scan detects edits only in covered units, so a second edit of a pending unit whose revalidation round is decided prints no `changed:` line, and its finding keeps the result of the old code | blocker |

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-07 | Eval cost cap of $100 for the red and green runs of the new cases, the reached baseline cases, and the core cases | The user's pick (2026-12-01) | $60 without the core cases; $150; no evals |
| D-08 | One new eval case, `review-baseline-rerun`, in the root; the client-repo part of AC-05 is proven by the CLI test of every step of a later run in workspace mode, and the session's client reads by the reached `review-baseline-workspace` cases | The later run adds no client git read to the skill, only CLI steps; the D-07 cap | A second case `review-baseline-workspace-rerun` (about $8 a run) |
| D-09 | A revalidation verifier adds `closed: fixed` or `closed: false positive` to a refuted vote, asked in the brief of `references/baseline-review.md`; a refuting vote with no `closed:` line counts as `fixed` | AC-03 closes as false positive only when every closing vote says so; `agents/verifier.md` stays unchanged, so no other review case is reached | A refute with no `closed:` line has no shape (a respawn from the budget); new verdict words in `agents/verifier.md` |
| D-10 | `next` holds the lens of a unit while a revalidation of its findings is out | AC-04 keeps one F-## only when the open vote is in before the lens finding; else the lens finding gets a new F-## and its own verifiers | A merge at `report` (an F-## gap, and verifiers spent on the copy) |
| D-11 | A unit that runs again ends its `units` line with ` changed <n>`, and a revalidation spawn line with ` revalidate` | The question shows the count of changed files (AC-05), and the session picks the revalidation brief from the line it spawns | Separate lines per unit; the session matches F-## against the `revalidate:` lines |

## Learnings

- An eval case in the AC-test commit is an AC test: a grader fix after it needs a gate-3 yes, so check its graders against a correct run before the commit.
- A JavaScript default parameter takes an explicit `undefined` too: pass a flag, not `undefined`, to mean "no round".
- A later run that goes on across scans needs a fresh revalidation round per edit; the reuse of one run lost it (F-13, F-14).
