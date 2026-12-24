---
id: M-044
title: triage old rows
type: feature
rigor: lean
uat: no
status: done
spec_hash: 79608b7e4b2c0ec4bbb05cb0004773b3bd9514fdb1dcfb7e1684d9d389a7a826
ac_test_commits:
  - 0e593bafbfcd86eccf790d863e48dfd89d305716 79608b7e4b2c
---

## Goal

`/specstral:triage` checks open backlog rows against the code and the row test, so that a row leaves when it is done, no longer true, a duplicate, or not worth a row. Today no command looks at old rows: a row leaves only when a unit takes it or the user rejects it by hand, so the list grows and holds rows that are out of date (I-009 `## Problem`). This milestone is for the user of any Specstral project, who has to read and order that list, and who decides on each removal with one yes.

## Scope

- Each triage run, also one with an input, checks the 10 oldest unchecked rows with one `explorer` agent at the role `mechanical` (I-009 D-08). `--all` checks every unchecked row with several of them, about 20 rows per agent, at most 8 agents at once (I-009 D-12). The agents read the rows and the code, and return one short line per row, so that the context of the session stays small (D-04). With no row to check, no agent starts.
- The second read of each row that an agent calls done or no longer true, by one more `explorer` agent at the role `lean` (D-05).
- The code that counts is the code of the default branch, also when another branch is checked out, because the triage changes the rows of that branch. In workspace mode, it is the client repo, read in the safe form of the `- Workspace:` line.
- The new read-only CLI verb `specstral backlog [--all]`, which picks the rows and marks them (D-09).
- The ` Checked: <YYYY-MM-DD>.` text (I-009 D-09), which `specstral check` accepts as text, and the next check after 90 days (D-02).
- New texts for rows that are partly done or partly out of date, and a next step for rows whose condition has passed, for example "before the first release" (I-009 D-10, D-06). With `--all`, the next step is a new text or a reject.
- `Rare:` rows (I-009 D-11, D-08), the protected rows (I-009 D-13, D-01), and the rows of other sections (D-03).
- An answer with changes in words (`A, but keep B-005`) shows a new proposal from the same check results, with no new agent. A row that the user keeps this way counts as checked.
- `README.md` and `docs/commands.md`: the check, `--all`, the `Checked:` text, and which rows are protected.
- The spec files first, in the same branch: `commands.md` `## triage`, `cli.md` `## CLI`, `file-contracts.md` (the `Checked:` text), `prompt-rules.md` and `project-files.md` (who starts `explorer` agents). Then the smoke eval cases of the new behavior.

## Out of scope

- A reject without the user's yes.
- The real `--all` run on this repo's rows: it comes after the release, because the tool is the released plugin.
- The check of `Rule:` rows and of the rows of a baseline review: the first ones leave when their rule is applied, the second ones by a new baseline run.
- The check of `## Next` and `## Later` rows themselves: the triage orders them already.
- A rule for `plan` or `quick` to look for `Rare:` rows of the files that they change.
- The list of new rows at a release: M-045.

## Acceptance criteria

