---
id: M-042
title: row test
type: feature
rigor: lean
uat: no
status: done
spec_hash: 205d1bf53d7969a2ed9c04952f97a656536a10ea06e51f7e956a862b1a103685
ac_test_commits:
  - 49aadece6dd598cca39dae6c103654bd18fcd9dc df43dcaddb34
  - 9be01fdf551716e4e33b61f97c17b94f928e1c0a c4f2887d4dc1
  - cca35b581bc46f84a00067f5936af233ecb7aa7c 0fee0146d5bc
  - 9c30dab39780b76c4c7d423a4b32437a4673b1b6 205d1bf53d79
---

## Goal

A command adds a backlog row only for a proven problem with a real effect, or for something the user asked for, so that the backlog stops growing from suggestions and edge cases. Today each suggestion of a session, and each old problem of severity Medium or higher that a review finds, becomes a row, so work that closes rows adds more than it closes (I-009 `## Problem`). This milestone is for the user of any Specstral project, who has to read and order that list.

## Scope

- The row test at the close of each command that writes tracked files, except `triage` (I-009 D-02). A problem is proven when the session saw it in an output of the run, or cites its `file:line` with a trigger, as confidence `high` of a review finding. A real effect: D-01.
- The user's own ideas: always a row, with ` Source: user.` (D-02), also from typed text in `triage` (D-03). The mark stands at the end of the row's text, before the due field and the added date.
- An open row that already holds the idea gets the new fact, before a ` Source:` text (D-04), read on the current branch and on the other one of default and initiative branch (D-05).
- Rare problems (I-009 D-03 and its `## Approach`): a `Rare:` row, no row, or a known limit in the architecture files (D-06). A problem with no named trigger counts as normal, and so does one that happened to a real user.
- The rows of pre-existing findings outside the unit's scope, by harm and proof (I-009 D-05), at both rigors.
- The record section `## Not added` of `report.md` and `Q-###.md`: `- <suggestion>: <reason>`, one line each, only while it has a line. The CLI checks the form, and the templates show it (I-009 D-06). A review finding stays in `## Findings` and is not repeated there.
- `docs/commands.md`: what becomes a row, and where the rest goes.
- The dev script `scripts/count-backlog-rows.ts` (I-009 D-14, D-07), which does not ship.
- At the close of this milestone: a `## Manual actions` row to run the script after 10 quicks that take backlog rows, counted from the release of I-009.
- The spec files first, in the same branch, by I-009 `## Approach` (Where the rules live); the smoke eval cases of the new behavior.

## Out of scope

- The check of rows that are open already, and the 90 days of a `Rare:` row: M-044.
- ` Source: user.` on an older row that already holds an idea of the user: M-044 decides how it knows the user's rows.
- The fix of old problems in the review of a quick: M-043.
- The list of new rows at a release: M-045.
- A change of the `Rule:` rows, and the backlog rows of a baseline review.
- A question about a suggestion with no row: the summary names it, and the user can ask for the row.

## Acceptance criteria

