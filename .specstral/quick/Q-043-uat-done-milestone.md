---
id: Q-043
title: try a done milestone by hand in uat
type: feature
rigor: lean
status: defined
spec_hash: 7e73c91a10edf2d6ba008ae53e59c873a9532e50b83da3900a8bf3d039f2f630
---

## Spec

The user can try a `done` milestone by hand before its initiative is released: `/specstral:uat M-###` suggests things to try, fixes the bugs and small changes that the user reports, and the user accepts the milestone again. Today `uat` stops on a `done` milestone, and no command can reopen one, so a small bug that the user finds by hand needs a new milestone. This takes B-333.

### Acceptance criteria

- AC-01: `specstral set M-### building` prints `M-###: done → building` and keeps the approval and the recorded AC-test commits, when the `done` milestone can be reopened: its type is `feature`, `guard`, or `docs`, its initiative is active, no other milestone of the initiative is `building`, its spec matches the approval, and its AC test files changed only in recorded AC-test commits of milestones of the initiative.
- AC-02: `specstral set M-### building` changes nothing and names the reason and the next step, when the `done` milestone cannot be reopened.
- AC-03: `specstral status` names `/specstral:uat M-###` as the next command, when a reopened milestone is not yet `done` again, also one with `uat: no`.
- AC-04: `/specstral:uat M-###` shows the open blockers and one thing to try by hand for each AC of the milestone that no later AC supersedes, and changes no file and no state, when the milestone is `done` and the user has not answered yet or reports nothing.
- AC-05: `/specstral:uat M-###` reopens the milestone, makes the fix by the fix rules of `uat`, removes the backlog row that holds the issue, and sets the milestone `done` only after the user accepts again, when the user reports a bug, approves a small change, or answers "fix" to a blocker on a `done` milestone that can be reopened.
- AC-06: `/specstral:uat M-###` fixes nothing and names the reason and the next command, when the `done` milestone cannot be reopened; while another milestone is `building`, it also offers to save the reported issue, and only a yes writes a `## Backlog` row that names the milestone and the issue.

## Route

quick

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | The milestone goes back to `building` at the first bug that the user reports, small change that the user approves, or blocker that the user wants fixed, not at the start of `uat` | A try that finds nothing writes nothing and does not block the release | Reopen at the start of `uat` |
| D-02 | The reopen is refused while another milestone of the initiative is `building` | Both share one branch, and the AC tests of an unfinished milestone can be red by design (`define-build-uat.md` `## build`), so the checks of the fix would fail | Two `building` milestones at once |
| D-03 | The tamper check also accepts a change of an AC test file that was made in a recorded AC-test commit of another milestone of the same initiative; any other change refuses the reopen | Milestones often share a test file, and the user approved the ACs of the other milestone too; without this, often only the last milestone could be reopened | Each later change refuses the reopen |
| D-04 | Only `feature`, `guard`, and `docs` milestones can be reopened | After `done`, the code is the truth for a design (`plugin/references/design.md` `## UAT`), and a `spike` has nothing to try | Also `design` |
| D-05 | A bug that waits for another milestone: `uat` offers a `## Backlog` row, with no due field, and writes it only after a yes | A bug that only the chat holds is lost; a row due at the other milestone would show at once in `status` with `/specstral:define` for that milestone, and `release` names each new row before the merge | Always write the row; no row |
| D-06 | `uat` shows the open blockers of a `done` milestone, and "fix" reopens it | `release` does not fix a blocker, so a fix would need a new milestone | Leave each blocker to `release` |
| D-07 | The list to try has one item per AC, with no limit on its length, also for an AC that a test proves; an AC that a later AC supersedes gets no item | The user asks for the `uat` of a `done` milestone on purpose, so wants to try all of it; a superseded AC describes a behavior that is gone | A short list of the main path and what the tests see least |
| D-08 | `release` keeps its behavior: a blocker that stops the release still points to a new milestone. Only its reason in `release-and-quick.md` ("no CLI transition back to `building`") is corrected | One concern per quick, and the ACs are at the cap of 6 | `release` also names `/specstral:uat M-###` |
