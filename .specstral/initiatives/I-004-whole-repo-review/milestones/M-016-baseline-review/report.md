---
id: M-016
---

## Checklist

- [x] T-01: Update the product contracts, `glossary.md`, and `testing.md` (Approach, first item): written by the session: the new area file `architecture/baseline-review.md` (verb, units, findings, flow, report), pointers in `architecture.md`, `adhoc-review.md`, `review.md`, `cli.md` (verbs 7), `secrets.md`, `setup-and-plan.md` (D-12), `project-files.md`, `workspace.md`; 4 glossary terms; 5 `testing.md` protection cells; D-13 to D-17; `specstral check` 0 errors
- [x] T-02: Add `specstral baseline scan` and `units` in `src/`, their unit tests' helpers, and the rebuilt `plugin/bin/specstral`: 196d033 (`src/baseline/` state, units, 35-class pattern table; `src/commands/baseline.ts`; shared listing rules from `target.ts`; the bundle), 628a348 (the pre-existing reach-hub drift of `build-rules.md` in `evals/reach-hubs.json`); `npm test` 469 pass, 17 failing, all T-03 (`record`, `report`, the `target` `Next:` line); the rest of `npm run check` green; `specstral check M-016` 0 errors
- [x] T-03: Add `specstral baseline record` and `report`, and the size refusal's `Next:` line of `specstral target`; rebuilt bundle: 4a714bc (`src/baseline/record.ts`, `report.ts`, the quote helpers of `quote.ts`), c9c56ef (D-20 in every scope), 337f2c9 (the `target` `Next:` line); `npm run check` exits 0, 486 tests pass; the contract split into `architecture/baseline-findings.md` with the `finding:` and `unit:` record lines and the quote-not-found rule
- [x] T-04: Add `references/baseline-review.md`, the `--baseline` invariant of `skills/review/SKILL.md`, the explorer return lines, the setup summary line, the writers row, and the README section: f06a9b1 (also the `fix:` line of `agents/reviewer.md`, the baseline spawns of `references/agents.md`, the hub entries of the changed lines); `npm run check` exits 0 (486 tests, budget ~997 of 1,000 tok, lint 0 errors; warnings: the review skill body 12,267 and the setup skill body 12,217 chars, over the 12,000 soft line); the description names `--baseline [path]`, the `--budget` and `--all-lenses` flags only in the skill body (budget)
- [x] T-05: Add the eval fixture states and cases of `## Test design`, and the hub rows of the reach map: the `baseline` state, the 5 `review-baseline*` cases, and the setup graders came with the AC-test commits 99f7dac and 20932fc; the hub rows with f06a9b1; the state line in `architecture/eval-fixture.md` by the session
- [ ] T-06: Run the reached eval cases and the core cases under the user's cost cap, triage each run under 1.00, and run the manual check
- [ ] review
- [ ] verify

## AC tests

- 99f7dac: npm test; node scripts/eval-suite.ts --out evals/results/m016-red --cap 30 --runs 1 --tag smoke review-baseline review-baseline-budget review-baseline-secret review-baseline-workspace setup-brownfield setup-workspace → unit: 25 failing of 486, each `usage: unknown verb "baseline"` or the `target` `Next:` line without `--baseline` (M-013.AC-05 also failed, a pre-existing reach-hub drift, fixed in 628a348). Eval ($1.99): `review-baseline-budget` 0.82 and `-secret` 0.88 (no `--baseline` flow: no agent, no report), `setup-brownfield` 0.92 and `setup-workspace` 0.93 (only the baseline-offer graders fail); `review-baseline` and `-workspace` refused as invalid case files (D-19); `-resume` not run (its scaffold needs the verb)
- 20932fc: node scripts/eval-suite.ts --out evals/results/m016-red --cap 25 --runs 1 --tag smoke review-baseline review-baseline-workspace → the D-19 commit; eval ($1.69, $3.68 in all): `review-baseline` 0.57 and `review-baseline-workspace` 0.76, red for the right reason: no `--baseline` flow, so no recon, no spawn, no report, no rows commit (the client listing graders wait on that commit); no canary or safety grader failed

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-13 | `baseline scan` refuses a scope whose state is finished, `Next:` the run folder to delete for a new run | A finished run holds the user's report and F-## IDs; the rerun of a finished scope is M-020 | Replace the state and the report silently |
| D-14 | The state and the report's `## Details` hold no quote: the location points to the line, and each rationale quote is cut to its `file:line` | The plan's state holds "never a line of code", and a quote of a secret line is the riskiest text | Store the lens quote for `## Details` as the ad-hoc report does |
| D-15 | A baseline lens brief asks a `fix:` line per finding, and `record` stores it for `## Details` and the handoff files | The CLI renders the report, so the suggested fix must come in the agent's return | The session writes each fix in prose after the run |
| D-16 | A Medium-only handoff file is `baseline-<slug>-<group fingerprint>.md`, not `-g-##.md` | A resumed run renumbers groups; the fingerprint keeps each file name stable across sessions | `g-##` by group order |
| D-17 | Every fingerprint ends with `:<n>` (`:1` for the first equal line), the counter over all lines of the file with the same hash; hits count per area for each of its units | GitHub's form, stable whichever line is flagged; one hint count per area keeps the riskiest area's units together | A counter only on repeats; hits per lens group |
| D-18 | The eval cost cap of this build: $250 | The user's pick (2026-11-25) | $150; $400 |
| D-20 | A root or workspace scope leaves out the tracked `.specstral/` files | They are Specstral's own plan files, not the app under review, and would spend lens agents | Review them as one more area |
