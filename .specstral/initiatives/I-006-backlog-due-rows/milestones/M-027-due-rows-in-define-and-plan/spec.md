---
id: M-027
title: due rows in define and plan
type: feature
rigor: lean
uat: no
status: building
spec_hash: 5b16de5b8bc3e985037a6e9e856229e09ce8a82e7ad34018bb1990bcd5d692c0
ac_test_commits:
  - 2a61b33e02856c5df31c98892c193403d6b334f0 5b16de5b8bc3
---

## Goal

A backlog row that waits on a milestone or a date reaches the command that can take it (B-167, I-006 D-05). Since M-026, `specstral status` names a due row and the command that takes it, but neither `define` nor `plan` reads a due field: the user runs the named command, and the row is not mentioned. For the solo developer who parks work until a milestone starts or a date comes: `define M-###` names each row due at its milestone, the first batch of `plan` names each row due by date or at a `done` milestone, and a re-plan that drops a milestone names each row due at it. Each named row is taken, kept, or rejected, and the unit's commit applies the choice. This is the second slice of I-006; release gate 2 comes in M-028.

## Scope

- `define M-###`: its first interview batch names each `## Backlog` row with `(due M-###)` for its milestone, at its first define and at a re-define (D-01, D-04).
- `plan`: its first batch names each row due by date (today or earlier, by the local date, M-026 D-03) or at a `done` milestone (D-02), next to the roadmap match; a re-plan that drops a full row names each row due at it (D-03).
- The choices and their effect at the unit's commit: take, keep, or reject (D-01); for a row of a dropped milestone, take into another milestone row, keep with no due field, or reject (D-03). The recommended choice of each row (D-04).
- The rows are read on the default branch and on the active initiative branch, and a taken or rejected row that only the other branch holds stays there and is named in the summary, as for the roadmap match (`roadmap-match.md`).
- The contracts and prompts: `roadmap-match.md`, the `define` and `plan` skills, `architecture/setup-and-plan.md`, `architecture/define-build-uat.md`; the user docs (`docs/commands.md`); the eval cases. No CLI change.

## Out of scope

- Release gate 2 names the due rows and the roadmap rows that the release touches: M-028.
- `quick` names no due row (I-006 D-05).
- A new due value for a kept row (D-01), and the rows due at a full row that a re-plan edits: its `define` names them (D-03).
- A row due at a `defined` or `building` milestone in `plan`: `status` sends it to that milestone's `define` (M-026 D-04).

## Acceptance criteria

- AC-01: The first interview batch of `define M-###` names each `## Backlog` row whose due field is `(due M-###)` with its `B-###` and its text, and asks for each one take, keep, or reject, with take recommended, when `roadmap.md` holds such a row on the default branch or the initiative branch, at a first define and at a re-define; it names no row due at another milestone or by date, and asks no due-row question when no row is due at the milestone.
- AC-02: After the define commit, the `## Scope` of `spec.md` names the `B-###` of each taken row and `roadmap.md` no longer holds it, a rejected row is gone too, and a kept row and every other row are unchanged, when the user answered the due-row question and approved the milestone.
- AC-03: The first batch of `plan` names each `## Backlog` row due by a date that is today or earlier, by the local date, or at a `done` milestone, with its `B-###` and its text, and asks for each one take, keep, or reject, with take recommended for a row that fits the initiative idea and keep for the others; it names a row that is due and also matches the idea only once, and names no row with a later date, a milestone that is not `done`, or no due field.
- AC-04: After the plan commit, the initiative `plan.md` holds the facts of each taken due row and `roadmap.md` no longer holds the row, a rejected row is gone too, and a kept row and every other row are unchanged, when the user answered the first batch.
- AC-05: When `plan` drops a `planned` full row of the active initiative, it names each `## Backlog` row due at that milestone with its `B-###` and its text, and asks for each one take into another milestone row, keep with no due field, or reject; after the plan commit, a taken row's facts are in that milestone row and the row is gone from `roadmap.md`, a kept row is the same row without its due field, and a rejected row is gone.

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | A due row named in `define` or `plan` gets the choices take, keep, or reject; a kept row keeps its due field | The user's pick: judgment: the same item form as release gate 2 (I-006 D-06); a row kept at `define` stays in `status` until its milestone is `done`, then `plan` names it again | Take or keep only; keep with a new due value or none |
| D-02 | The first batch of `plan` also names the rows due at a `done` milestone | The user's pick: judgment: `status` sends these rows to `/specstral:plan` (M-026 D-05), so `plan` must show them | Only the rows due by a past date |
| D-03 | A re-plan names the rows due at a full row that it drops: take into another milestone row, keep with no due field, or reject; the rows due at a full row that it edits wait for that milestone's `define` | The user's pick: judgment: a dropped ID is retired, so a row due at it never shows again; `define` names the rows of a milestone that stays | Also the rows due at an edited full row; none |
| D-04 | The recommended choice: take in `define`; in `plan`, take for a row that fits the initiative idea, else keep | The user's pick: judgment: the due field records where the user meant the work to go; "use your recommendations for the rest" applies it | Keep, always; the session's judgment per row |
