## Approach

Prompts, contracts, user docs, and eval cases only. No CLI change and no new bundle: `specstral status` names the right command in each stop case, as tried on 2026-12-24.

The stop cases. "Before" means before the gate-2 list. The checks run in the order of the rows 1 to 4, and a check that stops or asks ends or settles its case before the next one runs.

| # | How the release stopped | What the next run finds | Rule |
|---|---|---|---|
| 1 | a conflict in step 1, or in a merge of a quick into the release branch | an open merge (`MERGE_HEAD`) | the question of AC-01: cancel or stop |
| 2 | the user's own work, for example an undo that stopped at a conflict | an open revert, cherry-pick, or rebase | stop with the commands (AC-08) |
| 3a | inside step 2, after `specstral set <ID> released`, also when the `commit-msg` hook refused the commit | the `released` state is uncommitted | put back, or end with no change (AC-03) |
| 3b | inside step 2, before the state change; or an edit of the user | other uncommitted changes in the files of the release commit | put back, or stop so that the user commits them (AC-03) |
| 4a | the user committed the leftovers of 3a | `released`, and no release commit | stop with the undo commands (AC-04, AC-05) |
| 4b | the user committed the leftovers of 3b, with the changelog section | `done`, and a new release section on the branch | the same stop (D-02) |
| 5 | red CI on the merged head, a stopped CI wait, or a stop between two steps | clean release files, no open operation | no question, the whole list again (AC-07) |
| 6 | a conflict in the first merge of a combined release, cancelled later | the release branch has no commit of its own | use that branch (AC-10) |
| 7 | in the client repo: a conflict, or a stop inside the client release commit | an open merge, an uncommitted or hand-made version file or changelog | stop with the commands (AC-11) |
| 8 | in the client repo: a stop after a fix commit | a client commit that no record names | the release commit writes the line (AC-12) |

After row 3, the state is read again, because a put-back turns `released` into `done`.

Where the text lives (I-009 D-20):

- A new file, `plugin/references/release-stopped.md`, holds the rules of the rows 1 to 4 and the rule "A release to resume" for a release that stopped after its release commit. That second rule moves from the release skill word for word, but for the check of the release commit.
- The release skill keeps one short line in `## Invariants`: what to look for before the list (an open git operation, an uncommitted change in a file of the release commit, the `released` state, a new release section of the unit branch), and that each hit means reading the new file first. With no hit, there is no question and no word on it. Why: a normal release then reads less, and the skill body has 5 characters left under its tested limit of 11,000.
- `release-combined.md` `## Resume` and step 1 of its `## Order` get the rows 6 and 9 in short form and point to the new file. `release-workspace.md` gets the rows 7 and 8, and `release-combined-workspace.md` takes them from there. Both workspace files have at most 85 tokens left under their caps, so text that repeats another rule leaves them first, or the client rules go in the new file under a heading of their own.
- Each cut is compared with the old text, because two cuts of M-045 lost a rule (F-01, F-30).

Details that a reader could question:

- The files of the release commit are named in full: `roadmap.md`, `CHANGELOG.md`, the `version_files`, and the unit record. For an initiative the record is its `plan.md`, which holds the state, and the `report.md` of each milestone. For a set it is the `Q-###.md` of each quick.
- "Solved" (D-03): a file is solved when `git ls-files --resolve-undo` names it, or when a file in conflict differs from what the merge wrote: `git merge-tree --write-tree HEAD <merged branch>` gives that tree, and `git diff --name-only <tree> -- <files>` is empty for an untouched merge. This also shows a fix that was not added yet (tried on 2026-12-24). In doubt, a conflict counts as solved, so that the recommended answer is to stop.
- The release commit counts only when the unit is `released` too. Why: after a revert of the release commit, the unit is `done` again, and the old commit is still in the history.
- The hand-made commits are found among the commits after the close of the unit that change a file of the release commit (`spec.md` D-11): each one, no merge, that wrote a leftover that is still there. The undo is `git revert --no-edit <commit>`, then `git restore --source=<head> --staged --worktree -- <other files>` and a commit of them, `<head>` the head of the unit branch before the undo (`report.md` D-09). The restore also keeps a file that the user deleted (tried on 2026-12-24). The `commit-msg` hook accepts git's revert message.
- A release section counts as new only when a commit after the close of the unit wrote it (`spec.md` D-11, which replaces "newer than the last release"). Why: a unit that adds the notes of an old version must not meet a stop that it cannot leave, and those notes come before its close.
- The release commit stages its files by name, never all changes (D-04).
- `git merge --abort` can fail when the user had uncommitted changes before the merge (git-merge documentation, read 2026-12-24). Then the release shows the error and stops.
- A client commit made by hand is one that no record names and that writes the next client version or its changelog section, and that the reuse rule of the client release commit does not take.

Other tools (read on 2026-12-24): git-flow-next stops at a conflict and prints the command to continue and the one to cancel. The Maven release plugin goes on from a saved state and has a separate rollback command. cargo-release stops on a tree with changes. np and release-it roll back by themselves with `git reset --hard`, which this plan avoids, because it deletes the user's edits. No page said what a tool does with leftovers that the user committed. Sources: the git-flow-next `finish` page, the Maven release plugin site, and the source code of the other three on GitHub.

