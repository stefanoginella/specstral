---
id: M-046
title: release stop cases
type: feature
rigor: strict
uat: no
status: done
spec_hash: 91e591893d28a3346a90fbff8e06f24a5c280ab301885491a898288f1bedcc23
ac_test_commits:
  - 24062ee42d107d14c244be3d357defe908bea219 ef054ed6e5ae
  - 4d7c613b6b373ee5fe69fde1fbdd213a66b0f7f9 ccb5bed5ca5d
  - d2ae928a125485c0c45bbe234570550c12157b0c 91e591893d28
---

## Goal

A release that stopped before its release commit goes on without a lost change and without a skipped step, whichever way it stopped. Today a commit made by hand skips the release commit (M-045 F-46), and a put-back during an open merge loses the changes of the default branch (F-47). This milestone is for the user of any Specstral project whose release stopped at a conflict, at red CI, or in the middle of its last step, and who runs `/specstral:release` again.

## Scope

- One rule and one test for each way in which a release can stop before its release commit, in the single, the combined, and the workspace release (the table in `plan.md` `## Approach`).
- The question at an open merge (I-009 D-19), the check for the release commit (I-009 D-18), and the tests that M-045 F-48 misses: the new read of the state after a put-back, and the question of a stopped combined release before its switch.
- A combined release whose first merge stopped at a conflict: its release branch exists and holds no commit of its own, so today the next run fails on `git switch -c` (seen on a sample project on 2026-12-24).
- The reference file for a stopped release (I-009 D-20), with its size cap.
- The spec files first, in the same branch: `release-and-quick.md` `## release`, `combined-release.md` `## Resume`, and the two workspace release files; then `docs/commands.md` and the eval cases.
- At the close: F-46 to F-49 in the `report.md` of M-045 get their result, and the three lines leave its `## Blockers`.

## Out of scope

- A release that stopped after its release commit: it keeps its rules (also B-127 and B-182). Their text can move to the new file.
- A change of the gate-2 list, and a change of the CLI: `specstral status` names the right command in each stop case (tried on sample projects on 2026-12-24).
- A hand-made commit that the user already merged into the default branch: the release was then done by hand, outside the command.
- A hand-made commit that changes only `roadmap.md`: it looks the same as an edit of the user.
- An empty release branch of the same quicks in another order: it stays, and does no harm.

## Acceptance criteria

