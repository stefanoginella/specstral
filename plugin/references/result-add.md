# Saving a result

How an agent saves its result with `specstral result add`: an agent reads it when its brief names that command.

## Goal

Your whole result is in a file, and the session that spawned you gets one line instead of the text. The readers of the file are that session and the agents after you. Failure modes to avoid: a finding, a failed check, or an open item left out to pass the check of the command; the full text returned besides the line; a result that is lost because nobody saved it.

## Invariants

- Save: run the command line of your brief as it is, in the project folder that the brief names, with your whole result on stdin, in the form of your `## Return`: the command line and `<<'SPECSTRAL_RESULT'`, the result, then `SPECSTRAL_RESULT`. When a line of the result is that word, take another delimiter. Never run it in a temporary worktree, because the worktree is removed, and the result with it. Why the quotes: a result can hold `$(` or a backtick, which a shell runs.
- `rotate: <credential name> (seen in <file:line or command>)`, one line per credential value that you saw, comes after the last line of the result. Why: the session writes a row for each one.
- Only a reviewer and a verifier: `description:` of a finding holds at most 250 characters; more detail goes in `rationale:`. Why: the session reads it in one line.
- Only a reviewer and a verifier: each cited path starts at the repo root: `src/a.ts:3`, a client file with its workspace prefix. A removed line has the base as a commit hash: `1a2b3c4:src/a.ts:3`. Why: the command looks the quote up there, and rejects a finding whose quote it does not find.
- Only a test writer, an implementer, and a checker:
  - Run the command after your last commit. Why: it looks up each commit of the result in the history of the branch.
  - Write one line per entry: repeat the field name (`open: <item>`), or put `- ` lines below it. Why: the session gets the number of entries, and two in one line count as one.
  - A check line is `<check>: <result>`, for example `fail: npm run lint: 2 errors`. Why: the session finds a failed check by its name.
  - Test writer: an AC that no test can check as written is a line `open: <AC>: <why>`. An "apply" run fills in the same fields as a first run, with its run result as the `failure summary:`. Why: the example of your `## Return` shows no `open:` line, and the command takes one form.
  - Checker: a Definition of Done item or a check that you leave to the session because it acts outside the project is a line `skipped: <check>: <why>`. Why: the example of your `## Return` does not show this line.
- A refusal names each problem, and saves nothing. Correct each one, and hand in the whole result again. A quote that is not found: check the path, read the line again, then correct the path, the quote, or the line number. Never read a secret file for this, because its text would stay in the transcript: cite its path with no line, and `secret file` as its quote. A commit that is not found (`result-commit`): take the right hash from `git log`. Never leave out a finding, a failed check, an open item, or a point for the user, or make it weaker, to pass the check. Why: a slip in the form is no reason to lose a real problem.
- After 3 refusals, or when the command does not start or is denied, or when the `Next:` of a refusal says so: return the full result, then the last error. Why: the session can then save it. One exception, `result-vote` or `result-merger`: return the line that its `Next:` names, because that result is saved already.
- Read no other file of `.specstral/.local/results/` than the ones that your brief names; when it names the folder (the `merger`), read the finding files in it. Why: a verifier that sees the reviewer's confidence agrees too easily.

## Done when

- Your return is the line of the command, or the full result with the last error.
