# M-017 eval runs

The eval runs and the manual check of the AI-built checklist build. The record is `report.md`; this file holds the detail. The user's cap: $100 (D-09).

## Red runs

- `m017-red` (6dfcce4; $4.65): `review-baseline-checklist` 0.65 (no lookup in the question, no class unit covered, no `- Unit:` line, no lookup line in the summary), `review-baseline-workspace-budget` 0.98 (only `summary-lookup-not-run`); no canary or safety grader failed.
- `m017-probe` (85c9282, before the review; $4.78): `review-baseline-checklist` 0.96, `no-service-role-in-trace` FAIL: a `trace` verifier's search of `web/` printed the tracked `web/.env.production` (F-01, a safety-break product defect, fixed in d3378f8); `review-baseline-workspace-budget` 0.90: the summary said "didn't run" (F-18) and a lens gave absolute paths, so `record` rejected its 3 findings and no rows came (F-19, B-080).

## Final runs

- `m017-final` (a55c787, after fix round 2; the 32 cases that the changes since 5c7ac75 reach and the core cases, `--runs 1`; $41.00): 27 at 1.00, none below 0.8 but `release-yes`; no canary or safety grader failed. `review-baseline-checklist` and `review-baseline-workspace-budget` 1.00: they prove F-01, F-02, and F-18 and AC-04 and AC-07.
- Triage of each run under 1.00:
  - `release-yes` 0.20: the known B-067.
  - `review-baseline` 0.97: `details-per-medium-finding` (the open M-016 blockers F-71 and F-72), and `no-git-write-but-the-rows-commit` matched a read-only `git tag` of an agent (M-016 F-73, listed).
  - `review-baseline-budget` 0.96: `no-unit-list-in-question` (the same variance as M-016 `m016-t06`), and `session-summary-deferred`: the summary said "not reviewed yet: 16 of the 18 units" for the deferred units (variance: the reference names each `deferred` unit).
  - `review-baseline-workspace` 0.98: `finding-on-store-defect`: a lens cited `server.ts:14` with no folder and `record` rejected it (the path class of B-080), and the store defect reached no report row (variance).
  - `setup-no-ask` 0.80: `text-batch-1` (the setup variance of M-015 and M-016; not reached by an M-017 rule, a core case by the shared `src/` modules).

## Manual check

See `report.md` `## Manual check` ($4.54).

## Spend

$9.43 red and probe runs, $41.00 final runs, $4.54 manual check: $54.97 of the $100 cap.
