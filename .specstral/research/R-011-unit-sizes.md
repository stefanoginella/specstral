---
id: R-011
title: unit sizes
date: 2026-12-21
---

## Summary

Question (M-041, B-237): do the records of finished units show where the unit size caps should be? The caps on 2026-12-21: a quick has at most 3 ACs (a CLI error, rule `quick-acs`); a milestone soft-warns at about 8 ACs or about 10 tasks; the first `feature` milestone of an initiative has about 5 ACs at most; an initiative soft-warns at about 8 milestones.

Answer:

- The caps bind: 26 of 30 quicks sit at 3 ACs (4 at 2, none at 1), and 15 of 36 milestones sit at 8 ACs (median 7, one at 9).
- Size does not drive the rework: fix rounds are 0-2 for quicks and 1-2 for most milestones at every AC count. Findings follow rigor and the domain (security, workspace, prompts), not the AC count.
- No record shows a unit above the caps that failed, because almost none went above them: no quick over 3 ACs; one milestone at 9 ACs (M-035, a normal build). So the records show no strain at the caps, and no data above them.
- The quick cap changed the work twice: Q-004 merged two draft ACs into one, and Q-026 split its work into Q-026 and Q-027. No idea was routed to `plan` for the AC cap.
- Lean milestones of 5-8 ACs had the same fix rounds (1-2) as quicks of 2-3 ACs, with the same build flow (a test writer, an implementer, a review).
- Initiatives: 7, 11, 2, 3, 5, and 8 milestones. The one over the cap (I-004, 11) also had the most strain: 9 blockers of M-019 moved to a new milestone (M-023), and a milestone was added because records went over their cap (M-022).
- Not recorded: sessions, handoffs, compactions, or context limits per unit.

## Details

Method: two research agents read the records at commit b623a1a on 2026-12-21. Counts come from the `- AC-##:` lines of each `spec.md` or `## Spec`, the `- T-##:` lines of each milestone `plan.md`, and the unique `F-##` rows by severity in each `report.md`, its siblings, or the quick record. A finding's severity is the last one its table shows; quick counts include rejected findings. Fix rounds are read from the report text, so they are less exact (M-024 says 2 in one place and 3 in another).

### Quicks

30 quicks, all `released`; type `feature` except Q-007 and Q-015 (`guard`). Columns: ACs, rigor, review fix rounds, findings High/Medium/Low (no Critical in any quick), and a strain sign.

| Quick | ACs | Rigor | Fix rounds | H/M/L | Strain sign |
|---|---|---|---|---|---|
| Q-003 | 2 | lean | 1 | 0/1/2 | - |
| Q-004 | 3 | lean | 1 | 1/5/4 | D-01: two draft ACs merged to stay at 3 |
| Q-005 | 3 | strict | 2 | 0/15/10 | 8 lenses; an open blocker (F-25) |
| Q-006 | 2 | lean | 2 | 1/6/3 | - |
| Q-007 | 3 | lean | 1 | 0/0/2 | - |
| Q-009 | 3 | lean | 1 | 0/1/2 | - |
| Q-010 | 3 | lean | 2 | 0/14/5 | a blocker (F-18); gate-3 decisions |
| Q-012 | 3 | lean | 1 | 1/10/4 | - |
| Q-013 | 3 | lean | 2 | 0/11/4 | two gate-3 amendments |
| Q-014 | 3 | lean | 2 | 0/7/4 | gate-3 decisions |
| Q-015 | 3 | lean | 0 | 0/0/1 | - |
| Q-016 | 3 | lean | 1 | 0/3/12 | - |
| Q-017 | 3 | lean | 2 | 0/16/13 | a blocker (F-25); gate-3 decisions |
| Q-018 | 2 | lean | 2 | 0/7/6 | a gate-3 decision |
| Q-019 | 3 | lean | 0 | 0/1/1 | - |
| Q-020 | 3 | lean | 1 | 0/2/2 | three backlog rows in one quick |
| Q-021 | 3 | strict | 2 | 0/11/12 | a gate-3 re-approval |
| Q-022 | 3 | lean | 2 | 1/14/7 | two blocked findings |
| Q-023 | 3 | lean | 2 | 0/4/6 | - |
| Q-024 | 3 | lean | 1 | 0/4/7 | - |
| Q-025 | 3 | lean | 1 | 0/10/7 | - |
| Q-026 | 3 | lean | 1 | 0/6/3 | D-01: split for the 3-AC cap and one concern; the rest became Q-027 |
| Q-027 | 3 | lean | 1 | 0/3/1 | born from the Q-026 split |
| Q-028 | 3 | lean | 2 | 0/6/7 | - |
| Q-029 | 2 | lean | 1 | 0/3/4 | a gate-3 decision |
| Q-030 | 3 | lean | 2 | 0/11/8 | - |
| Q-031 | 3 | lean | 2 | 0/11/5 | - |
| Q-032 | 3 | lean | 1 | 0/6/1 | - |
| Q-033 | 3 | lean | 1 | 0/3/3 | - |
| Q-034 | 3 | lean | 2 | 0/4/2 | - |

- 3-AC quicks: mean 1.38 fix rounds (0-2), mean 12.1 findings (1-29). 2-AC quicks: mean 1.5 fix rounds, mean 8.3 findings. The spread inside the 3-AC group is wider than the gap between the groups; the most findings (Q-017 29, Q-005 25, Q-021 23, Q-022 22) come from prompt or `strict` work.
- 17 quicks have amendments; none added an AC.
- Routed-away ideas: the 4 commits `docs: add a backlog row for …` (c125d23, 4a8f473, 9f2702d, 6564df9; 2026-11-19 to 2026-12-02) name the unreleased-work rule or no rule, never the AC cap. No `roadmap.md` version has a routed row that names the AC cap.

