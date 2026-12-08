---
id: M-028
---

## Checklist

- [x] T-01: Update the contracts: `architecture/release-and-quick.md` `## release` and `architecture/combined-release.md` `## Gate 2` and `## Resume`, by D-01 to D-06 (the session: implementers edit no `.specstral/` file)
- [ ] T-02: Update the prompts: the `release` skill, `release-combined.md`, `release-order.md` step 2; `docs/commands.md`; the eval hub and reach map rows of the new case; `npm run check` green
- [ ] review
- [ ] verify

## AC tests

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-07 | The eval runs of M-028 stay under a $40 cap | The user's pick (2026-12-08): the red run, each reached release case once, the core cases, the AC cases at 2 runs, and about 2 rerun rounds | $60 (a third rerun round); $25 (some reached cases wait for the full suite) |
