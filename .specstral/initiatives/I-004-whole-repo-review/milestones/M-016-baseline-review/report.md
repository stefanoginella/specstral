---
id: M-016
---

## Checklist

- [x] T-01: Update the product contracts, `glossary.md`, and `testing.md` (Approach, first item): written by the session: the new area file `architecture/baseline-review.md` (verb, units, findings, flow, report), pointers in `architecture.md`, `adhoc-review.md`, `review.md`, `cli.md` (verbs 7), `secrets.md`, `setup-and-plan.md` (D-12), `project-files.md`, `workspace.md`; 4 glossary terms; 5 `testing.md` protection cells; D-13 to D-17; `specstral check` 0 errors
- [ ] T-02: Add `specstral baseline scan` and `units` in `src/`, their unit tests' helpers, and the rebuilt `plugin/bin/specstral`
- [ ] T-03: Add `specstral baseline record` and `report`, and the size refusal's `Next:` line of `specstral target`; rebuilt bundle
- [ ] T-04: Add `references/baseline-review.md`, the `--baseline` invariant of `skills/review/SKILL.md`, the explorer return lines, the setup summary line, the writers row, and the README section
- [ ] T-05: Add the eval fixture states and cases of `## Test design`, and the hub rows of the reach map
- [ ] T-06: Run the reached eval cases and the core cases under the user's cost cap, triage each run under 1.00, and run the manual check
- [ ] review
- [ ] verify

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-13 | `baseline scan` refuses a scope whose state is finished, `Next:` the run folder to delete for a new run | A finished run holds the user's report and F-## IDs; the rerun of a finished scope is M-020 | Replace the state and the report silently |
| D-14 | The state and the report's `## Details` hold no quote: the location points to the line, and each rationale quote is cut to its `file:line` | The plan's state holds "never a line of code", and a quote of a secret line is the riskiest text | Store the lens quote for `## Details` as the ad-hoc report does |
| D-15 | A baseline lens brief asks a `fix:` line per finding, and `record` stores it for `## Details` and the handoff files | The CLI renders the report, so the suggested fix must come in the agent's return | The session writes each fix in prose after the run |
| D-16 | A Medium-only handoff file is `baseline-<slug>-<group fingerprint>.md`, not `-g-##.md` | A resumed run renumbers groups; the fingerprint keeps each file name stable across sessions | `g-##` by group order |
| D-17 | Every fingerprint ends with `:<n>` (`:1` for the first equal line), the counter over all lines of the file with the same hash; hits count per area for each of its units | GitHub's form, stable whichever line is flagged; one hint count per area keeps the riskiest area's units together | A counter only on repeats; hits per lens group |
| D-18 | The eval cost cap of this build: $250 | The user's pick (2026-11-25) | $150; $400 |
