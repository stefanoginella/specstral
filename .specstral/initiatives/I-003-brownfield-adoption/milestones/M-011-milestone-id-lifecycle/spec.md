---
id: M-011
title: milestone id lifecycle
type: feature
rigor: lean
uat: yes
status: building
spec_hash: b674d07edefb25f05f0134711bd4c15e0c68e31149caccaa9fc3a1dcbc2abf09
ac_test_commits:
  - 9d7584665530a25458b7a86f1de2c443fe45a9b2 e6693e5042ac
  - 25e427a4a1de0b88abc1a9b54b65fb71d7297e66 b674d07edefb
---

## Goal

A milestone ID names one milestone for good, so a reference to it in a plan, a spec, a report, or a commit trailer never comes to mean another milestone or becomes a broken reference. Today the build order is the ID order, so a plan that adds a milestone before others must renumber them: the plan of M-006 moved the 3 `planned` review rows one ID down (M-006 meant adhoc-review, then review-gaps). And `specstral check` knows only the IDs of the current trees, so the rows that I-003 D-08 removed left 12 broken references, which block a clean check at the I-003 release (I-003 D-11). This is for every Specstral user who re-plans an initiative.

## Scope

- The spec first: `cli.md` `## CLI` (`status` order, `check` known IDs) and `setup-and-plan.md` `## plan`; then `src/`, its tests, the plan skill, plan smoke cases, and the rebuilt bundle.
- `status`: the build order of an initiative's milestones is the row order of its `## Milestones` table. A milestone folder with no row (a `check` error) follows the rows, in ID order.
- `plan`: a new milestone gets the next free ID from `specstral new M --in`, and its row goes where the build order puts it, among or after the `planned` full rows, never above an index row (D-01). `plan` can reorder full rows. It never renumbers a milestone.
- `plan` removes a `planned` full row of any type that the user drops with an initiative `D-##` that names its ID, and never reuses that ID (B-049).
- `check`: an ID that was a milestone row or a unit file or folder in any commit of the history is known (retired), and a reference to it gets no finding (D-02).

## Out of scope

- A `check` rule that finds a renumbered milestone (an ID whose slug changed in the history): this repo's history already holds such IDs (D-03).
- The removal of a milestone that has a folder (`defined` or later).
- `specstral renumber` (B-019), the ID scan speed (B-020), the ID scan false positives (B-025).
- A new row of `uat`: it still goes after the existing rows.

## Acceptance criteria

- AC-01: `specstral status` lists the milestones of an initiative in the row order of its `## Milestones` table, and its `Next:` line names the first milestone that is not done in that order, when a row with a higher ID stands above a row with a lower ID.
- AC-02: `specstral status` lists a milestone folder that has no row after the rows, in ID order, when such a folder exists.
- AC-03: `specstral check` reports no `reference` finding for a milestone ID that was a row of an initiative `plan.md` or a milestone folder in any commit of the history, when no current file, worktree, or ref holds it.
- AC-04: `specstral check` still reports a `reference` error for an ID, when the ID was never a row or a unit file or folder in the current trees or the history (for example, it appeared only in text).
- AC-05: `/specstral:plan` on an active initiative writes a new row above a `planned` full row, with the ID that `specstral new M --in` printed, and every existing row keeps its ID, when the user puts the new milestone before that row in the split.
- AC-06: `/specstral:plan` puts a new row below the last index row, and says so, when the user asks to place it above a milestone that has a folder.
- AC-07: `/specstral:plan` deletes a `planned` full row that the user drops and writes an initiative `D-##` that names the dropped ID, and a later `specstral new M --in` prints a higher ID, when the user drops the row in a re-plan.

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | A new row goes only among or after the `planned` full rows, never above an index row; `plan` can reorder full rows | The user's pick: an index row and its folder belong to `define`, and a new row above a defined milestone silently changes where `Next:` sends the user while an approved spec waits | Above any milestone not yet building; anywhere above a milestone that is not done |
| D-02 | A reference to a retired ID gets no finding | The user's pick: a text such as I-003 D-08 is a correct record, and a warning would stay in every `check` run | A `warn` line per reference |
| D-03 | No `check` rule for a renumbered milestone; the rule lives in the plan skill and `setup-and-plan.md` | The user's pick: this repo's history holds the IDs that the M-006 re-plan renumbered, so a history rule would flag them for good | A `check` rule with an allowlist or a cut-off |

## Amendments

- D-04: The AC-03 test checks an ID from the history of another ref with a report line that `main` holds; the first AC-test commit edited a line that only the side branch held, so the test failed whatever the code did.
