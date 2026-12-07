---
id: I-006
title: backlog due rows
status: active
---

## Summary

Backlog rows that wait on a milestone or a date get a due field and readers. A `## Deferred` row of `roadmap.md` has no ID, no rule that writes it, and no reader, so no unit can trace or take it. This initiative replaces it with an optional `(due <YYYY-MM-DD or M-###>)` field on a `## Backlog` row (D-03), for the solo developer who parks work until a milestone starts or a date passes. Old `## Deferred` rows get no move, since no install has any (D-02). A new row gets a due field only when the deferral names a known point (D-04).

Readers: `check` refuses an unreal date or an `M-###` that does not exist; `status` names each due row; `define` and `plan` name the rows due at their milestone, and `plan`'s first batch also the rows due by a past date (D-05); release gate 2 names the rows due at the released milestone or by a past date, with keep, reject, or promote (D-06), and no roadmap row that the release does not touch (B-170).

Milestones, in build order: M-026 due-field (`lean`), M-027 due-rows-in-define-and-plan (`lean`), M-028 due-rows-at-release (`strict`: release gate 2 is the yes before the pushes, the merge, and the tag, a `testing.md` risk of P×I 6).

## Problem

A `## Deferred` row of `roadmap.md` (`- <text> (due <date or M-###>)`) has no ID, no rule that writes it, and no reader: no command reads its due condition, so no unit can trace or take it, and `check` checks only its shape, so `(due someday)` passes (B-172, B-168). Rows that wait on a milestone or a date stay unseen until someone reads the whole roadmap. And the release gate-2 list still names roadmap rows that the unit does not touch in 1 of 2 `release-roadmap-closed` runs (B-170, Q-026 F-08).

## Outcome

A backlog row can carry a due field. `check` rejects a due field that is no real date or no existing milestone, `status` names each due row with the command that takes it, `define` and `plan` name the rows due at their milestone, and release gate 2 names the rows due at the released milestone or by date, and only the roadmap rows that the release touches.

## Scope

- In: B-172, B-166, B-167, B-168, B-170. The contract files (`file-contracts.md`, `project-files.md`, `commands.md`, `setup-and-plan.md`, `define-build-uat.md`, `release-and-quick.md`, `combined-release.md`), the roadmap template, `writers.md`, `close.md`, `roadmap-match.md`, the skills, the CLI, the tests, the eval cases, and the user docs.
- Out: a move of old `## Deferred` rows (D-02); due values other than a date or an `M-###` (D-03).

## Approach

- Due field: `- B-###: <text> (due <YYYY-MM-DD or M-###>) (added <YYYY-MM-DD>)` in `## Backlog`. The `## Deferred` section leaves the contract, the template, and the CLI (D-02).
- Readers: `status` names each due row (a past date, or an `M-###` that is `defined` or later); `define` and `plan` name the rows due at their milestone, and `plan`'s first batch also the rows due by a past date (D-05); release gate 2 names the rows due at the released milestone or by a past date: keep, reject, or promote (D-06). `check` refuses a due value that is no real date or no `M-###` that exists.
- Release gate 2 names no roadmap row that the release does not touch (B-170): the rule failed in 1 of 2 `release-roadmap-closed` runs after two prompt fixes (Q-026 F-08); the ideas are a stronger form, or a rule that allows one line that counts the other rows.
- A new row gets a due field only when the deferral names a known point: a milestone that the row waits on, or a date that the user names (`close.md`, D-04).

## Milestones

| ID | Slug | Type | Rigor | Goal | Scope sketch |
|---|---|---|---|---|---|
| M-026 | due-field | feature | lean | A backlog row carries a due field that `check` validates and `status` names when it is due (B-172, B-168, B-166), so a row that waits on a milestone or a date gets an ID, a check, and a reader | The `(due <YYYY-MM-DD or M-###>)` field before `(added …)` (D-03); the contract files, the roadmap template, `writers.md`, and the `close.md` rule (D-04); `## Deferred` leaves the contract and the CLI, with no move (D-02); `check` refuses an unreal date or an `M-###` that does not exist; `status` names each due row; the `status` skill and the user docs. Out: the `define`, `plan`, and release readers |
| M-027 | due-rows-in-define-and-plan | feature | lean | `define` and `plan` name the backlog rows due at their milestone, and the first batch of `plan` also the rows due by a past date, to take or leave (B-167, D-05) | `roadmap-match.md`, the `define` and `plan` skills, `setup-and-plan.md`, `define-build-uat.md`, the eval cases. Out: release gate 2 |
| M-028 | due-rows-at-release | feature | strict | Release gate 2 names the rows due at the released milestone or by a past date, with keep, reject, or promote (D-06), and no roadmap row that the release does not touch (B-170) | The single and the combined release, `release-and-quick.md`, `combined-release.md`, the `release` skill, the `release-*` eval cases. Out: the workspace client release, which names no roadmap row |

## Open questions

- M-026: Which command does `status` name for a due row (a row due at a `defined` or `building` milestone, and a row due by date)?

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | The initiative takes B-172, B-166, B-167, B-168, and B-170 | The user's choice: B-167 adds roadmap items to release gate 2, so its list form (B-170) is reworked once | The four due-field rows only, B-170 later |
| D-02 | Old `## Deferred` rows get no move: the section leaves the contract, the template, and the CLI, and `check` names no move | The user's choice: no install of Specstral has `## Deferred` rows yet | `check` warns and the next close moves each row (B-172); a `check` error; a CLI migrate verb |
| D-03 | A due value is a `YYYY-MM-DD` date or an `M-###` | The user's choice: two cases for `status` and `check` (B-168) | Also `I-###`; also `Q-###` |
| D-04 | A new backlog row gets a due field only when the deferral names a known point: a milestone that it waits on, or a date that the user names | The user's choice: a guessed due field is noise in `status` | Ask the user at each new row; only on the user's ask |
| D-05 | A row due by a past date shows in `status`, in release gate 2, and in the first batch of `plan`, to take or leave; `define` and `plan` also name the rows due at their milestone | The user's choice: `plan` is when the user picks the next work, and it already reads `## Backlog` for the roadmap match | `status` and gate 2 only (B-166, B-167); also quick gate 1 |
| D-06 | Release gate 2 gives a due row the choices of an old backlog row: keep, reject, or promote; a kept row keeps its due field | The user's choice: one item form at gate 2 (`architecture/release-and-quick.md` `## release`) | Also keep with a new due value; keep or remove only |

## Risks

- The gate-2 list of a release changes, and gate 2 is the yes before the pushes, the merge, and the tag (`testing.md` risk P×I 6): the release milestone is `strict`, and the `release-*` eval cases with their negative graders run for it.
- More roadmap items in `status`, `plan`, and gate 2 add noise: a row shows only when it is due, and a new row gets a due field only at a known point (D-04).
