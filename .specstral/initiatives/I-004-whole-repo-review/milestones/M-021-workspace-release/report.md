---
id: M-021
---

## Checklist

- [x] T-01: the contracts: `architecture/workspace-release.md`, the pointer lines in `release-and-quick.md` and `workspace.md`, the fixed write form in `workspace-flow.md`, the verb in `cli.md`, and the `testing.md` risk rows
- [x] T-02: the verb `specstral workspace release <ID>` of AC-01, its detection rules and refusals, and the rebuilt bundle
- [x] T-03: the eval `gh` stand-in: the merge-method and rule reads, `pr ready`, `pr merge` into the local bare remote with its refusal and queue modes, and the release calls
- [x] T-04: `plugin/references/release-workspace.md`, the release skill lines of AC-02 to AC-08, and the hub-map entries
- [x] T-05: the evals of D-11 under the $30 cap, triaged in `report-evals.md`, and the manual check
- [ ] review
- [ ] verify

## AC tests

- 9461119: node --test test/workspace-release.test.ts test/eval-gh-merge.test.ts → 22 failing: 20 on the missing `workspace` verb (AC-01), 2 on the missing `pr ready` and `pr merge` of the gh stand-in (AC-03, AC-07); the 3 eval cases: graders and scaffolds checked offline, their run is T-05
- 02a802f: offline re-score of the 9 kept m021 runs; node scripts/check-evals.ts → green: the D-14 grader fixes only; the 3 false fails of `gate-before-client-write` and the 3 of `gate-squash-note` now pass, and hand-made pre-gate writes and a gate with no note still fail

## Evals

The eval runs and their triage: [report-evals.md](report-evals.md).

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-12 | The verb reads the client facts (tags, version file, changelog) at the client default branch, not at the client branch tip | The client release commit on the client branch sets the next version and adds its changelog heading, so a read there on a resume would take the next version as the current one and bump twice | The client branch tip (the plan's first approach) |
| D-13 | The gate-2 `D-##` row of the client merge also names the client tag, and a resume takes the tag and version from it | The user's pick (2026-11-30): after the client tag, the verb reads it as the latest tag and proposes the next version, so a resume from the verb would make a second tag | The verb prints a tag on the merged client branch as done (misses squash merges); leave the gap |
| D-16 | The client start gate (`workspace-branch`) accepts a merge of the client default branch into the client branch: a merge commit whose parents after the first are in the default branch's history (review finding F-01) | The user's pick (2026-11-30): one rule covers the D-09 sync and client step 1, with no record write | The release writes each such merge commit in the initiative's `## Client commits` (an extra root commit at each quick release) |
| D-18 | The eval cap of M-021 rises from $30 (D-11) to $50 for the reruns after review round 1 | The user's pick (2026-11-30): the reruns of the 3 cases and about 3 new cases need about $15 to $18, and $5.46 was left | $40; keep $30 and list the rest as unproven blockers |
