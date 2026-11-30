---
id: M-021
---

## Checklist

- [x] T-01: the contracts: `architecture/workspace-release.md`, the pointer lines in `release-and-quick.md` and `workspace.md`, the fixed write form in `workspace-flow.md`, the verb in `cli.md`, and the `testing.md` risk rows
- [ ] T-02: the verb `specstral workspace release <ID>` of AC-01, its detection rules and refusals, and the rebuilt bundle
- [ ] T-03: the eval `gh` stand-in: the merge-method and rule reads, `pr ready`, `pr merge` into the local bare remote with its refusal and queue modes, and the release calls
- [ ] T-04: `plugin/references/release-workspace.md`, the release skill lines of AC-02 to AC-08, and the hub-map entries
- [ ] T-05: the evals of D-11 under the $30 cap, triaged in `report-evals.md`, and the manual check
- [ ] review
- [ ] verify

## AC tests

- 9461119: node --test test/workspace-release.test.ts test/eval-gh-merge.test.ts → 22 failing: 20 on the missing `workspace` verb (AC-01), 2 on the missing `pr ready` and `pr merge` of the gh stand-in (AC-03, AC-07); the 3 eval cases: graders and scaffolds checked offline, their run is T-05

## Blockers

- Gate 3: the user stopped the build before the T-02 implementer. Open question: a resume after the client tag reads the new tag as the latest one and proposes the next version (`v1.4.3 -> v1.4.4`). Record the client tag in the gate-2 `D-##` row (`client merge after the root merge: <method>, tag <tag>`) and have a resume take the tag from that row, in `workspace-release.md` `## Order` and `## Resume`?

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-12 | The verb reads the client facts (tags, version file, changelog) at the client default branch, not at the client branch tip | The client release commit on the client branch sets the next version and adds its changelog heading, so a read there on a resume would take the next version as the current one and bump twice | The client branch tip (the plan's first approach) |
