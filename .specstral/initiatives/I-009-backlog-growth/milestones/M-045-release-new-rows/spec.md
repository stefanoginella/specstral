---
id: M-045
title: release new rows
type: feature
rigor: strict
uat: no
status: done
spec_hash: ea1e3c3d805603c726f4bd3ceec8ea52e633d7342facbad98fae0ed90619998c
ac_test_commits:
  - 5c0ab1d94419f675cf4d923046928d5fd127283a 1e450ef11ce1
  - fc4348c0f0c997e21eee0af351a3a9d3739896d7 ea1e3c3d8056
---

## Goal

The user sees each backlog row that a unit adds one time, in the release list, and can drop the ones they do not want. Today the release list only counts these rows, so a row that a session wrote reaches the default branch with no look of the user, and only a later triage can remove it (I-009 `## Problem`). This milestone is for the user of any Specstral project, who answers the release list one time and has to read and order the backlog after it.

## Scope

- One gate-2 item with the new rows (I-009 D-07): the rows of `## Backlog` that the unit branch holds and that its merge base with the default branch does not hold. These are all the rows that the release brings to the default branch, so also an idea that a quick put on the branch of the active initiative.
- Keep all is the recommended choice, and the user names the rows to drop in words. A dropped row leaves like a rejected one, in the release commit.
- The same item in the combined release, in the workspace release, and in a release that is run again before its release commit exists.
- `docs/commands.md`: what the list shows of the new rows, and how to drop some.
- The spec files first, in the same branch: `release-and-quick.md` `## release` and `combined-release.md` `## Gate 2` and `## Resume`. Then the eval cases of the new behavior.

## Out of scope

- The other open rows: they stay only counted (I-007 D-08), also an older row whose text the unit extended.
- A choice per row, and a promote or a new text for a new row. The user can still change the list in words, as today.
- New rows of `## Next`, `## Later`, and `## Manual actions`.
- A list of the dropped problems that later units read (D-06).
- A change of the row test, or of the rows that a release writes itself (D-05).

## Acceptance criteria

- AC-01: The gate-2 list of an initiative release and of a quick release names each `## Backlog` row that the unit branch holds and that its merge base with the default branch does not hold, one time, with its `B-###` and one sentence of at most 25 words that says the problem and its effect, the idea, or the rule, when the unit branch holds such rows and they fit no earlier item (AC-07).
- AC-02: Each of these rows stands under the name of its group, in this order: the problems, with each `Rare:` row first and marked as rare; the user's own ideas (` Source: user.`), named as theirs; the project rules (`Rule:`); a group with no row is not shown, when the item holds rows.
- AC-03: The item is a part of the one gate-2 question and has two choices, keep all (recommended) and drop the rows that the user names in words, with no choice per row, and the reply line shows how to drop a row, when the item holds rows.
- AC-04: After the release, `roadmap.md` on the default branch holds each new row unchanged, when the user answers gate 2 with a plain yes.
- AC-05: After the release, `roadmap.md` on the default branch holds no dropped row, no `## Next` row that names its `B-###`, and each other new row unchanged; the body of the release commit names each dropped row on a line of its own with its `B-###` and a few words, and the summary names it, when the user's yes names rows to drop by their ID, their content, or their group.
- AC-06: The session asks which rows the user means, and no file, commit, push, or tag changes before the answer, when the words of a drop fit no open row or can mean different rows.
- AC-07: A row that fits more than one gate-2 item is named one time, in the first item that it fits and with the choices of that item, in this order: a row that the unit may have closed, a taken row that only the initiative branch holds, a due row, a new row, when a release asks gate 2 (supersedes M-033.AC-02).
- AC-08: The list names neither by ID nor by text an older row whose text the unit changed, a row that the unit added and removed again, and a row that only the default branch got since the merge base, when such a row fits no other item; the one count line can count the open ones.
- AC-09: The gate-2 list of a combined release names the new rows of each quick under that quick, in the order of the set, and no row of a quick that left the set because of a conflict; after the release, the default branch holds no dropped row, and the one release commit names each one, when quicks of the set added rows.
- AC-10: The root gate-2 list of a single and of a combined release holds the same item, and no commit message, changelog, tag, PR, or GitHub release of the client repo holds the `B-###` or the text of a row of it, when the project is in workspace mode.
- AC-11: The list shows the item again with every new row, and counts no earlier answer, when a release that stopped before its release commit is run again; it shows no such item, and the dropped rows stay away, when the release stopped after that commit.
- AC-12: The item is a bare "none" with no choice, when the unit branch holds no new row, or only new rows that an earlier item names.

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | The item shows every new backlog row, also the user's own ideas and the `Rule:` rows. An idea of the user has a mark | The user's choice in batch 1: the goal of I-009 is each row that a unit adds, and a session can write down an idea wrongly | Without the user's ideas: their text gets no second look; only problems: ideas and rules are only counted |
| D-02 | The item shows each row as its ID and one short sentence of at most 25 words with the problem and its effect. The full text stays in `roadmap.md` of the unit branch | The user's choice in batch 1: the 16 new rows of v0.27.0 have about 390 characters each, and v0.24.0 brought 41 rows | The full text: too long to read at a release |
| D-03 | The body of the release commit names each dropped row with its ID and a few words, and the summary names it. The unit record does not change, also not a finding with `listed, B-###` | The user's choice in batch 1: a triage records its rejects this way (`plugin/references/triage-commit.md`) | Change the finding to `listed`: one more edit per drop; a line in `## Not added`: a second place for one fact |
| D-04 | The release finds the new rows with a git comparison of `roadmap.md` in the release rules: the unit branch against its merge base with the default branch. No new CLI option | The user's choice in batch 1: the list already uses `git merge-base` for the rows that the unit removed | `specstral backlog --new <ID>`: exact and free to test, but a new public option that must stay |
| D-05 | The `Rule:` rows that the release itself writes from its learnings are not in the item. Only the summary names them, as today | The user's choice in batch 2: a release learns most of them after the yes | Show the ones that are known before the yes: a second kind of row in the item, with no ID yet |
| D-06 | A later unit that finds a problem whose row the user dropped can add a new row for it by the row test, and the list of that release shows it | The user's choice in batch 2: a problem that a triage rejected works the same way today, and the code can have changed | Each command first searches the history for a dropped row: a search per new row, and a problem that got worse can stay hidden |
| D-07 | The item shows the rows in groups: the problems, with the `Rare:` rows first, then the user's ideas, then the rules. In a combined release, each quick has its own groups | The user's choice in batch 2: the user can drop a whole group in words | By ID: the kinds are mixed |

## Amendments

- D-09: The AC tests change as the review asks (F-14 to F-23, F-38 to F-40), with no change of an acceptance criterion: gate 2 is one question also inside one batch, the empty item is there as a bare "none", a rare row has its own mark, each sentence of a row counts for the 25 words, the drop is a choice of its own, a drop that fits no row is asked too, a new row that the unit closed is named only in the closed item, and the text tests fail when a rule leaves the prompts. The user's yes at gate 3.
- D-10: A reply to the release list that changes it and holds no yes is no yes: the session shows the changed list and asks again, and no file, commit, push, or tag changes before the yes (F-06). It holds for each item of the list. The user's choice at gate 3; rejected: such a reply counts as the yes, because a release can then start before the user meant it. A new eval case, `release-new-rows-no-yes`, tests it (AC-05, AC-06).