### Milestones

36 `done` milestones (M-007 to M-009 were dropped; the IDs before M-003 have no folder). Type `feature` unless noted. Columns: ACs (amendment lines that name an AC), tasks, fix rounds, findings Critical+High/Medium/Low, and a strain sign. A first `feature` milestone of its initiative is marked with *.

| Milestone | Rigor | ACs | Tasks | Fix rounds | C+H/M/L | Strain sign |
|---|---|---|---|---|---|---|
| M-003* | lean | 5 (1) | - | 2 | 1/5/4 | - |
| M-004 | lean | 7 (2) | - | 2 | 1/12/8 | - |
| M-005 | lean | 6 (0) | - | 1 | 0/2/2 | - |
| M-006 | lean | 8 (1) | - | 1 | 0/4/6 | - |
| M-010 | lean | 6 (1) | - | 1 | 0/8/6 | - |
| M-011 | lean | 7 (1) | - | 1 | 0/2/2 | - |
| M-012 | strict | 3 (1) | 4 | 1 | 0/7/9 | - |
| M-013* | strict | 6 (2) | 8 | 2 | 2/20/22 | - |
| M-014 | strict | 8 (2) | 6 | 2 | 1/30/28 | an evals sibling |
| M-015 | strict | 8 (0) | 6 | 4 | 8/53/7 | 2 siblings; the most fix rounds |
| M-016 | strict | 8 (0) | 6 | 3 | 5/62/7 | an evals sibling |
| M-017 | lean | 7 (1) | - | 2 | 1/13/8 | - |
| M-018 | lean | 8 (1) | - | 2 | 0/13/3 | - |
| M-019 | strict | 8 (4) | 9 | 2 | 7/46/46 | 2 siblings; 9 blockers moved to M-023 |
| M-020 | lean | 8 (0) | - | 2 | 1/6/7 | - |
| M-021 | strict | 8 (3) | 5 | 2 | 1/35/19 | an evals sibling |
| M-022 | lean | 8 (1) | - | 2 | 1/4/5 | added for records over their cap |
| M-023 | strict | 7 (0) | 7 | 2 | 4/21/9 | born from the M-019 blockers |
| M-024* | strict | 7 (1) | 5 | 2-3 | 1/45/15 | - |
| M-025 | strict | 8 (1) | 3 | 2 | 4/32/40 | - |
| M-026* | lean | 5 (0) | - | 2 | 0/4/4 | - |
| M-027 | lean | 5 (0) | - | 1 | 0/8/6 | - |
| M-028 | strict | 5 (1) | 2 | 2 | 0/18/19 | - |
| M-029* | lean | 5 (0) | - | 1 | 0/6/8 | - |
| M-030 | lean | 8 (0) | - | 2 | 0/11/11 | - |
| M-031 | lean | 6 (0) | - | 2 | 0/14/9 | - |
| M-032 | lean | 8 (0) | - | 1 | 0/9/7 | - |
| M-033 | strict | 6 (1) | 2 | 2 | 0/18/16 | - |
| M-034 (guard) | lean | 7 (0) | - | 0 | 0/1/5 | an evals sibling |
| M-035* | strict | 9 (1) | 8 | 2 | 0/13/13 | the most ACs |
| M-036 (docs) | lean | 7 (0) | - | 1 | 0/4/5 | - |
| M-037 | strict | 8 (4) | 8 | 2 | 3/21/9 | - |
| M-038 | lean | 7 (3) | - | 1 | 0/8/6 | - |
| M-039 | lean | 7 (0) | - | 1 | 1/3/5 | - |
| M-040 | lean | 8 (0) | - | 1 | 0/4/5 | - |

- AC counts: 3 (1 milestone), 5 (6), 6 (5), 7 (8), 8 (15), 9 (1). Tasks: at most 9 (M-019), none at 10.
- First `feature` milestones: M-003 5, M-013 6, M-024 7, M-026 5, M-029 5, M-035 9. The three over about 5 are `strict` and had 2 to 3 fix rounds, as the others.
- Findings: lean milestones of 7-8 ACs had about 15-30, `strict` ones about 35-110. Critical and High findings sit in the security and workspace milestones (M-015, M-016, M-019, M-023, M-025), not in the largest ones by AC count.
- The evals siblings hold eval triage, a repo rule of `testing.md`, so they are no sign of a milestone that was too big.

### Initiatives

| Initiative | Milestones | Changes |
|---|---|---|
| I-003 | 7 | M-007 to M-009 moved to the new I-004 (I-003 D-08) |
| I-004 | 11 | M-023 added for the M-019 blockers (D-18), M-022 for record size (D-19), reordered (D-20) |
| I-005 | 2 | - |
| I-006 | 3 | - |
| I-007 | 5 | - |
| I-008 | 8 | - |

## Sources

- `.specstral/quick/Q-*.md`, `.specstral/initiatives/*/plan.md`, and `.specstral/initiatives/*/milestones/M-*/spec.md`, `plan.md`, `report*.md`, at commit b623a1a (2026-12-21).
- `git log --all --grep='add a backlog row for'` (2026-12-21).
