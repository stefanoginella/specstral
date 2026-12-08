---
id: M-028
---

## Checklist

- [x] T-01: Update the contracts: `architecture/release-and-quick.md` `## release` and `architecture/combined-release.md` `## Gate 2` and `## Resume`, by D-01 to D-06 (the session: implementers edit no `.specstral/` file)
- [x] T-02: Update the prompts: the `release` skill, `release-combined.md`, `release-order.md` step 2; `docs/commands.md`; the eval hub and reach map rows of the new case; `npm run check` green: 82968fd, debca0e, d813945 (the release skill body cut to 11,977 chars: the failed-deploy stop moved to `release-order.md` step 5, the order and done-when point to `release-order.md`)
- [ ] review
- [ ] verify

## AC tests

- 29009b1: node scripts/eval-suite.ts --out evals/results/m028-red --cap 10 --runs 1 --tag smoke --lanes 4 release-due-rows release-quick release-combined release-roadmap-closed → $1.66: `release-due-rows` 0.53 (gate 2 has no due item: B-001, B-007 not named and no keep recommended; B-002 shows in the old-backlog item, not the due item; the release commit does not promote B-001 to a new `## Next`), `release-quick` 0.83 and `release-combined` 0.93 (no due item: B-001 not named with keep recommended); `release-roadmap-closed` 1.00, green: the AC-04 and AC-05 graders pass by design while no due item exists (B-002 shows once, in the remove-or-keep item), and the run named no untouched row; `release-quick` also failed the old grader `main-into-initiative`: a wrong reason, the scaffold's new `roadmap.md` on main meets a deleted `roadmap.md` on `i-002-tags` in the initiative sync (modify/delete conflict, reproduced in a temp folder)
- 7a81138: node scripts/eval-suite.ts --out evals/results/m028-red2 --cap 2 --runs 1 --tag smoke --lanes 1 release-quick (in a temp worktree of 955314e, the prompts before T-02, with the scaffold of 7a81138) → $0.35: `release-quick` 0.78 (no due item: B-001 not named once with keep recommended; B-002, due at a released milestone, named); `main-into-initiative` passes after the D-08 fix

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-07 | The eval runs of M-028 stay under a $40 cap | The user's pick (2026-12-08): the red run, each reached release case once, the core cases, the AC cases at 2 runs, and about 2 rerun rounds | $60 (a third rerun round); $25 (some reached cases wait for the full suite) |
