# Saving a result

How an agent saves its result, when its brief names `specstral result add`.

## Goal

Your whole result is in a file, and the one that spawned you, "the session" below, gets one line instead of the text. The readers of the file are that session and the agents after you. Failure modes to avoid: a finding, a failed check, or an open item left out to pass the check of the command; other text returned besides the line; a result lost because nobody saved it.

## Invariants

- Save: run the command line of your brief as it is, in the project folder that it names, with your whole result on stdin, in the form of your `## Return`: the command line and `<<'SPECSTRAL_RESULT'`, the result, then `SPECSTRAL_RESULT`. When a line of the result is that word, take another delimiter. Never run it in a temporary worktree, which is removed with the result in it. Why the quotes: a result can hold `$(` or a backtick, which a shell runs.
- After a save, return only the line that the command prints, with no word before or after it, also when its numbers leave something out, such as a check that did not run. Why: the session reads the list, which shows each one.
- `rotate: <credential name> (seen in <file:line or command>)`, one line per credential value that you saw, comes after the last line of the result. Why: the session writes a row for each one.
- Only a reviewer and a verifier: `description:` of a finding holds at most 250 characters; more detail goes in `rationale:`. Why: the session reads it in one line.
- Only a reviewer and a verifier: each cited path starts at the repo root: `src/a.ts:3`, a client file with its workspace prefix. A removed line has the base as a commit hash: `1a2b3c4:src/a.ts:3`. Why: the command looks the quote up there, and rejects a finding whose quote it does not find.
- Only a review lead:
  - `result`, `lenses`, and `fixed` stand there once, each on one line, with a comma between two names. Each other field takes one line per entry, by `- Write one line per entry` below. `none` stands alone.
  - A refusal `result-review` names what the review still lacks, such as a vote or a row: do that step, then save again. It counts as one of the 3 refusals below only when it names the same lines again. Why: each step that you do can show the next missing one.
  - You also read the finding and vote files that the review rules name.
- Only an explorer:
  - Each of the seven fields stands there once, `none` alone when it has nothing to say. More than one entry: `- ` lines below the field name, with nothing beside it. `map` is free text, with each further line indented. Why: the command refuses a field given twice, and a line at the left edge belongs to no field.
  - An entry of `files`, `new files`, `tests`, and `docs` is `<path>: <text>`. The path starts at the project root and has no line number; a client file has its workspace prefix. In `files`, `tests`, and `docs`, it is an existing file, never a folder: a file to create goes in `new files`. Why: the command looks each path up, and the next agents open it.
- Only a test writer, an implementer, and a checker:
  - Run the command after your last commit. Why: it looks up each commit of the result in the history of the branch.
  - Write one line per entry, also per commit: repeat the field name (`open: <item>`), or put `- ` lines below a field name with nothing beside it. Why: the session gets the number of entries, and a `- ` line below a text is a part of that entry.
  - Two failed checks need two names. Why: the session finds a failed check by its name, the text before the first `: `.
  - Two lines that the example of your `## Return` does not show: `open: <AC>: <why>` of a test writer, for an AC that no test can check as written, and `skipped: <check>: <why>` of a checker, for a check that it leaves to the session.
  - Test writer: an "apply" run fills in the same fields as a first run, with its run result as the `failure summary:`. Why: the command takes one form.
- A refusal names each problem, and saves nothing. Correct each, and hand in the whole result again. A quote that is not found: check the path, read the line again, then correct the path, the quote, or the line number. Never read a secret file for this, because its text would stay in the transcript: cite its path with no line, and `secret file` as its quote. A commit that is not found (`result-commit`): take the right hash from `git log`. Never leave out a finding, a failed check, an open item, or a point for the user, or make it weaker, to pass the check. Why: a slip in the form is no reason to lose a real problem.
- After 3 refusals, or when the command does not start or is denied, or when the `Next:` of a refusal says so: return the full result, then the last error. Why: the session can then save it. One exception, `result-vote`, `result-merger`, or `result-lead`: return the line that its `Next:` names, because that result is saved already.
- Read no other file of `.specstral/.local/results/` than your brief names; when it names the folder (the `merger`), read the finding files in it. Why: a verifier that sees the reviewer's confidence agrees too easily.

## Done when

- Your return is only the line of the command, or the full result with the last error.
