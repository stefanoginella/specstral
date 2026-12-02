---
id: M-024
---

## Checklist

- [x] T-01: the contracts: `architecture/combined-release.md` (new area file), the pointer lines in `release-and-quick.md`, `git.md` (the `release-q-…` row), `workspace-release.md`, and `architecture.md`, the `status` lines and rows 3 and 9 in `cli.md`, git 2.38 in `architecture.md` `## Environments` and `README.md`, and the `testing.md` risk row
- [ ] T-02: `specstral status`: the `release-q-…` branches, the done quicks of the unmerged quick branches with their `Next:` line, and the set of a stopped combined release (rows 3 and 9); rebuild the bundle (AC-01, AC-06)
- [ ] T-03: the `release` skill and the start routine: the set checks, the trial merge and conflict question, the gate-2 list, the order, the quick PR closes, and the resume; the eval hub and reach map rows of the new cases (AC-02 to AC-05, AC-07)
- [ ] review
- [ ] verify

## AC tests

- 2af2676: npm test → 3 failing of 775: no `Q-### done` line and `Next: git switch` on the default branch (AC-01); `Next: /specstral:release Q-003` from one trailer and `git switch` on a `release-q-…` branch with `version_scheme: none` (AC-06); the 7 `release-combined` eval cases (AC-02 to AC-05, AC-07): Ruby `YAML.load_file` loads each, each scaffold run once, 184 grader matches against simulated release listings and the scaffold states (which fail every release-result grader); their run is part of T-03

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-07 | The combined release lives in its own area file, `architecture/combined-release.md`, with a pointer line in `release-and-quick.md` `## release` | `release-and-quick.md` holds 10,319 chars of a 12,000 cap, and the combined release adds about 6,000; `workspace-release.md` set the pattern | All of it in `release-and-quick.md` `## release` (the plan's first approach: over the cap) |
| D-08 | The no-ID combined `Next:` line is part of row 9 of the `status` table, not a new row | Row 9 already holds the situation (the current branch is not an unmerged unit branch), and the row numbers stay, which other files cite | A new row between 8 and 9 (renumbers rows 9 and 10) |
| D-09 | The eval runs of M-024 stay under a $40 cap | The user's pick (2026-12-02): the 7 new cases at 3 runs each, the reached and core cases once, and one rerun round after the review fixes | $25 (no room for reruns); $60 |
