---
id: M-026
title: due field
type: feature
rigor: lean
uat: no
status: done
spec_hash: ce792614d15f68c3c647e70e3c7f70fda4f89666699b2d70e76ddf30d00c35d6
ac_test_commits:
  - 0a61c63101da9f74059f2de9910e5bb3e6e624f2 ce792614d15f
---

## Goal

A backlog row that waits on a milestone or a date gets an optional due field, a check, and a reader (B-172, B-168, B-166). Today a `## Deferred` row of `roadmap.md` has no ID, no rule that writes it, and no reader, and `check` checks only its shape, so `(due someday)` passes. For the solo developer who parks work until a milestone starts or a date comes: `check` refuses a due field that is no real date or no known milestone, and `specstral status` names each row that is due, with the command that takes it. This is the thin first slice of I-006: the field, its check, and its first reader; the `define`, `plan`, and release readers come in M-027 and M-028.

## Scope

- The due field: `- B-###: <text> (due <YYYY-MM-DD or M-###>) (added <YYYY-MM-DD>)` in `roadmap.md` `## Backlog` (I-006 D-03), in the contract files (`file-contracts.md`, `project-files.md`, `writers.md`), the roadmap template, and the glossary. The field is the `(due …)` group directly before `(added …)`; a `(due …)` group elsewhere in the row is text.
- `## Deferred` leaves the contract, the roadmap template, and the CLI, with no move and no finding for an old section (I-006 D-02).
- The `close.md` rule (and `commands.md`): a new backlog row gets a due field only when the deferral names a known point, a milestone that it waits on or a date that the user names (I-006 D-04).
- `specstral check`: a due value that is no real `YYYY-MM-DD` date, or no known `M-###` (the known-ID rule of `cli.md` `## CLI`), is an error on the row's line.
- `specstral status`, with and without an ID (D-06): one line per due row (D-01), in the row order of `## Backlog`, directly before `Next:`. A row is due when its date is today or earlier (D-03), or when its milestone is `defined`, `building`, or `done` in the working tree. Its command: `/specstral:define M-###` for a `defined` or `building` milestone (D-04), `/specstral:plan` for a date or a `done` milestone (D-05). The `Next:` line does not change (D-02). The `cli.md` `status` row and `commands.md` `## status`.
- The `status` skill names each due row with its text and its command.
- The user docs: `docs/commands.md` (`status`, and the backlog row form where the docs name it).

## Out of scope

- `define` and `plan` name the rows due at their milestone, and `plan` the rows due by a past date: M-027.
- Release gate 2 names the due rows and the roadmap rows that the release touches: M-028.
- A move of old `## Deferred` rows (I-006 D-02), and due values other than a date or an `M-###` (I-006 D-03).
- A finding for a due value that names a retired milestone, or one that only another branch holds: `check` knows the ID, and `status` never shows the row as due.

## Acceptance criteria

- AC-01: `specstral check` prints an `error` line with the path and the line of the row and exits with code 1, when the `(due …)` group directly before `(added …)` of a `## Backlog` row holds a value that is no real `YYYY-MM-DD` date (`someday`, `2026-02-30`, `2026-2-3`) or an `M-###` that is not known; it prints no finding for the row, when the value is a real date or a known `M-###`, when the row has no due field, or when a `(due …)` group stands elsewhere in its text.
- AC-02: `specstral check` prints no finding for the form of a line, when the line is in a `## Deferred` section of `roadmap.md`; the roadmap template has no `## Deferred` section.
- AC-03: `specstral status` and `specstral status <ID>` print one line `Due: B-### (due <value>) → <command>` per due row, in the row order of `## Backlog`, directly before a `Next:` line that is the same as without the rows, when a row's date is today or earlier by the local date (`/specstral:plan`), or its milestone is `defined` or `building` (`/specstral:define M-###`) or `done` (`/specstral:plan`); they print no `Due:` line for a row with a later date, a `planned` milestone, a milestone that the working tree does not hold, a due value that `check` refuses, or no due field, and none with no `roadmap.md`.
- AC-04: The answer of `/specstral:status` names each due row with its text and the command of its `Due:` line, among what waits for the user, ends with the `Next:` command, and changes no file, when `specstral status` prints a `Due:` line.
- AC-05: A new `## Backlog` row that a command writes at its close holds `(due M-###)` before `(added …)` when the deferral names a milestone that the row waits on, `(due <YYYY-MM-DD>)` when the user names a date, and no due field when the deferral names neither.

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | A due row's `status` line holds its ID, its due value, and its command: `Due: B-### (due <value>) → <command>` | The user's pick: judgment: `status` stays a short view, and the `status` skill reads the row's text by its ID | The full row text in the line; the text cut to ~60 chars |
| D-02 | A due row does not change the `Next:` line of `status` | The user's pick: judgment: `Next:` orders the work of open units, and a due row waits on the user's choice, not on a unit | Row 10 of the next-command table names the due row's command first |
| D-03 | A row with a date is due on that date or later, by the local date | The user's pick: judgment: a named date reads as "by then", so the row shows on the day itself | Due only after the date |
| D-04 | A row due at a `defined` or `building` milestone names `/specstral:define M-###` | The user's pick: judgment: the row names that milestone, so its define is the one command that can take it there | `/specstral:plan` for every due row; `define` while `defined` and `plan` once `building` |
| D-05 | A row due by date or at a `done` milestone names `/specstral:plan` | The user's pick: the first batch of `plan` reads the rows due by a past date, and `quick` names no due row (I-006 D-05) | The row-10 text `/specstral:plan, or /specstral:quick for a small change to released work` |
| D-06 | `specstral status <ID>` prints the same `Due:` lines as `specstral status` | The user's pick: judgment: one rule, and a user who always passes an ID misses no due row | Only without an ID; with an ID, only the rows due at that milestone |
