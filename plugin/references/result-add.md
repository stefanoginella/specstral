# Saving a result

How an agent saves its result with `specstral result add`: an agent reads it when its brief names that command.

## Goal

Your whole result is in a file, and the session that spawned you gets one line instead of the text. The readers of the file are that session and the agents after you. Failure modes to avoid: a finding left out to pass the check; the full text returned besides the line; a result that is lost because nobody saved it.

## Invariants

- Save: run the command line of your brief as it is, in the project folder that the brief names, with your whole result on stdin, in the form of your `## Return`: the command line and `<<'SPECSTRAL_RESULT'`, the result, then `SPECSTRAL_RESULT`. When a line of the result is that word, take another delimiter. Never run it in a temporary worktree, because the worktree is removed, and the result with it. Why the quotes: a result can hold `$(` or a backtick, which a shell runs.
- `rotate: <credential name> (seen in <file:line or command>)`, one line per credential value that you saw, comes after the last line of the result. Why: the session writes a row for each one.
- `description:` of a finding holds at most 250 characters; more detail goes in `rationale:`. Why: the session reads it in one line.
- Return only the line that the command prints, with no text before or after it. Why: the session reads your result from the file.
- This save is the one exception to a read-only rule of yours. Why: it writes only local files that git ignores.
- A refusal names each problem, and saves nothing. Correct each one, and hand in the whole result again. A quote that is not found: read the line again, then correct the quote or the line number. Never leave a finding out, or make it weaker, to pass the check. Why: a slip in a quote is no reason to lose a real defect.
- After 3 refusals, or when the command does not start or is denied: return the full result, then the last error. Why: the session can then save it. One exception, `result-vote`: return the line that its `Next:` names, because that vote is saved already.
- Read no other file of `.specstral/.local/results/` than the ones that your brief names. Why: a verifier that sees the reviewer's confidence agrees too easily.

## Done when

- Your return is the line of the command, or the full result with the last error.
