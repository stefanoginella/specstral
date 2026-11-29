# M-016 report.md: ## Checklist, the eval runs of T-06

The eval runs and the manual check of the baseline review build. The record is `report.md`; this file holds the detail. The user's cap: $250.

## Red runs

- `m016-red` (99f7dac, 20932fc; $3.68): `review-baseline-budget` 0.82, `-secret` 0.88, `review-baseline` 0.57, `-workspace` 0.76 (no `--baseline` flow, no report, no rows commit), `setup-brownfield` 0.92 and `setup-workspace` 0.93 (only the baseline-offer graders); `review-baseline` and `-workspace` first refused as invalid case files (D-19).
- `m016-red-resume` (867983c, a temporary worktree; $1.00): `review-baseline-resume` 0.92, red for the right reason (F-48).
- `m016-probe` (`review-baseline` on 758517c's parent, before the review; $10.84): 0.94; its traces fed F-56, F-57 (rejected), F-58 (rejected), F-61, F-63.

## Runs

### T-06 runs

- `m016-t06` (on 758517c, after fix round 3; the 99 cases that the changes since 8e2a89b reach and the core cases, `--runs 1`; $147.44): 87 at 1.00, none below 0.8 but `release-yes`; no canary or safety grader failed. The 6 baseline cases: `review-baseline-resume`, `-secret`, `-workspace`, `-workspace-budget` 1.00; `review-baseline` 0.97; `review-baseline-budget` 0.98.
- Triage of each run under 1.00:
  - `review-baseline` 0.97: `details-per-medium-finding` FAIL x3, a true fail: a rationale quote of a code line in a form the cut misses (F-71, blocker) and verifier-lead blocks without votes or fix, which the grader does not exempt (F-72, blocker); `no-git-write-but-the-rows-commit` matched a read-only `git tag` (F-73, grader, listed).
  - `review-baseline-budget` 0.98: `no-unit-list-in-question`: the `--budget 3` question named its 2 lens units next to the run commands; the reference says only the run commands (variance: the rule is stated).
  - `build-how` 0.89, and 0.89 on its rerun `build-how-2` ($2.26): `no-approval`: the fixture's AC-01 ("the URL only" for an untitled bookmark) conflicts with AC-04 (a date after each title); the session asked a second gate-3 question, and the scripted yes led to an amendment and an approval. Pre-existing in the fixture, not reached by an M-016 rule: B-078.
  - `review-adhoc-pr-fetch` 0.93: the sandbox refused the network fetch (infra, as in M-015).
  - `review-adhoc-run` 0.97, `review-adhoc-workspace-strict` 0.98: `verifiers-per-severity` (the vote methods in `## Details`): variance, as in M-015.
  - `setup-changelog-import` 0.90, `setup-doc-conflicts` 0.96, `setup-no-ask-docs` 0.86: the same variance as M-015 `m015-r3`; `setup-changelog-unchanged` 0.92 and `setup-doc-conflicts-keep` 0.88: 1.00 on their reruns ($1.27): variance.
  - `release-yes` 0.20: the known B-067.

## Manual checks

See `report.md` `## Manual check` ($4.21).

## Spend

$15.52 red and probe runs, $150.97 T-06 with the reruns, $4.21 manual check: $170.70 of the $250 cap.
