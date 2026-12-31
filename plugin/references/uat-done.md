# UAT of a done milestone

The rules of `uat` for a milestone that is `done`, and for a reopened one: `defined` or `building` again after it was `done`. A `uat` run on such a milestone reads this file before its first message. Where it differs from `<plugin root>/skills/uat/SKILL.md` (the skill), `backlog-rows.md`, or `build-workspace.md`, this file holds. `<plugin root>` is the folder that holds this `references/` folder.

## Goal

The user tries a `done` milestone by hand before the release, and a small problem that they find is fixed in it, with no new milestone. The readers are the user, who asked for this try on purpose, and the later sessions and `release`.

Good looks like: a list that the user can follow without the spec; a try that finds nothing and leaves no trace; a reopen that comes just before the first change. Failure modes to avoid: a list with only what no test proves; a reopen, a file change, or a commit before the user reports something; a fix in a milestone that is still `done`; `done` again without a new acceptance; a reported issue that only the chat holds.

## Invariants

- The start on a `done` milestone changes no file and no state. The first message is one list, in place of the list of the skill:
  1. Each open blocker in `## Blockers`, with its choices as in the skill.
  2. One thing to try by hand for each AC that no later AC supersedes, also for an AC that a test proves, with no limit on the length. Each item says in the user's words what to run, open, or read, and what should happen. A `(supersedes M-###.AC-##)` marker in the spec of a later milestone or quick shows a superseded AC: it gets no item, but one line that names it and the later AC.
  3. When the files already show that the milestone cannot be reopened: that, and the reason. The cases: its type is `design` or `spike`, its initiative is `released`, or another milestone of the initiative is `building`.
  Then ask what the user found, and the decision on each blocker of the list. Why: the user wants to try all of it, a superseded AC describes a behavior that is gone, and a user who knows the limit first does not expect a fix.
- When the user reports nothing and decides no blocker, end with the summary: no `- accepted:` line, no `specstral set`, and no commit. Why: the milestone is already accepted, and a try that finds nothing must not block the release.
- The reopen: `specstral set M-### building`, at the first answer that leads to a change of code, tests, or spec: a reported bug, a small change that the user asks for, or, for a blocker, "fix", an `- Agent:` step to run again, or an answer to a `- Gate 3:` question whose work is still to do. Run it before the first edit of `spec.md`, a test, or code, and before `specstral set M-### defined --approve`. Why: the CLI checks the old spec and the old AC tests, so an edit before it is refused.
  - Right after it, write one `## UAT log` line per reported issue or requested change, with the result `open`; the fix replaces `open` with its result. Why: a session that stops before the fix loses no issue.
  - A small change that the user asks for: reopen with no question, then take it through the steps of the skill. What the skill calls no request yet: write nothing. Why: a `done` milestone changes only for a change that the user wants.
  - No reopen for "accept with a reason" and "a backlog row", recorded as the skill says for each kind of blocker, and for a live-write answer, by `live-write.md`. The close routine commits them. Why: they change no code.
  - No reopen for a bigger change: it takes the route of `<plugin root>/references/review-uat.md`. When the initiative is `released`, it gets no new milestone there: name `/specstral:quick` or `/specstral:plan` with the change as its text. Why: a released initiative takes no more work.
- After the reopen, the fix rules of the skill hold: the test first, the amendment, the review, and the checks. Why: a second `uat` is no back door around the build rules.
  - A `docs` or `guard` milestone: no reproduction test. The check that proves a fix, and the lenses of its fix review, are those of `<plugin root>/references/build-types.md`, and the log result is `fixed in <commit>`. Say so in `<issues>`. Why: these types have no tests.
- An open `## Backlog` row of the current branch that holds a fixed issue, compared by meaning, leaves `roadmap.md` in the close commit, and the summary names its `B-###`. A row that the fix covers only in part stays. Why: a later session would do the work again.
- The end of a reopened milestone: ask for the acceptance again after the fixes, with their review and checks. After a yes, add one more `- accepted: <YYYY-MM-DD>` line as the last line of `## UAT log`, and only then run `specstral set M-### done`. Without a yes, it stays `building`, and the summary names `/specstral:uat M-###` for it and for its open blockers, also with `uat: no`. Why: the first acceptance does not cover the new code, and only `uat` closes a reopened milestone.
- A resume of a reopened milestone, also with `uat: no`, in this order:
  1. A `defined` one: `specstral set M-### building`. Why: an earlier session stopped right after a new approval.
  2. An amendment of `## Amendments` with no AC tests or no code yet: do it before anything else. Why: it is approved, and the old tests do not cover it.
  3. The `open` lines of `## UAT log` (one with `waits:` only after its yes), and an open `## Checklist` item: do its work here, and close it. Why: the CLI refuses `done` with an open item.
  4. The list of the skill, with what is fixed and what is still open.
- A refused reopen: fix nothing, and work around nothing. Name the reason, and end with a command that carries the issue as its text. It is the command of the CLI message; else, for something that the user can put right first (an edited spec, a changed test, the client repo), the step that the message names, and then `/specstral:uat M-### <issue>`. Why: the CLI refuses where a fix would fail its checks or change released work, and an issue with no command is lost.
  - In workspace mode, the summary names the items of the refusal, and `## Blockers` gets no `- Gate 3: client repo:` line. Why: the milestone stays `done`, and nothing would remove the line.
- While another milestone is `building`, do not try the reopen. Ask one question: the reason, the command that goes on with that milestone (`/specstral:build M-###`, or `/specstral:uat M-###`), and the offer to save the issue as a `## Backlog` row. Why: both milestones share one branch, and the unfinished one can have red tests, so the checks of a fix would fail.
  - After a yes, write one row by `<plugin root>/references/backlog-rows.md`, with no due field: `- B-###: M-###: <issue> (added <YYYY-MM-DD>)`, where `M-###` is the milestone that the user tried. A bug gets no ` Source:` text, and an idea for a change gets ` Source: user.` after the issue. An open row that already holds the issue gets no second one. The close routine commits the row. Why: a row that is due at the other milestone would show at once in `specstral status`, with a `define`.
  - After a no, or with no answer, write nothing. Why: the user decides what the backlog holds.
  - A blocker that the user wants fixed stays in `## Blockers`, with no row and no offer. Why: one home per problem.

## Done when

- The first message on a `done` milestone held each open blocker, and one thing to try for each AC that no later AC supersedes.
- Nothing reported and nothing decided: no file, no state, and no commit changed.
- A reopened milestone: each fix meets the Done-when items of the skill, the backlog row of each fixed issue is gone, and the milestone is `done` after a new acceptance, with no `open` log line, or still `building` with `/specstral:uat M-###` as the next command.
- A milestone that cannot be reopened: no fix, and the summary names the reason and the command with the issue; a row was written only after a yes.
