---
id: M-033
title: release roadmap items
type: feature
rigor: strict
uat: no
status: building
spec_hash: a5a5aea35cb1c33030a232e5a17aa4413564d4e83a7cf0821d05113790c41a72
ac_test_commits:
  - 621922bf9860bc724105b448046eb767341ec4b7 33f2a96d5a2c
  - 2f3a9a92ebc8759148c92522ecad5f774d02d33e d32618ce4a2f
  - bb1c49758ef7a464e0f6cb0d4977808f2ba06cf5 a5a5aea35cb1
---

## Goal

Release gate 2 is the user's yes before the pushes, the merge, and the tag, but today it also asks keep, reject, or promote for each backlog row added before the previous release: over 100 rows in this repo, at the one moment when the user is not picking the next work. The triage command now orders the roadmap (I-007 D-01), so gate 2 names only the rows that the release touches and the due rows, and a promote writes the pointer form of `## Next` (I-007 D-02), so `## Next` has one row form and the backlog row keeps its text and ID (I-007 D-08, which replaces M-028 D-02 and D-06). The readers are the user at gate 2, and `quick`, `plan`, `triage`, and `status`, which read `## Next`.

## Scope

- `architecture/release-and-quick.md` `## release` and `architecture/combined-release.md` `## Gate 2`: the contract first.
- The release skill's gate-2 list, `references/release-order.md` step 2 (the release commit), and `references/release-combined.md`; the workspace release and the workspace combined release take the gate-2 list of the release skill and change with it.
- The item of the backlog rows added before the previous release leaves the gate-2 list; such a row stays as it is, counted at most by the count line (M-028 D-04).
- Promote of a due row (D-01, D-02): a `## Next` pointer row that names the row, in the form that the promote choice names; the backlog row stays without its due field.
- A due row that a `## Next` row already names: keep or reject (D-04).
- A backlog row that gate 2 removes or rejects leaves each `## Next` row that names it (D-03).
- `docs/commands.md` (the `release` row), and the `release-*` eval cases that name old rows or promote.

## Out of scope

- A change to the item of the rows that the unit may have closed, and to which due rows gate 2 names (I-007 M-033 row).
- The workspace release's own items (the client steps): unchanged.
- The step-7 removal of rows taken on the initiative branch only: its rows are not touched by this milestone.

## Acceptance criteria

- AC-01: The gate-2 list of an initiative, quick, or combined release names no `## Backlog` row that was added before the previous release and fits no other gate-2 item, and after the release `roadmap.md` on the default branch holds that row unchanged, when the roadmap holds such a row.
- AC-02: A row that fits more than one gate-2 item is named once, in the first item that it fits, in this order: a row that the unit may have closed, a taken row that only the initiative branch holds, a due row, when a release asks gate 2 (supersedes M-028.AC-04).
- AC-03: The gate-2 list of an initiative release names each `## Backlog` row due at a milestone of the released initiative or by a date that is today or earlier by the local date, with its `B-###` and its text: with keep, reject, or promote, keep recommended, the promote choice naming the `## Next` row that it writes (a `Quick:` row or an initiative row); or, when a `## Next` row already names its `B-###`, with keep or reject and that `## Next` row; it names no row due by a later date, at a milestone of another initiative, or with a due value that `specstral check` refuses, when `roadmap.md` on the default branch or the initiative branch holds such rows (supersedes M-028.AC-01).
- AC-04: The gate-2 list of a quick release and of a combined release names each `## Backlog` row due by a date that is today or earlier, once, with its `B-###`, its text, and the choices of AC-03, and names no row due at an `M-###`, when `roadmap.md` on the default branch or a quick branch holds such rows (supersedes M-028.AC-02).
- AC-05: After the release, `roadmap.md` on the default branch holds each promoted row in `## Backlog` with its `B-###`, its text, and its added group, without its due group, and a last `## Next` row that names its `B-###` in the form that its promote choice named (`- Quick: <short title> (B-###)` or `- <short title> (B-###)`), or in the other form when the user's reply asks for it; each kept due row unchanged with its due field; and no rejected row, when the user answered gate 2 with those choices; a reply of `yes` alone keeps each due row unchanged (supersedes M-028.AC-03).
- AC-06: After the release, the `B-###` of each backlog row that the user removed at gate 2 as closed by the unit, or rejected, is gone from each `## Next` row that named it, a `Quick:` row with no ID left is gone, and an initiative row stays with its text, and the gate-2 item of that backlog row named the `## Next` row that changes, when a `## Next` row names such a backlog row.

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | A promote is one choice whose text names the `## Next` row that the session proposes from the row's size: `- Quick: <short title> (B-###)` for a small change to released work, else `- <short title> (B-###)`; the user can ask for the other form in words | The user's choice: the same route rule as triage (`plugin/skills/triage/SKILL.md`), and each row keeps 3 choices | Two promote choices per row (4 letters per row); always an initiative row (a quick-size row then routes to `plan`, and `quick` refuses it); always a `Quick:` row (an initiative-size row then routes away from `quick`) |
| D-02 | A promoted row loses its due group in `## Backlog`; its text and added group stay | The user's choice: the `## Next` row now holds its place, and a kept field would show it again as due in `specstral status` (`src/backlog.ts` `dueRows` does not read `## Next`) and in the first batch of `plan` | Keep the due field |
| D-03 | A backlog row that gate 2 removes as closed or rejects leaves each `## Next` row that names it; a `Quick:` row with no ID left leaves, an initiative row keeps its text; gate 2 names the `## Next` row change on the row's item | The user's choice: the I-007 `plan.md` Risks line, and the rule of `triage` and `quick` | Leave the pointer for the `specstral check` warning and a later triage |
| D-04 | A due row that a `## Next` row already names gets keep or reject, with no promote, and its item names that `## Next` row | The user's choice: a promote would add a second `## Next` row for the same `B-###` | Not named at all (a reject then waits for a triage); the same three choices with a promote that moves nothing |

## Amendments

- D-06: The AC tests take the review fixes F-22 to F-28, F-30, F-31 (the user's yes, 2026-12-11): strict named-once graders (only the promote-written `(B-###)` may repeat an ID); `gate2-b001-no-promote` fails only on a promote offered as a choice; the promote of B-003 and B-004 named with its `## Next` row in `release-quick` and `release-combined`; the D-04 graders of B-001 and the backlog lines of B-004 and B-003 in `release-combined`; a `## Next` row only on the initiative branch naming B-007 in `release-due-rows`; `Quick: Blank list file (B-001, B-003)` that keeps B-003 in `release-roadmap-closed`; the promote and `## Next`-row graders accept the row on the next line or before the ID.
- D-07: The AC tests take F-34 (the user's yes, 2026-12-11): a new quick-release eval case, `release-promote-new-next`, with no `## Next` on either branch and one row due by a past date that the answer promotes; graders: `## Next` is created right before `## Later` and holds the `(B-###)` pointer row, and the backlog row keeps its ID, text, and added group without its due group (AC-05).
