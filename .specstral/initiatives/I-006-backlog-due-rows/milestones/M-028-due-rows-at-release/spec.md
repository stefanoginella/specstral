---
id: M-028
title: due rows at release
type: feature
rigor: strict
uat: no
status: building
spec_hash: 3fbb0214369a9ab3a6d6ba584b7a849dbf612e664fb4cb508921277f32405548
ac_test_commits:
  - 29009b1d28bf4dd0572ce600a7e5e82a6d1ded11 ca18432a5a6d
  - 7a8113803589959712106c5fcb322610b135761d 901ab2a3aad0
  - 949b3ec319f6ae4f10d5ef8629592021be779ee2 7480704f1746
  - 9d1b0c6bde1561fc400c4caa0f2c4ebdb113975f 3fbb0214369a
---

## Goal

A backlog row that waits on a milestone or a date reaches release gate 2, and gate 2 names only the roadmap rows that the release touches (B-167, B-170, I-006 D-05, D-06). Since M-026 and M-027, `status`, `define`, and `plan` name a due row, but release gate 2 does not: a row due at a released milestone or by a past date passes the release unseen. And the gate-2 list still names roadmap rows that the release does not touch, in 1 of 2 `release-roadmap-closed` runs after two prompt fixes (Q-026 F-08). For the solo developer who parks work until a milestone ships or a date comes: gate 2 names each due row with keep, reject, or promote, the release commit applies the choice, and no other roadmap row shows by its ID or text. This is the last slice of I-006.

## Scope

- The due-row item of gate 2 in the single and the combined release (D-01, D-03), its choices and their effect in the release commit, promote included (D-02), the order of the items for a row that fits more than one (D-05), and the count line of the rows that the list does not name (D-04).
- The rows are read in `roadmap.md` on the default branch and on the unit branch (in a combined release, on each quick branch), as the rows that the unit may have closed.
- The combined release's resume list before the release commit holds the due rows again, with the other gate-2 items of the release commit (`combined-release.md` `## Resume`).
- The contracts and prompts: `architecture/release-and-quick.md` `## release`, `architecture/combined-release.md` `## Gate 2` and `## Resume`, the `release` skill, `release-combined.md`, `release-order.md`; the user docs (`docs/commands.md`); the `release-*` eval cases. No CLI change.

## Out of scope

- The workspace client release, which names no roadmap row.
- Rows due at a `done` milestone of an earlier initiative: `status` and the first batch of `plan` name them (D-01).
- A new due value for a kept row (I-006 D-06).
- A row that only the active initiative branch holds, at a quick release: the initiative's own release names it.
- A change to the gate-2 item of the backlog rows added before the previous release, besides the meaning of promote (D-06).

## Acceptance criteria

- AC-01: The gate-2 list of an initiative release names each `## Backlog` row due at a milestone of the released initiative or by a date that is today or earlier by the local date, with its `B-###` and its text, and offers keep, reject, or promote with keep recommended, when `roadmap.md` on the default branch or the initiative branch holds such a row; it names no row due by a later date, at a milestone of another initiative, or with a due value that `specstral check` refuses.
- AC-02: The gate-2 list of a quick release and of a combined release names each `## Backlog` row due by a date that is today or earlier, once, with its `B-###`, its text, and keep, reject, or promote with keep recommended, and names no row due at an `M-###`, when `roadmap.md` on the default branch or a quick branch holds such rows.
- AC-03: After the release, `roadmap.md` on the default branch holds each kept due row unchanged with its due field, no rejected row, and each promoted row as the last `## Next` row with its text and without its `B-###:` prefix and its due and added groups, when the user answered gate 2 with those choices; a reply of `yes` alone keeps each due row unchanged.
- AC-04: A row that fits more than one gate-2 item is named once, in the first item that it fits, in this order: a row that the unit may have closed, a taken row that only the initiative branch holds, a due row, a backlog row added before the previous release, when a release asks gate 2.
- AC-05: No gate-2 question names an open `## Next`, `## Later`, or `## Backlog` row by its ID or its text when none of the gate-2 items holds the row, and the list holds at most one line that counts these rows, with no ID or text of a row, when a release asks gate 2.

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | Gate 2 names the rows due at a milestone of the released initiative and the rows due by a date that is today or earlier, by the local date; a quick or combined release names only the date rows | The user's pick: judgment: I-006 D-06 says "the released milestone or by a past date", and a row due at an older `done` milestone already shows in `status` and in the first batch of `plan` | Every due row, also at a `done` milestone of an earlier initiative; date rows only |
| D-02 | Promote moves a row from `## Backlog` to the end of `## Next`, its text without the `B-###:` prefix and the due and added groups; it holds for every backlog row of gate 2 | The user's pick: judgment: `## Next` holds the initiatives to plan next, and no contract said what promote does | Keep the `B-###:` prefix in Next (a new contract form); ask Next or Later per row |
| D-03 | The recommended choice of a due row at gate 2 is keep | The user's pick: judgment: the release is not when the user picks the next work, and the first batch of `plan` names the row again (M-027.AC-03) | Promote; the session's judgment per row |
| D-04 | Gate 2 may hold one line that counts the open roadmap rows it does not name, with no ID or text of a row (B-170) | The user's pick: judgment: two stricter wordings failed (Q-026 F-08); a count line gives the wish to account for the other rows an outlet, and the eval still refuses a named row | A stronger form only; a stronger form first, then the count line |
| D-05 | A row that fits more than one gate-2 item is named once, in the first item it fits: closed by the unit, taken on the initiative branch only, due, added before the previous release | The user's pick: judgment: two items for one row can get conflicting choices (remove and promote), and "closed" is the strongest fact | Named once with a note of the other item; named in each item |
| D-06 | The gate-2 item of the backlog rows added before the previous release stays, with keep, reject, or promote | The user's pick: judgment: the I-006 scope covers the due rows and the untouched-row noise of B-170, not this item; a change goes through `/specstral:plan` | Drop the item; keep it with a backlog row to revisit it |

## Amendments

- D-08: The `release-quick` scaffold of the AC tests lets `i-002-tags` merge main and take main's `roadmap.md` after the rows commit, so the initiative sync of the release merges with no modify/delete conflict and the old grader `main-into-initiative` fails only for a reason of the product (the red run of 29009b1). The user's yes at gate 3.
- D-09: The AC tests take the review fixes F-04 to F-09, F-18, F-20, F-23, F-28, F-29, F-32 to F-34: keep-recommended graders that refuse "not recommended"; AC-04 graders that refuse a wrong item with its choices above the row or under a `v0.1.0` heading; due rows only on main, removed on the unit branch, on a quick branch, and due today; promote of an old row into a `## Next` that holds rows; one-question graders; the D-08 sync fix in `release-combined` through a shared helper; a stricter count-line grader; and 2 runs per changed case. The user's yes at gate 3.
- D-11: The AC tests take F-36 (B-004, a due row only on main, in `release-quick` and `release-combined`, named once with keep recommended and unchanged on main after a plain yes) and the rest of F-04 (the keep-recommended graders of the four cases refuse a choice word before "(recommended)", as in "promote (recommended), keep"). The user's yes at gate 3.
