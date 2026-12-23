# Triage check

The check of old backlog rows in `triage`, its `--all` run, the place of its `Rare:` rows, and the move of the rows of other sections. The session reads this file with `--all`, when `specstral backlog` names a row to check, or when `roadmap.md` of the default branch has a `Rare:` row or a row of another section (below); with no row to check, only the rules of the `Rare:` rows and the other sections apply, and no agent starts. The steps named here are the steps of the triage skill's order. `<plugin root>` is the folder that holds this `references/` folder.

## Goal

A row that is done, no longer true, a duplicate, or not worth a row leaves the backlog, and each other checked row says what is still open. The readers are the user, who decides on each line from its proof, without opening the code, and the two agents, which see only their brief. Failure modes to avoid: an open or partly open row rejected as done; an idea of the user or planned work rejected by the row test; code of another branch as proof; a checked row that the proposal leaves out or gives two results; a date on a row that got no result; a second check for a second proposal.

## Invariants

- The rows to check are the lines of `specstral backlog` (`--all`: `specstral backlog --all`), and no other row: `<B-###> added <date>`, `checked <date>` when it has one, then its marks: `user` (the user's idea, or a row with no known origin), `named` (a `## Next` or `## Later` row names it), `unused` (a `Rare:` row that no unit took for 90 days). Why: a few rows per run keep the list true at a low cost.
- The first read: 1 `explorer` (role `mechanical`) for all these rows (with `--all`, several, below), by `<plugin root>/references/agents.md`, after step 4. Read no code for the check yourself. Why: the rows and their code would fill the session's context.
- The second read: when the first one calls rows `done` or `no longer true`, 1 more `explorer` (role `lean`) gets only those rows, each with its first result as a claim to test. Its request adds: look for a part of the row that is still open in that code; when there is one, the result is `open` or `partly`. Its result replaces the first one. Why: a wrong `done` loses an open problem, and a fresh read on a stronger model finds the part that the first one missed.
- The brief of both reads (a contract):
  - `<context>`: the project root, "a check of old backlog rows", the name of the default branch, and how to read it. Checked out: its files. Another branch checked out: only through git, `git show '<branch>:<path>'`, `git grep -n '<pattern>' '<branch>'`, and `git log '<branch>'`. In workspace mode, the code is the default branch of the client repo (`git symbolic-ref --short refs/remotes/origin/HEAD`, else `main`, else `master`), read only by branch, in the safe form of the agent's `- Workspace:` line. Why: the triage changes the rows of the default branch, and work on another branch is not released.
  - `<facts>`: one group per row, its `B-###` with its marks.
  - The request: read these rows in `.specstral/roadmap.md` of the default branch, compare every claim of each row with the code (a row about a doc: with that doc), and return one line per row, its ID as the group: `fact: <B-###>: <result>: <what shows it> — <file:line, commit, or tag>`, with the first result of the list below that fits; or `unknown: <B-###>: <what is missing>` when no file or commit settles it. For example: `fact: B-012: done: list prints "No bookmarks yet." — src/cli.ts:16`. The brief holds the list with its meanings.
- The results (a contract), in this order:
  - `done`: the code does everything that the row asks.
  - `no longer true`: what the row says is wrong or missing is not so any more, for example because the code it names is gone.
  - `the same as <B-###>`: another `## Backlog` row asks for the same change.
  - `condition passed`: the row waits for a point that has come, for example "before the first release" when a release tag exists.
  - `partly`: one part is done or out of date, and the rest is open. The line gives the change as `out "<exact words of the row>"; in "<new words>"` (`in: nothing` when none come), as few words as make the row true and readable.
  - `no real effect`: the row fails the `- A real effect:` line of `<plugin root>/references/backlog-rows.md` (give the agent the full path); the line says what the row lacks. No row with the mark `user` or `named` gets this result.
  - `open`: none of these.
- The proposal names each checked row one time, by its result. A place in `## Next` is no result: such a row still has its result line. Why: the user sees what the check found for every row, and nothing leaves unseen.
  - `Reject:`, with the reason and the proof: `done` or `no longer true` after both reads; `the same as <B-###>`, with that ID; `no real effect`, with what the row lacks; and "rare and unused for 90 days", with its last date, for each other row with the mark `unused` and without `user` and `named`, whatever its result is.
  - `New text:`, `partly`: the words that leave, the words that come, and the proof of the closed part. The rest of the row stays as it is.
  - `Condition passed:`: the condition, the fact that shows it, and one next step: a place in the proposed `## Next`, or a new text without the condition, in the same out and in form.
  - `Checked, stays:`, one line of IDs: `open`, `unknown`, and a protected row that the row test would reject.
  - `Not checked:`: a row that still has no result after the one more spawn of `agents.md`, which asks only for the rows that are left. It gets no date, so the next run checks it. A return that leaves out a row of the brief lacks its shape.
- Protected rows: a row with the mark `user` or `named` leaves only as `done`, `no longer true`, or `the same as <B-###>`; with any other result it stays, also when it has the mark `unused`. Why: the user asked for it or already planned it, and the row test must not decide that.
- Of two rows that are the same, the one without the marks `user` and `named` leaves; when both or none have one, the one with the higher ID. For a row that `specstral backlog` does not print, read the marks from its ` Source: user.` text and from the `## Next` and `## Later` rows. Why: the protected row stays, and else the lower ID is the older record.
- The date: after the yes, each checked row that stays holds ` Checked: <today>.` (the local date) once, at the end of its text: after a ` Source:` text, before the due and added groups, and in place of an older date. Every row of the check that is not rejected gets it, `unknown` too. Why: `specstral backlog` takes the row again only after 90 days, and the date reaches every clone.
- Changes in words (step 5): the new proposal uses the same results, with no new agent. A row that the user keeps moves to `Checked, stays:` and gets its date. Why: the code did not change, and the user's word settles the row.
- `Rare:` rows: no proposed `## Next` row names only `Rare:` rows, also not one that is there already: it leaves `## Next`, and its rows stay in `## Backlog`. A `Rare:` row may join a proposed row whose work changes the same file, and the reason names that file. A row of step 4 stays as it is. Why: the harm is serious but rare, so its fix belongs with other work on that file.
- Rows of other sections, in each run: the proposal moves each open row (a list line) of a section other than `## Next`, `## Later`, `## Backlog`, and `## Manual actions`, for example an old `## Deferred`, to `## Backlog`, in the form `- B-###: <text> (added <date>)`: its text, ID, due field, and added date stay. A row with no ID is shown as `no ID yet` and gets a new `B-###` in step 6; one with no date gets today. The moved row gets no ` Checked:` date, as no agent read it. The proposal names each row with its move, and that the section leaves when no row is left in it. A row that the initiative branch took stays (step 4). Why: no command reads such a section, so its rows are forgotten.
- An `--all` run (a contract) is only the check and these moves. Why: its list is long already, and the order is better after the check.
  - The first read: 1 `explorer` per about 20 rows, in the printed order, at most 8 at once (the queue of `agents.md`). When all have returned, the second read is 1 agent for all rows that they call `done` or `no longer true`.
  - One proposal with one question, and no question before it. It has no merge, no route by the vision, and no new order: `## Next` and `## Later` keep their rows, order, and words, but a rejected `B-###` leaves each row that names it, by the reject rule of the skill. The `Rare:` rule changes no `## Next` row here.
  - The parts, one short line per row or per list of IDs, each only with content: the rejects grouped by reason, the new texts, the passed conditions, the moved rows, `Checked, stays:`, and `Not checked:`. The next step of a passed condition is a new text, or a reject with a reason that its marks allow; the row stands only there.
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
