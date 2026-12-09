---
id: M-029
title: quick rows
type: feature
rigor: lean
uat: no
status: building
spec_hash: 15f6cdfbf91bcde14f23fcc3fa51f5e079a116cd3fe5406fcc05102a22dd1cb8
ac_test_commits:
  - d843a4fd3550603b45645ad7830b983c0ba4e569 15f6cdfbf91b
---

## Goal

The user queues small work in order, by hand: a `Quick:` row in `## Next` of `roadmap.md` points at the backlog rows that one quick takes, `/specstral:quick` starts from it and removes it with the rows that it closes, `specstral check` flags a pointer to a backlog row that is gone, and `specstral status` names the first Next row when no unit is open. Today `## Next` holds only initiative rows, and `quick` refuses an idea that matches one, so quick work has no place in the order. This is the first slice of I-007: the row works by hand before `/specstral:triage` (M-030) writes it.

## Scope

- The Next row contract (`architecture/file-contracts.md`): a `Quick:` pointer row, `- Quick: <short title> (B-###, B-###)`, which may name no backlog row, and an initiative row with no mark (I-007 D-02, D-03); the `## Next` comment of `plugin/templates/roadmap.md` shows both forms.
- B-177: the `## Backlog` comment of `plugin/templates/roadmap.md` points at the due rule of `references/close.md` (the milestone of a due field must exist).
- `specstral check`: a Next row that names a backlog row that `## Backlog` does not hold (D-03).
- `quick`: an optional input; a `Quick:` row passes the roadmap rule, and the quick takes its backlog rows and updates or removes the row (D-01, D-02). `quick` becomes a writer of `Quick:` rows of `## Next`, only to remove IDs and rows.
- `specstral status`: the `Roadmap:` line (I-007 D-07, D-04), and the `/specstral:status` answer that explains it.
- The writers table (`references/writers.md`, `architecture/project-files.md`), the area files that hold these contracts (`file-contracts.md`, `cli.md`, `release-and-quick.md`, `commands.md`), the user docs, and the eval cases of `quick` and `status`.

## Out of scope

- A command that writes a `Quick:` row: M-030.
- `plan` and the new Next rows, an initiative row that names backlog rows included: M-031.
- Release gate 2 and its promote: M-033.
- Quick rows in `## Later` (I-007 D-03).
- An edit of an initiative row of `## Next` by `quick`: its stale ID is a `check` warning (D-02, D-03).

## Acceptance criteria

- AC-01: `specstral check` prints one warning on the line of a `## Next` row of `roadmap.md` for each `B-###` that the row names and `## Backlog` does not hold, with a `Next:` that says to remove the ID from the row, or to remove the `Quick:` row when no ID is left, and exits with code 0 when there is no other error, when a `Quick:` row or an initiative row names that ID, written out or as an end of a `B-### to B-###` range; it prints no such warning when each named ID is a backlog row.
- AC-02: `specstral status` prints one line `Roadmap: <short row> → <command>` for the first row of `## Next`, before any `Due:` line and with an unchanged `Next:` line, when no unit is open and no unmerged branch exists: for a `Quick:` row the whole row and `/specstral:quick`, for an initiative row its text before the first `: ` (the whole row with no `: `) and `/specstral:plan`; it prints no `Roadmap:` line with an open unit or an unmerged branch (an explore branch included), with an empty `## Next`, or with no `roadmap.md`; and the `/specstral:status` answer names that row and its command.
- AC-03: `/specstral:quick` takes the first `Quick:` row of `## Next` with no input, or the `Quick:` row that its input matches by meaning: it passes the roadmap rule, its gate 1 names the row and each backlog row that the row names with its text, and its close commit removes the `Quick:` row and each named backlog row, when its ACs cover each named row in full (or the row names none); with no input and no `Quick:` row, it asks for the idea and creates no unit or branch.
- AC-04: The close commit of a quick removes each backlog row that the quick takes from each `Quick:` row that names its ID, keeps such a row with the IDs that are left, removes a `Quick:` row with no ID left, and changes no initiative row of `## Next`, when the quick's ACs cover only part of the backlog rows of its `Quick:` row (gate 1 names the rows that are left), or when it takes a backlog row that a `Quick:` row names through the backlog match.
- AC-05: `plugin/templates/roadmap.md` shows, in its `## Next` comment, a `Quick:` row with backlog IDs and an initiative row with no mark, and in its `## Backlog` comment, that the milestone of a due field must exist, with a pointer to the due rule of `references/close.md`, when a reader opens the template.

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | `/specstral:quick` with no input takes the first `Quick:` row of `## Next`; an input that matches a `Quick:` row by meaning takes that row; with no input and no `Quick:` row, the quick asks for the idea. The usage input becomes optional | The user's choice: one short command, the I-007 D-07 example line `Roadmap: Quick: <title> → /specstral:quick` has no input, and a row that names no backlog row still works | The `Roadmap:` line names the row's IDs as a new input form (`/specstral:quick B-141 B-151`); text only, the row's title typed by the user |
| D-02 | The pointers follow the backlog: a backlog row that a quick takes leaves each `Quick:` row that names its ID, a `Quick:` row leaves when no ID is left (a row that named none leaves with its quick), and gate 1 names the rows that are left; the quick edits no initiative row | The user's choice: a partial quick keeps its rest in the order, and no `Quick:` pointer goes stale; an initiative row and its brackets belong to `plan` (M-031) | The `Quick:` row always leaves with its quick, its left rows stay only in `## Backlog`, and stale pointers wait for `check` |
| D-03 | A Next row that names a `B-###` that `## Backlog` does not hold is a `check` warning on its line, whose `Next:` names the fix; every written-out ID is read, and a `B-### to B-###` range checks its two ends | The user's choice: a stale pointer loses no work, and an error would stop the close of every command, also of one that is no writer of `## Next` | An error (exit 1), so every close fixes the row first |
| D-04 | The `Roadmap:` line is `Roadmap: <short row> → <command>`: a `Quick:` row whole, an initiative row up to its first `: `; it shows only when the `Next:` line is the "Otherwise" row of the status table, not on an explore branch, before the `Due:` lines | The user's choice: one terminal line, "no open unit" of I-007 D-07, and M-026.AC-03 (the `Due:` lines directly before `Next:`) stays true | The full row text (this repo's Next row is about 250 chars); the line after the `Due:` lines, which supersedes M-026.AC-03 |