- AC-01: `/specstral:release` asks one question before its list and before any file, commit, push, or tag changes; the question names the branch that is merged in and each file still in conflict, says that a cancel loses the conflict fixes made so far, and has two choices, cancel the merge or stop so that the user finishes it, with no offer to put a file back; cancel is the recommended one when no conflict is solved, else stop, when a merge is open in the root repo.
- AC-02: After the release, the default branch holds its own changelog sections and roadmap rows unchanged next to those of the unit, when the user cancels the open merge and then says yes to the list; the merge stays open as it was, and the summary names the commands that finish it, when the user stops.
- AC-03: The question about uncommitted files shows each change and offers to put the files back or to end with nothing changed, never to commit them, and after the put-back the list shows every item again and the release makes one release commit, when one of the changes is the `released` state of the unit; it still offers to put back or to stop so that the user commits them, when none is.
- AC-04: The release stops with no list, changes no file, commit, branch, push, or tag, and names each commit that the user made by hand and the command that undoes it, when the unit is `released` on its unmerged branch with no release commit, or is `done` and its `CHANGELOG.md` holds a release section that is newer than the last release and that the default branch lacks, with `version_scheme` `semver` and `none`.
- AC-05: The stop of AC-04 also names each other file of such a commit and the command that brings it back after the undo, when the commit holds files that a release commit does not write; after these commands, the other files are as the user left them, and the next release shows the whole list and makes one release commit.
- AC-06: The release shows and runs only the steps after its release commit, when the unit is `released` and its branch or the default branch holds that commit (`chore: release v<version>` or `chore: release <YYYY-MM-DD>`, with the `Refs:` trailer of each unit), also when the user made it by hand with that message.
- AC-07: The release asks nothing before its list, and its release commit holds none of the other uncommitted files, which stay as they are, when it stopped with clean release files and no open merge, for example at red CI on the merged head.
- AC-08: The release stops, changes nothing, and names the open operation and the commands that finish or cancel it, when a revert, a cherry-pick, or a rebase is open in the root repo.
- AC-09: The questions and stops of AC-01 to AC-05 and AC-08 come before any switch of branch, for the release branch and for each quick of the set, and each command to run again names every ID of the set, when a combined release stopped before its release commit.
- AC-10: The combined release runs to its end on the release branch that exists, with one release commit, when an earlier run stopped at its first merge and that branch holds no commit of its own.
- AC-11: The release stops before its list, writes nothing in either repo, and names for each case in the client repo the command that cancels the merge, puts the files back, or undoes the commit, when the client repo has an open merge, an uncommitted version file or changelog of the client release commit, or a commit made by hand that holds them.
- AC-12: After a workspace release, the unit record has one `## Client commits` line for each commit of the unit's client branch that is no merge, when an earlier run stopped before it saved such a line, or the user put the record back.

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | At a hand-made commit of the leftovers, the release shows `git revert` for it, and for each other file in it the command that brings the file back | The user's choice in batch 1: nothing is lost unseen. A revert and no reset, because the commit may be pushed (git user manual, "Fixing mistakes", read 2026-12-24) | Name only the files of the release step: the user undoes them by hand, where a mistake is easy |
| D-02 | The same stop when the unit is still `done` and `CHANGELOG.md` on its branch holds a new release section that the default branch lacks | The user's choice in batch 1: one rule for both cases, and the rows that the first run dropped come back into the list | Go on and replace the section: the dropped rows stay gone unseen; no check: one version can stand in the changelog two times |
| D-03 | At an open merge, the recommended choice is to cancel while no conflict is solved, else to stop so that the user finishes the merge | The user's choice in batch 1: `git merge --abort` drops solved conflicts, so the recommended answer never loses work | Always cancel: the recommended answer can delete fixes; always stop: one more run, also with nothing to lose |
| D-04 | Uncommitted changes in files that the release commit does not write get no question. They stay as they are, and the release commit never takes them | The user's choice in batch 1: nothing is lost, and a normal release gets no new question | Ask about them too: one more question in each release with a loose file |
| D-05 | In the client repo, the release only stops and names the exact command for each case: an open merge, leftovers of the client release commit, or a hand-made commit of them | The user's choice in batch 2: `plugin/references/release-workspace.md` allows no client write before the yes | Ask, and run the command after the answer: a client write before the list, so the safety rule and its tests change |
| D-06 | The root release commit writes a `## Client commits` line for each client commit of the unit's client branch that no record names (M-045 F-49) | The user's choice in batch 2: it also covers a stop before the line was written. Its cost: a commit that a teammate pushed to that branch gets a line too | Commit the line on its own before the list: a commit before the yes, and a line that was never written stays missing; leave it: the record can miss a commit |
| D-07 | At an open revert, cherry-pick, or rebase in the root repo, the release stops and names the commands that finish or cancel it | The user's choice in batch 2: the release starts none of them, so only the user knows what it is for. The undo of D-01 can itself stop at a conflict | Ask, as for a merge: the release can cancel the user's own work |

## Amendments

- D-10: AC-03: when one of the uncommitted changes is a new release section of `CHANGELOG.md`, the question offers the same two choices as with the `released` state: put the files back, or end with nothing changed. The commit by the user stays a choice only when neither is among the changes (F-14). The user's choice at gate 3; rejected: leave it, because the next release then refuses the commit that this one offered.
- D-11: AC-04, D-02: the release finds a commit made by hand among the commits that came after the unit was closed (`done`) and that are no merge. It stops when one of them wrote the `released` state, a release section, or the next version, and this text is still there; it names each of these commits that holds a leftover that is still there, the removed backlog rows included. The words "newer than the last release and that the default branch lacks" no longer hold: a section of an old version that the unit itself adds comes before its close (F-03, F-06, F-08, F-39). A commit that changes only `roadmap.md` stays out of scope. The user's choice at gate 3; rejected: a known limit, because dropped rows are then lost unseen.
- D-12: AC-01, D-03: when a cancel of the open merge would delete other work that the user staged, the question names these files, and the recommended choice is to stop, also with no conflict solved (F-09). The user's choice at gate 3; rejected: the cancel stays recommended, and the question names the files.
- D-13: AC-07, D-04: a file of the user that is staged is unstaged after the yes and before the first merge. Its content stays as it is, uncommitted (F-01). The user's choice at gate 3; rejected: a stop before the list, which is one more run.
- D-14: The AC tests change as the review asks (F-18 to F-29, F-43), and for D-10 to D-13. The user's yes at gate 3.
- D-15: AC-03, D-10: the next version in a version file counts like the `released` state and a new release section: when it is one of the uncommitted changes, the question offers only to put the files back or to end with nothing changed (F-50). The user's choice at gate 3; rejected: leave it, because the next release then refuses the commit that this one offered.
