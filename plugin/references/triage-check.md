# Triage check

The check of old backlog rows in `triage`, its `--all` run, the place of its `Rare:` rows, and the move of the rows of other sections. With no row to check, only the rules of the `Rare:` rows and the other sections apply, and no agent starts. The steps named here are the steps of the triage skill's order. `<plugin root>` is the folder that holds this `references/` folder.

## Goal

A row that is done, no longer true, a duplicate, or not worth a row leaves the backlog, and each other checked row says what is still open. The readers are the user, who decides on each line from its proof, and the agents, which see only their brief. Failure modes to avoid: an open or partly open row rejected as done; a row rewritten to a problem that it does not name; an idea of the user or planned work rejected by the row test; code of another branch as proof; a checked row that the proposal leaves out or gives two results; a date on a row that got no result.

## Invariants

- The rows to check are the lines of `specstral backlog` (or `specstral backlog --all`), and no other row: `<B-###> added <date>`, `checked <date>` when it has one, then its marks: `user` (the user's idea, or a row with no known origin), `named` (a `## Next` or `## Later` row names it), `unused` (a `Rare:` row that no unit took for 90 days). Why: a few rows per run keep the list true at a low cost.
- The first read: 1 `explorer` (role `mechanical`) for all these rows (with `--all`, several, below), by `<plugin root>/references/agents.md`, after step 4. Read no code for the check yourself. Why: the rows and their code would fill the session's context.
- The second read: when the first one calls rows `done` or `no longer true`, 1 more `explorer` (role `lean`) gets only those rows, each with its first result as a claim to test. Its request adds: look for a part of the row that is still open in that code; when there is one, the result is `open` or `partly`. Its result replaces the first one. Why: a wrong `done` loses an open problem, and a stronger model finds the part that the first one missed.
- What counts as open, in both reads: only what the row's own words ask for or name. Both briefs say so, and add no example or hint of their own. A new problem that a read finds changes no result: it ends the line as `; new problem: <what> (<file:line>)`, and the summary names it as a suggested extra, never the row. Why: a done row that takes in a new problem never leaves.
- The brief of both reads (a contract):
  - `<context>`: the project root, "a check of old backlog rows", the name of the default branch, and how to read it. Checked out: its files. Another branch checked out: only by branch, with `git show '<branch>:<path>'`, `git log '<branch>'`, and `git grep -n '<pattern>' '<branch>' -- ':!<file>'`, which leaves out each secret file that the branch tracks; `git grep -l -e '' '<branch>'` lists its files by name, as `git ls-files` shows only the checked-out ones. In workspace mode, the code is the default branch of the client repo, read only by branch, each command in the safe form of the agent's `- Workspace:` line. The session finds that branch and checks its name as the active-initiative line of `<plugin root>/references/workspace.md` does, and the brief gives it beside the root's; with no valid name, no agent starts, and each row is `Not checked:`, with why. Why: the triage changes the rows of the default branch, and work on another branch is not released.
  - `<facts>`: one group per row, its `B-###` with its marks.
  - The request: read these rows in `.specstral/roadmap.md` of the default branch, compare every claim of each row with the code (a row about a doc: with that doc), and return one line per row, its ID as the group: `fact: <B-###>: <result> — <file:line, commit, or tag>`, with the first result of the list below that fits, in its form; or `unknown: <B-###>: <what is missing>` when no file or commit settles it. For example: `fact: B-030: partly: out "sort the list, and "; in: nothing; list sorts it — src/cli.ts:31`. The brief holds the list with its forms and meanings.
- The results (a contract), in this order, `<proof>` being what shows it:
  - `done: <proof>`: the code does everything that the row asks.
  - `no longer true: <proof>`: what the row says is wrong or missing is not so any more, for example because the code it names is gone.
  - `the same as <B-###>; else <result>`: another `## Backlog` row asks for the same change; `<result>` is the next one that fits, in its form, for the row that stays.
  - `condition passed: "<condition>"; <proof>`: the row waits for a point that has come, for example "before the first release" when a release tag exists. When a part of it is done too, the `out` and `in` of `partly` follow.
  - `partly: out "<exact words of the row>"; in "<new words>"; <proof>` (`in: nothing` when none come): one part is done or out of date, and the rest is open; as few words as make the row true and readable.
  - `no real effect: <what the row lacks>`: it fails the `- A real effect:` line of `<plugin root>/references/backlog-rows.md` (give the agent the full path); the source is `.specstral/roadmap.md`. No row with the mark `user` or `named` gets this result.
  - `open: <what is missing>`: none of these.
- The proposal names each checked row one time, by its result. A place in `## Next` is no result: such a row still has its result line. A checked row that the proposal merges stands only in its `Merge` entry, which also shows: for `partly`, the words that leave, the words that come, and the proof; for a passed condition, its `Condition passed:` parts. Why: nothing leaves unseen.
  - `Reject:`, with the reason and the proof: `done` or `no longer true` after both reads; `the same as <B-###>`, with that ID; `no real effect`, with what the row lacks; against the vision, with its line (`triage-vision.md`); and "rare and unused for 90 days", with its last date, for each other row with the mark `unused`, whatever its result is. The last three only without `user` and `named`.
  - `New text:`, `partly`: the words that leave, the words that come, and the proof of the closed part. The rest of the row stays as it is.
  - `Condition passed:`: the condition, the fact that shows it, and one next step: a place in the proposed `## Next`, or a new text without the condition, in the same out and in form. A done part leaves the text with either step.
  - `Checked, stays:`, one line of IDs: `open`, `unknown`, and a row that a rule keeps from a reject, with that rule in brackets.
  - `Not checked:`: a row that still has no result after the one more spawn of `agents.md`, which asks only for the rows that are left; also one that the first read calls `done` or `no longer true` and that has no second result. It gets no date, so the next run checks it. A return that leaves out a row of the brief lacks its shape.
- Protected rows: a row with the mark `user` or `named` leaves only as `done`, `no longer true`, or `the same as <B-###>`; with any other result it stays, also when it has the mark `unused`, or goes against the vision: this rule wins over `triage-vision.md`, and its line names the vision line, so that the user can reject it in words. A merge is no reject: such a row may merge, and its idea and its ` Source:` stay in the kept row. Why: the user asked for it or already planned it, and neither test may decide that.
- Of two rows that are the same, the one without the marks `user` and `named` leaves; when both or none have one, the one with the higher ID. When that one is not due yet, or taken (step 4), both stay. The marks of a row that the run did not print: `user`: its text holds ` Source: user.`, or the last line of `git log -S'- B-###:' --format='%h %(trailers:key=Refs,valueonly,separator=%x2C)' '<default branch>' -- .specstral/roadmap.md` (the commit that added it) names no unit or is missing; `named`: a `## Next` or `## Later` row names it, also inside a range. Each checked row that stays is placed by its `else` result. Why: the protected row stays, and else the lower ID is the older record.
- The date: after the yes, each checked row that stays holds ` Checked: <today>.` (the local date) once, at the end of its text: after a ` Source:` text, before the due and added groups, and in place of an older date. `unknown` too; a merged row by `triage-merge.md`. Why: `specstral backlog` takes the row again only after 90 days, and the date reaches every clone.
- Changes in words (step 5): the new proposal uses the same results, with no new agent. A checked row that the user keeps moves to `Checked, stays:` and gets its date; a row that this run did not check gets none. Why: the user's word settles the row.
- `Rare:` rows: no proposed `## Next` row names only `Rare:` rows. One that is there already leaves `## Next`: a `Quick:` row is removed, an initiative row moves to `## Later`, and the `Rare:` rows stay in `## Backlog`. A `Rare:` row may join a proposed row whose work changes the same file, and the reason names that file. A row of step 4 stays as it is. Why: the harm is serious but rare, so its fix belongs with other work on that file.
- Rows of other sections, in each run: the proposal moves each open row (a list line) of a section other than `## Next`, `## Later`, `## Backlog`, and `## Manual actions`, for example an old `## Deferred`, to `## Backlog`, in the form `- B-###: <text> (added <date>)`: its text, ID, due field, and added date stay. A row with no ID is shown as `no ID yet` and gets a new `B-###` in step 6; one with no date gets today. The moved row gets no ` Checked:` date, as no agent read it. The proposal names each row with its move; a section with no row left leaves. A row that the initiative branch took stays (step 4). Why: no command reads such a section, so its rows are forgotten.
- An `--all` run (a contract) is only the check and these moves. Why: its list is long already, and the order is better after the check.
  - The first read: 1 `explorer` per about 20 rows, in the printed order, at most 8 at once (the queue of `agents.md`). When all have returned, the second read is 1 agent for all rows that they call `done` or `no longer true`.
  - One proposal with one question, and none before it: no merge, no vision rule, and no new order: `## Next` and `## Later` keep their rows, order, and words, but a rejected `B-###` leaves each row that names it, by the reject rule of the skill. The `Rare:` rule changes no `## Next` row here.
  - The parts, one short line per row or per list of IDs, each only with content: the rejects grouped by reason, the new texts, the passed conditions, the moved rows, `Checked, stays:`, `Not checked:`, and the waiting, taken, and `rotate` lines of the skill. The next step of a passed condition is a new text, or a reject with a reason that its marks allow; the row stands only there.
  - With no row to check and none to move: say so, ask nothing, and commit nothing.
  - The summary names `/specstral:triage` as the run that orders `## Next`.

For example, the parts of an `--all` run:

```
Reject, done:
- B-021 (message for an empty list): src/cli.ts:18. It also leaves Next "Quick: Fix two messages".
Reject, no real effect:
- B-027 (rename a variable): no user or check sees it.
New text:
- B-030: out "sort the list, and "; in: nothing (src/cli.ts:31 sorts it).
Move to ## Backlog from ## Deferred, which then leaves:
- B-013 (count of the links).
- "Print the version" (no ID yet, added today).
Checked, stays: B-022 to B-026, B-028, B-029.
```

## Done when

- Each line of `specstral backlog` (`--all`: every row to check) has one result in the proposal, each reject with its reason and proof, or is named as not checked; after the yes, each checked row that stays holds one ` Checked: <today>.`; with no row to check, no agent started.
- Each open row of another section was shown with its move; after an `--all` run, `## Next` and `## Later` differ only by the rejected IDs.
