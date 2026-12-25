# Eval authoring

The rules for writing eval cases, graders, and fixtures of this repo, and for running them. The harness itself: [evals](evals.md).

## Graders

- Patterns: test each new pattern with `node -e "new RegExp('<pattern>')"` before the AC-test commit, and match it against a line of its case's own scaffold or fixture output, not only its syntax. Why: JavaScript refuses inline flags such as `(?i)`, and such a grader fails in every run (M-004 F-13); a valid pattern can still miss the real line (M-022 F-06).
- Graders on `.git/eval-user.jsonl`: match only inside the `question`, `text`, `options`, or `descriptions` strings of a batch line, never the whole line. Why: the line also holds the scripted `answer`, so a whole-line match passes on the answer (Q-010 D-05, D-07, F-10: two false passes).
- In a `.git/eval-user.jsonl` question string, a line's first word follows `\n` with no word boundary, so a grader regex uses `(?:\b|(?<=\\n))` before it, never `\b` alone. Why: a Q-012 grader missed every line start.
- A grader that checks that a text batch does not offer a phrase reads only its reply line, except for batch 1, where it can read the whole text. Why: a gate can quote the user's reply above it (Q-014 F-10, a false fail), and before batch 1 there is no reply to quote (Q-042 F-05).
- A grader that checks the commits of a run reads them from the `eval-root-listing` hook of the eval git tool, which lists each commit's files after every git write: `.git/eval-commits.txt` (kind, `Refs:` trailers, subject), `.git/eval-commit-messages.txt` (kind, files, whole message on one line; Q-040), and `.git/eval-commit-bodies.txt` (the message with its own lines; Q-041). Why: no trace grader sees them (Q-013 AC tests).
- A grader that counts agent spawns keys on `"name":"Agent","input":` with `"parent_tool_use_id":null`. Why: the `system` task events of the stream-json trace (`task_started`, `task_progress`) also name `subagent_type` (Q-017 F-22).
- An eval case that depends on a count in a prompt has a grader that the count was reached. Why: `setup-missing-values` never reached its 5 values (Q-024 learnings).

## Cases and fixtures

- A case that grades the waiting form of a session ending keeps the ask tool and gives long content (a table), so the long-question rule sends the batch as text; a case with no ask tool is "no way to ask" (`interview.md`, `start.md`), which allows the rerun form. Why: Q-012 F-01, a false fail.
- A release case has the scripted reply tool. Why: a gate-2 list past the long-question limit goes as text (Q-016 learnings).
- A fixture for a habit that grows with the size of a unit (commits per task, record commits) needs a unit as large as a real one. Why: a strict eval run made one record commit while the strict units of this repo made one per task (Q-013 learnings).
- The changelog entries of a fixture are true of its code. Why: a release session leaves out an entry whose feature it does not see (Q-016 D-05).

## Runs

- A change to a skill's summary line reaches every eval case of that skill (five skills reached about 100 cases in Q-012), so a smoke run under a cap picks its cases by the hub rule ([eval reach](eval-reach.md)). Why: the Q-012 cap of $45.
- No edit of `plugin/` while an eval run is in flight. Why: an eval run reads `plugin/` live (Q-018 learnings).
- A conflict in `evals/reach-map.json` at a merge keeps every run of both sides by the `addRun` rule (the 3 newest per case). Why: the v0.14.0 and v0.15.0 combined releases.
