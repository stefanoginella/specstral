---
id: M-021
---

## Checklist

- [x] T-01: the contracts: `architecture/workspace-release.md`, the pointer lines in `release-and-quick.md` and `workspace.md`, the fixed write form in `workspace-flow.md`, the verb in `cli.md`, and the `testing.md` risk rows
- [x] T-02: the verb `specstral workspace release <ID>` of AC-01, its detection rules and refusals, and the rebuilt bundle
- [x] T-03: the eval `gh` stand-in: the merge-method and rule reads, `pr ready`, `pr merge` into the local bare remote with its refusal and queue modes, and the release calls
- [x] T-04: `plugin/references/release-workspace.md`, the release skill lines of AC-02 to AC-08, and the hub-map entries
- [ ] T-05: the evals of D-11 under the $30 cap, triaged in `report-evals.md`, and the manual check
- [ ] review
- [ ] verify

## AC tests

- 9461119: node --test test/workspace-release.test.ts test/eval-gh-merge.test.ts → 22 failing: 20 on the missing `workspace` verb (AC-01), 2 on the missing `pr ready` and `pr merge` of the gh stand-in (AC-03, AC-07); the 3 eval cases: graders and scaffolds checked offline, their run is T-05

## Evals

The eval runs and their triage: [report-evals.md](report-evals.md).

## Blockers

- Gate 3: two grader false fails in the new eval cases (AC-test files of 9461119): `gate-before-client-write` matches a write word in a Bash call's `description` and across commands (3 runs flagged pure reads), and `gate-squash-note` requires the literal "AC-test commit" where all 3 runs give the note as "the test-first commit … stays only on the client branch". Change both graders (test-writer proposal), then re-score the kept runs offline?

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-12 | The verb reads the client facts (tags, version file, changelog) at the client default branch, not at the client branch tip | The client release commit on the client branch sets the next version and adds its changelog heading, so a read there on a resume would take the next version as the current one and bump twice | The client branch tip (the plan's first approach) |
| D-13 | The gate-2 `D-##` row of the client merge also names the client tag, and a resume takes the tag and version from it | The user's pick (2026-11-30): after the client tag, the verb reads it as the latest tag and proposes the next version, so a resume from the verb would make a second tag | The verb prints a tag on the merged client branch as done (misses squash merges); leave the gap |
