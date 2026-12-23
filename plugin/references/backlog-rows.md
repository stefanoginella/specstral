# Backlog rows

Which ideas and problems become a `## Backlog` row of `.specstral/roadmap.md`, and where the others go. Every command that ends with `<plugin root>/references/close.md` reads it, only when it has a candidate for a row: a suggestion, a problem outside its unit, a pre-existing finding, a blocker that the user turns into a row, or an idea of the user. `triage` keeps its own rules, a baseline review writes its rows by `<plugin root>/references/baseline-review.md`, and a `Rule:` row follows `close.md`. `<plugin root>` is the folder that holds this `references/` folder.

## Goal

A backlog that the user can read and order: each new row is a proven problem with a real effect, or something that the user asked for, and nothing else is lost silently. The readers are the user, and the later session that takes a row and has only its text. Failure modes to avoid: a row for a nice-to-have of the session or an agent; a second row for an idea that a row already holds; an idea of the user with no row; a rare data loss that only the chat names; a question to the user about a suggestion.

## Invariants

- A proven problem outside the unit with a real effect gets a row, `- B-###: <problem and its effect> (added <YYYY-MM-DD>)`, with the ID from `specstral new B` and no ` Source:` text. Why: work that closes rows must not add more rows than it closes.
  - Proven: the session saw it in an output of the run, or cites its `file:line` with the trigger.
  - A real effect: a user of the project gets a wrong result, or a check fails correct code or passes wrong code. A new option, a cleanup, or a missing test with no bug behind it has none.
- An idea that the user asked for, and that the unit does not take, always gets a row, with no test of its value, and ` Source: user.` ends the row's text, before the due field and the added date: `- B-###: <idea> Source: user. (due M-004) (added <YYYY-MM-DD>)`. It is an idea from the chat or a focus text (a note of a session or an agent in a handoff file is none), a bigger change that the user reports in `uat` and puts on the backlog, or an idea whose route away from a quick the user accepts. A blocker that the user turns into a row in `uat` or `release` also always gets its row, but without ` Source: user.`. Why: a later session can check a finding against the code, and an idea only against the user's wish.
- A rare problem is a proven one that needs a named, unusual trigger. With no named trigger, or when it happened to a real user, it is a normal problem. Why: a rare serious harm is cheap to keep and costly to forget, and mild edge cases fill the list.
  - Serious harm (a data leak, data loss, a security hole, or an unwanted live write): a row that starts with `Rare:` and says what must happen and what goes wrong, for example `- B-###: Rare: the disk gets full while add saves → the data file is cut off, and all bookmarks are lost. (added <YYYY-MM-DD>)`.
  - A milder harm (a wrong message, a slower run, a stop with a clear error): no row.
- A problem with no known way to happen in real use (the code or the docs show that nothing reaches it, not only that no trigger is named) gets no row. With serious harm, it is a known limit: one sentence in the section of its part in `architecture.md`, or in the area file of that part. `uat` and `release` do not write these files: `uat` puts it in `## Not added`, and `release` in its summary. Why: a session reads that file before it changes the part.
- A suggestion or problem that gets no row goes in `## Not added` of the unit record (`report.md`, or `Q-###.md`), one line each, `- <suggestion>: <reason>`, for example `- A --json option for list: no problem behind it`, and in the summary. The section stands before `## Learnings`, and exists only while it has a line. `setup`, `plan`, `define`, and `release` write no such section and name it only in the summary. A review finding stays in `## Findings` and is not repeated. Why: a later session can find it, and the user can still ask for the row.
- A pre-existing finding outside the unit's scope is not fixed. Its harm and its proof decide its result, at both rigors: `listed, B-###` with its row in one of these cases, else `listed` with no row. Its row has the form of a proven problem, or of a rare one. Why: Medium includes wrong behavior on an edge path that nobody may ever meet.
  - Critical or High, with confidence `high` or not refuted by its verifier.
  - Medium, with confidence `high` and a trigger of normal use.
  - Medium of serious harm (above), with confidence `medium` or higher.
  - With no known way to happen (above): `listed`, also when a case fits.
- An open `## Backlog` row that already holds the idea, compared by meaning, takes the place of a new row, also for an idea of the user. Before `specstral new B`, read the rows of the current branch, and those of the default branch and the active initiative branch, a branch that is not checked out with `git show <branch>:.specstral/roadmap.md`. Why: one home per idea, and a change on one branch never reaches the row of the other.
  - A row of the branch that would get the new row: add one short sentence with the new fact at the end of its text, before a ` Source:` text and the due and added groups; its ID, its date, and its other text stay. With no new fact, the row does not change.
  - A row that only the other branch holds stays as it is. Name it by its ID, with the new fact, in `## Not added` (`- <idea>: B-### on <branch> holds it; <new fact>`), or in the summary of a command with no unit record.
  - A finding that a row of either branch holds ends as `listed, B-###` with the ID of that row.

## Done when

- Each candidate is one new row, one sentence in an open row, a known limit, a finding with the result `listed`, or a line of `## Not added` (with no unit record: of the summary), and the user got no question about it.