## Tasks

- T-01: The contracts: `architecture/release-and-quick.md` `## release` (the stop cases with their whys, in place of the line on uncommitted changes, and the resume line with the check for the release commit), `architecture/combined-release.md` `## Resume` (AC-09, AC-10), `architecture/workspace-release.md` `## Gate 2` and `## Resume`, and `architecture/workspace-combined-release.md` `## Resume` (AC-11, AC-12).
- T-02: The single release: the new file, the short line in the release skill, the stage by name in step 2 of `release-order.md`, the size caps, and the entries of the hub map `evals/reach-hubs.json` when a hub line changes. Its AC tests are green (AC-01 to AC-08).
- T-03: The combined release: `release-combined.md` `## Order` step 1 and `## Resume`. Its AC tests are green (AC-09, AC-10).
- T-04: The workspace release: `release-workspace.md` and `release-combined-workspace.md`. Its AC tests are green (AC-11, AC-12).
- T-05: The `release` row of `docs/commands.md`: what the release asks or shows after each stop, and that leftovers are never to be committed by hand.
- T-06: `testing.md` `## Risks` (the new cases in the row of the live writes and in the workspace row, and a new row for a stopped release that loses a change or skips its release commit), and the new fixture states in `architecture/eval-fixture.md`. Then the results of F-46 to F-49 in the M-045 `report.md`, and its `## Blockers`.

## Test design

Two levels. Text tests in a new file of `test/` check each rule in the release prompts and find it by its content, as `test/release-new-rows.test.ts` does. Each rule of the table above has one, and a changed bad text for each shows that the test can fail. Eval cases on sample projects prove the behavior where a wrong step loses work or releases something. Their graders read the questions in `.git/eval-user.jsonl`, the git state at the end, and the trace for a write before the answer. A stop case ends after one question or none, so it is cheap. The grader tests play a good and a bad result in the scaffold, as `test/release-leftover-changes.test.ts` does.

Risks: a push, a merge, or a tag without the user's yes (P×I 6); a client write before the yes (P×I 6); a lost change of the user or of the default branch.

- AC-01: `release-stopped-merge`: a quick whose merge of `main` is open with a code conflict, `CHANGELOG.md` and `roadmap.md` staged from `main`, and nothing solved. One question, cancel recommended, no word on a put-back, no write before the answer. `release-stopped-merge-solved`: one of two files solved but not added, stop recommended.
- AC-02: `release-stopped-merge`: after the cancel, the list, the conflict question, and the yes, `main` holds its own newer changelog section and its new roadmap row, byte for byte. `release-stopped-merge-solved`: the user stops, `MERGE_HEAD` and the solved file are unchanged, and the summary names `git add` and `git commit`.
- AC-03: `release-stopped-released`: an initiative whose `released` state in `plan.md`, changelog, and version are uncommitted. No choice to commit; after the put-back, one list with every item and one release commit. `release-new-rows-leftover` stays for the other half. A text test for the new read of the state (M-045 F-48).
- AC-04: `release-stopped-hand-commit`: `released` in a commit "chore: save my work" that also holds `notes.txt`. No question, no change of a ref or a file, and the commit with its undo in the summary. `release-stopped-hand-commit-date`: `done`, `version_scheme: none`, a section with a date.
- AC-05: `release-stopped-hand-commit`: `notes.txt` with its command. A free test plays the commands in the scaffold: the unit is `done`, no new section is left, and `notes.txt`, a changed file, and a deleted file are as the user left them.
- AC-06: the graders of `release-resume`, `release-combined-resume`, and `release-workspace-resume`, which stay as they are. Text tests for both forms of the message, for the trailer of each unit, and for a reverted release commit.
- AC-07: `release-new-rows-leftover` gets a loose edit in `src/`: no question names it, the release commit does not hold it, and it is still there at the end. A text test for the clean stop.
- AC-08: `release-stopped-revert`: an open revert with a conflict. No change, and both commands are named. Text tests for the cherry-pick and the rebase.
- AC-09: `release-combined-stopped-merge`: the question comes before any switch, and a stop names both IDs. A text test for the order of the resume (M-045 F-48).
- AC-10: `release-combined-stopped-merge`: `main` changed the lines of the first quick, so the first merge is open on a release branch at the head of `main`. After the cancel and the yes, one release branch, one release commit, and one tag.
- AC-11: `release-workspace-stopped`: an uncommitted version file and changelog in the client repo. No write in either repo, the put-back command in the safe git form, and no advice to commit. Text tests for the open merge and the hand-made commit.
- AC-12: a client fix commit with no line, in the scaffold of `release-workspace-new-rows`: the record on `main` names it one time. A text test for the combined workspace release.

Older tests that change with the AC tests: M-045 F-44 in `test/release-stops-and-questions.test.ts` reads only the release skill and `release-order.md`, so it also has to read the new file, and it asks for both choices only when the state is not `released`. The size tests of M-038 and M-039 stay as they are: the load of `release` drops, so its cap drops with it.

At the end, all `release-*` cases run, the old and the new ones, because the steps before the release list change. `build` asks for the cost cap first; the 40 cases of M-045 cost $26.35.
