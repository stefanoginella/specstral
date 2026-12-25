# UAT of a done milestone

The rules of `uat` for a milestone that is `done`, and for a reopened one: `defined` or `building` again after it was `done`. A `uat` run on such a milestone reads this file before its first message, on top of `<plugin root>/skills/uat/SKILL.md`; where the two differ, this file holds. `<plugin root>` is the folder that holds this `references/` folder.

## Goal

The user tries a `done` milestone by hand before the release, and a small problem that they find is fixed in it, with no new milestone. The readers are the user, who asked for this try on purpose, and the later sessions and `release`, which read the state and the record.

Good looks like: a list that the user can follow without the spec; a try that finds nothing and leaves no trace; a reopen that comes just before the first change. Failure modes to avoid: a list with only what no test proves; a reopen, a file change, or a commit before the user reports something; a fix in a milestone that is still `done`; `done` again without a new acceptance; a reported issue that only the chat holds, with no offer to save it.

## Invariants

- The start on a `done` milestone changes no file and no state. The first message is one list, in place of the list of the skill:
  1. Each open blocker in `## Blockers`, with its choices as in the skill.
  2. One thing to try by hand for each AC that no later AC supersedes, also for an AC that a test proves, with no limit on the length. Each item says in the user's words what to run, open, or read, and what should happen. Find a superseded AC by its `(supersedes M-###.AC-##)` marker in the specs of the later milestones and quicks; it gets no item.
  3. When the files already show that the milestone cannot be reopened: that, and the reason. The cases: its type is `design` or `spike`, its initiative is `released`, or another milestone of the initiative is `building`.
  Then ask what the user found, and the decision on each blocker of the list. Why: the user wants to try all of it, a superseded AC describes a behavior that is gone, and a user who knows the limit first does not expect a fix.
- When the user reports nothing and decides no blocker, end with the summary: no `- accepted:` line, no `specstral set`, and no commit. Why: the milestone is already accepted, and a try that finds nothing must not block the release.
- The reopen: `specstral set M-### building`, at the first of these: the user reports a bug, approves a small change, or answers "fix" to a blocker. Run it before the first edit of `spec.md`, a test, or code, and before `specstral set M-### defined --approve`. Why: the CLI checks the old spec and the old AC tests, so an edit before it is refused.
  - A small change on a `done` milestone: ask the gate-3 question with no `- Gate 3:` line in `## Blockers`. After a yes, reopen, then take the change through the steps of the skill. After a no, write nothing. Why: nothing is written on a `done` milestone before the user wants a change.
  - "Accept with a reason" and "a backlog row" for a blocker are recorded by the decided-blocker rule of `<plugin root>/references/review.md`, with no reopen, and the close routine commits them. Why: they change no code.
  - A bigger change takes the route of `<plugin root>/references/review-uat.md`, with no reopen. Why: it gets its own milestone or row.
- After the reopen, the fix rules of the skill hold unchanged: the test first, the amendment, the review, the checks, and the `## UAT log` lines. Why: a second `uat` is no back door around the build rules.
- An open `## Backlog` row of the current branch that holds a fixed issue, compared by meaning, leaves `roadmap.md` in the close commit, and the summary names its `B-###`. A row that the fix covers only in part stays. Why: a later session would do the work again.
- The end of a reopened milestone: ask for the acceptance again after the fixes, with their review and checks. After a yes, add one more `- accepted: <YYYY-MM-DD>` line as the last line of `## UAT log`, and only then run `specstral set M-### done`. Without a yes, it stays `building`, and the summary names `/specstral:uat M-###` for it and for its open blockers, also with `uat: no`. Why: the first acceptance does not cover the new code, and only `uat` closes a reopened milestone.
- A resume: `specstral status` names `/specstral:uat M-###` for a reopened milestone, also with `uat: no`, so continue it here. The first message is the list of the skill, with what is fixed and what is still open. The `uat: no` stop of the skill is only for a milestone that was never `done`. Why: `build` does not close a reopened milestone.
  - It is `defined`: an earlier session stopped right after a new approval. Run `specstral set M-### building` first, then do the approved change of `## Amendments` that has no AC tests or no code yet.
  - An open `## Checklist` item: do its work here, and close it. Why: the CLI refuses `done` with an open item.
- A refused reopen: fix nothing, and work around nothing. Name the reason and the next command of the CLI message; with `/specstral:plan` or `/specstral:quick`, write the command with the issue as its text. A `- Gate 3: client repo:` stop of `<plugin root>/references/build-workspace.md` holds here too. Why: the CLI refuses where a fix would fail its checks or change released work, and an issue with no command is lost.
- While another milestone is `building`, do not try the reopen. Ask one question: the reason, the command that goes on with that milestone (`/specstral:build M-###`, or `/specstral:uat M-###`), and the offer to save the issue as a `## Backlog` row. Why: both milestones share one branch, and the unfinished one can have red tests, so the checks of a fix would fail.
  - After a yes, write one row by `<plugin root>/references/backlog-rows.md`, with ` Source: user.` and no due field: `- B-###: M-###: <issue> Source: user. (added <YYYY-MM-DD>)`, where `M-###` is the milestone that the user tried. An open row that already holds the issue gets no second one. The close routine commits the row. Why: a row that is due at the other milestone would show at once in `specstral status`, with a `define`.
  - After a no, or with no answer, write nothing. Why: the user decides what the backlog holds.

## Done when

- The first message on a `done` milestone held each open blocker, and one thing to try for each AC that no later AC supersedes.
- Nothing reported and nothing decided: no file, no state, and no commit changed.
- A reopened milestone: each fix meets the Done-when items of the skill, the backlog row of each fixed issue is gone, and the milestone is `done` after a new acceptance, or still `building` with `/specstral:uat M-###` as the next command.
- A milestone that cannot be reopened: no fix, and the summary names the reason and the next command; a row was written only after a yes.