- AC-01: `roadmap.md` gets no row for a suggestion of the session or of an agent that is not a proven problem with a real effect (for example a new option, or a missing test with no bug behind it), and `## Not added` of the unit record holds it as `- <suggestion>: <reason>`, when a command with a unit record closes; a command with no such record (`setup`, `plan`, `define`, `release`) names it only in its summary.
- AC-02: `roadmap.md` `## Backlog` gets one row `- B-###: <problem and its effect> (added <today>)` with no ` Source:` text, when a command closes with a proven problem outside its unit that gives a user a wrong result, or that makes a check fail correct code or pass wrong code, and no open row holds it.
- AC-03: `roadmap.md` `## Backlog` gets a row whose text ends with ` Source: user.`, before its due field and added date, when the user asks for the idea in the chat or in a focus text, picks a backlog row for a bigger change that they report in `uat`, or accepts the route of an idea that a quick sends to planning; a blocker that the user turns into a row in `uat` or `release` gets its row without that text.
- AC-04: A rare problem gets a row that starts with `Rare:` and says what must happen and what goes wrong, when its harm is a data leak, data loss, a security hole, or an unwanted live write; it gets no row and a line in `## Not added`, when its harm is milder.
- AC-05: A problem with no known way to happen in real use gets no row, and with serious harm `architecture.md` or the area file of that part states it as a known limit in one sentence; in `uat`, `## Not added` holds it, and in `release`, the summary, when a command closes with such a problem.
- AC-06: A pre-existing finding outside the unit's scope ends as `listed, B-###` with its row, when it is Critical or High with confidence `high` or not refuted by its verifier, Medium with confidence `high` and a trigger of normal use, or of serious harm (AC-04) with confidence `medium` or higher; else it ends as `listed` with no row.
- AC-07: No second row is added, and the open row that holds the idea gets one sentence with the new fact, its ID, date, and other text unchanged, when a command would add a row for an idea that a row of the current branch already holds; with no new fact the row is unchanged, and a row that only the other branch (default or initiative) holds is unchanged and named by its ID in `## Not added`, or in the summary of a command with no unit record.
- AC-08: After the yes, the one triage commit on the default branch holds a new backlog row `- B-###: <idea> Source: user. (added <today>)` for each kept idea, and the `## Next` row of each approved quick or initiative route names that `B-###` in the approved place, when the input is typed text; with no `roadmap.md`, the commit creates it (supersedes M-032.AC-02).
- AC-09: The summary lists each open blocker and manual action with the command that decides it, each new or extended backlog row by its `B-###`, and each suggestion with no row in one line with its reason, and asks nothing about them, when the session ends with them (supersedes Q-012.AC-03).
- AC-10: `specstral check` accepts a `## Not added` section of `report.md` or `Q-###.md` whose lines are `- <suggestion>: <reason>`, and prints an error that names the form, when a line of the section has another form.
- AC-11: The templates of `report.md` and `Q-###.md` show `## Not added` with an example, the template of `roadmap.md` shows a `Rare:` row and a row with ` Source: user.`, and `docs/commands.md` says which ideas become a row and where the others go, when a reader opens them.
- AC-12: `node scripts/count-backlog-rows.ts [<project path>] [--since <tag or date>]` prints one line per unit with its rows added (the user's own in brackets) and closed, then the total of the last 10 quicks that closed at least one row, how many quicks that total holds, and whether fewer rows were added than closed, when the path is a git repo with a `.specstral/roadmap.md`; a commit that names several units or none counts on a line of its own, a changed text is no added or closed row, and another path exits with code 1 and a message.

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | A real effect is a wrong result for a user of the project, or a check that fails correct code or passes wrong code. A missing test with no bug behind it gets no row | The user's choice in batch 1: a false failure costs time again at each release, a missing test has cost nothing yet | Only effects on users: a wrong check gets no row and returns; also missing tests: a large part of today's growth |
| D-02 | ` Source: user.` goes only on the user's own ideas: in the chat, in a focus text, in a `uat` report, or an idea that a quick routes away. A blocker that the user turns into a row always gets its row, without the mark | The user's choice in batch 1: a finding can be checked against the code later, an idea cannot | Also on blockers: an old finding then stays until it is done or no longer true |
| D-03 | `triage` writes ` Source: user.` on the new row of an idea that the user typed | The user's choice in batch 1: I-009 D-13 asks for the mark on each row that the user asked for. It replaces the rule of M-032.AC-02 for typed text | Leave `triage` as it is: M-044 must then read the git history to know the user's rows |
| D-04 | When an open row already holds the idea, the command adds one short sentence with the new fact at the end of the row's text. The ID, the date, and the rest stay. With no new fact, the row does not change | The user's choice in batch 1: `plugin/references/triage-input.md` already adds a source this way | Rewrite the row: a command without the user can change its meaning; change nothing: the new fact is lost |
| D-05 | A command looks for the idea on both branches, the default and the initiative branch. A row that only the other branch holds stays as it is, and the unit record names it with the new fact | The user's choice in batch 2: `plugin/references/roadmap-match.md` already reads both branches this way | Only the current branch: the same problem can get two rows |
| D-06 | A known limit is one sentence in `architecture.md` or in the area file of that part. `uat` and `release`, which do not write these files, use `## Not added` or the summary | The user's choice in batch 2: later sessions read that file before they change the area | The user docs: they can worry users; only the unit record: a later session rarely reads it, and it changes I-009 D-03 |
| D-07 | The count script counts all rows for the goal, and shows the user's own rows apart | The user's choice in batch 2: this is the goal as I-009 `## Outcome` states it | Leave the user's rows out of the goal: the outcome of the initiative would change, through `/specstral:plan` |

## Amendments

- D-09: AC-03, the accepted route of an idea that a quick sends to planning: the row is written only where a quick writes one today, with an active initiative, on its branch, and when no `planned` milestone and no `## Next`, `## Later`, or taken `Quick:` row covers the idea. Else nothing is written, because the next command or that row already holds the idea, and a quick makes no commit of its own on the default branch.
- D-11: the AC test of D-09 (`evals/quick-route-acs`): the scripted user accepts the route with "Yes, take that route.", not with "Yes, add the backlog row.", because those words ask for a row themselves (AC-03). What the test expects stays the same.
- D-12: three AC-test graders that failed correct eval runs. `blocker-listed-for-uat` (AC-09): the command may also stand in the heading, or in the line with a colon, of the list that holds the blocker. `summary-names-suggestions` (AC-01, AC-09): three text checks replace the judge model, which gave different votes on the same text. `route-names-ac-cap` (M-041.AC-02): "acceptance criteria" counts like "ACs".