- AC-01: `specstral backlog` prints one line per row to check, at most 10 (with `--all`, every one), then `backlog: <n> of <m> rows to check`, and changes no file: first the `Rare:` rows that were added or last checked 90 or more days ago, then the rows with no ` Checked:` date, the oldest added date first, then the rows checked 90 or more days ago, the oldest check first; it reads `roadmap.md` of the default branch, and leaves out a row that is not due yet, a row that the branch of the active initiative removed or changed, a `Rule:` row, and a row of a baseline review, when the project has open rows.
- AC-02: A line of `specstral backlog` is `<B-###> added <date>`, then `checked <date>` when the row has that date, then the marks that apply: `user` when the text holds ` Source: user.`, or when the commit that added the row has no unit in a `Refs:` trailer or git does not show that commit; `named` when a `## Next` or `## Later` row names the row, also inside a `B-### to B-###` range; `unused` when it is a `Rare:` row past its 90 days, when it prints that row.
- AC-03: The proposal of a triage run names each checked row one time: in the reject list with its reason (done, no longer true, the same as another row, no real effect, or rare and unused for 90 days) and its proof (a `<file>:<line>`, a commit, the ID of the other row, or for no real effect what the row lacks), with a new text, with a passed condition, or in one line of rows that were checked and stay, when `specstral backlog` names rows to check.
- AC-04: After the yes, each checked row that stays holds one ` Checked: <today>.` at the end of its text, after a ` Source:` text and before its due and added groups, in place of an older ` Checked:` date; a row that was not checked gets none, when the proposal had checked rows.
- AC-05: The proposal rejects a row with the mark `user` or `named` only as done, no longer true, or the same as another row, never for no real effect or as rare and unused, when such a row is checked.
- AC-06: A row that the first agent calls done or no longer true is not in the reject list, and stays or gets a new text, when a part of it is still open in the code of the default branch, also when the code of another branch closes that part.
- AC-07: The proposal shows a new text as the words that leave and the words that come in their place, and the commit changes only these words and the ` Checked:` date of that row, when a checked row is partly done or partly out of date; a row whose condition has passed is named with the fact that shows it and with its next step.
- AC-08: No `## Next` row that the triage proposes names only `Rare:` rows, and one that also names a `Rare:` row gives as the reason the file that both change, when the backlog holds `Rare:` rows.
- AC-09: `/specstral:triage --all` shows one proposal for all unchecked rows, with one question: the rejects grouped by reason, the new texts, the passed conditions, the moved rows, and the rows that stay, one line per row or per list of row IDs, with no new order of `## Next`; after the yes, only a rejected `B-###` leaves the `## Next` and `## Later` rows that name it, when more than 10 rows are unchecked.
- AC-10: The triage says that `--all` takes no input and names the two runs to make, starts no agent, and writes nothing, when the user gives `--all` together with an input.
- AC-11: The proposal names each open row of a `roadmap.md` section other than `## Next`, `## Later`, `## Backlog`, and `## Manual actions` with its move to `## Backlog`; after the yes, the row stands there with its text, its ID (a new `B-###` when it had none), and its added date (today when it had none), and the empty section is gone, when `roadmap.md` has such a section.
- AC-12: The one triage commit names in its body each row that it rejects, changes, moves, or marks as checked, the checked ones as a list of IDs or ranges, and after a no `roadmap.md` is unchanged and there is no commit, when the user answers a proposal with checked rows.

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | The row test never rejects a row that a `## Next` or `## Later` row names. It leaves only when it is done, no longer true, or a duplicate | The user's choice in batch 1: the user already chose these rows for planned work (50 of 187 rows in this repo) | Test them too: planned work can lose a part without the user noticing |
| D-02 | A row is checked again 90 days after its ` Checked:` date | The user's choice in batch 1: a run with no row to check starts no agent, and I-009 D-11 uses the same 90 days | In every run, the oldest dates first: each run pays for an agent; never: a row that is done later stays |
| D-03 | Triage proposes to move each row of another section, such as `## Deferred`, to `## Backlog`, with its text and date | The user's choice in batch 1: the second project has a forgotten row there. It changes I-006 D-02, which gave these rows no move | Only name them: they show up in each run; do nothing |
| D-04 | `--all` shows one list, grouped by reason, one short line per row with its proof. Agents do the reading, so that the session does not overuse its context | The user's choice in batch 1, with the point about agents in their own words | Parts of 20 changes with a yes each: it changes I-009 D-12; the list in a local file: the yes also covers rows that the user did not read |
| D-05 | A second agent, with a fresh read, tries to show that a row proposed as done or no longer true is still open. When it does, the row stays | The user's choice in batch 2: in a long list the user does not open each file, and the first agent runs on the smaller model | The session looks for the quoted line: it misses a wrong conclusion; no check |
| D-06 | A new text is shown as the words that leave and the words that come in their place; the rest of the row stays as it is | The user's choice in batch 2: a row of this repo has 367 characters on average, and the user sees at once what changes | The full new text: longer, and the user must find the change |
| D-07 | `--all` does only the check. A normal run after it orders `## Next`. With an input next to it, the triage stops and says so | The user's choice in batch 2: the list is long already, and the order is better after the check | Also the order; also an input |
| D-08 | A `Rare:` row may join a `## Next` row whose work changes the same file, with that file as the reason. It never gets a `## Next` row of its own | The user's choice in batch 2: else no command puts the rule of I-009 D-11 into practice | `Rare:` rows stay only in `## Backlog` |
| D-09 | A new read-only CLI verb, `specstral backlog [--all]`, picks the rows to check and marks the protected ones | The user's choice in batch 3: it is exact, free unit tests cover it, and the triage prompt has 2 tokens left under its cap | A rule in the prompt: the session compares up to 187 dates and runs git for each row, and only paid evals test it |
