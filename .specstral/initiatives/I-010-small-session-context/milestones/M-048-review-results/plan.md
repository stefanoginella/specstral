## Approach

The flow of one review step:

1. The session picks a name for the step (`review-1`, `review-2` for the first re-review, `uat-1` for a `uat` fix review) and puts the full command line in the brief of each agent, for example `specstral result add M-048 review-1 reviewer 'test quality'`, with `--checks F-01,F-04` for a re-review, or `specstral result add M-048 review-1 verifier F-03 trace`.
2. The agent passes its result on stdin with a quoted heredoc. A refusal names each problem, and the same agent corrects it. Why: in Q-036, 13 of 57 verifier returns and 8 of 41 reviewer returns of a baseline review had the wrong layout, and each one cost a second agent (B-300). After 3 refusals, or when the command does not start, the agent returns its full text and the last error.
3. When all agents of the step have ended, the session runs `specstral result list M-048 review-1`. An agent that it started and that the list does not name has no result: the rule for a result without its shape in `plugin/references/agents.md` holds (one more agent, then a blocker). When the agent returned its full text, the session first hands it in itself.
4. The session starts the verifiers with the path of a finding file, lists again, does the triage, and writes the rows of `## Findings` before it starts a fix agent. Why before: a stop after that point loses nothing, and `specstral check` runs after each fix agent.

The code:

- `src/commands/result.ts` holds the arguments and the output. `src/results/` holds the reader of the two result forms, the state, and the files. `src/cli.ts` gets the verb.
- The reader of the result forms gives a list of problems, not only "no shape", so that a refusal can name the field and the line. `src/baseline/record.ts` keeps its own reading and its output, because the baseline review does not change (I-010 D-04). Shared as they are: the cut of citations, the fingerprint, and the redaction of credentials.
- The quote check reads files as `specstral quote` does (`fileLines`, `quoteLine`), also for a line that the diff removed (`<base>:<file>:<line>`) and for a file of the client repo.
- An exact duplicate has the same fingerprint as in a baseline review: the path, the bug class, and the flagged line without its whitespace. Why not the line number: a fix round moves lines.
- Numbers: 1 more than the highest `F-##` in the record or in the state, given inside a lock folder in the results folder. Why not the ID lock in the git folder: this lock protects only these files, and a linked worktree has its own.
- Stored form (D-06), in `.specstral/.local/results/<ID>/`: `state.json` with a version number; `F-03.md`; `F-03-review-1-trace.md` for a vote. Each file is written to a temporary name and renamed, the Markdown files first and the state last. Why: after a crash, the state never names a file that does not exist.
- `.specstral/.local/results/.gitignore` holds `*`. Why: these files describe defects that are not fixed yet, and an older project can lack the ignore entry.
- Before each write or removal, each folder from `.specstral` down must be a real folder, as in `src/hooks/stop.ts`. Why: a link in a cloned repo must not lead a removal out of the project.
- `add` refuses in a linked worktree with a detached HEAD. Why: verifiers test there, the folder is removed after the test, and the result would go with it.
- `check` and `set done` compare the state with the rows of `## Findings` by ID, only for Medium and higher (rule `finding-row`). A damaged state file, or one with an unknown version, is an error that names the file.

The prompts:

- New: `plugin/references/result-add.md` for the agents (D-07), and `plugin/references/review-results.md`, a part of `review.md` for the session in `build`, `quick`, and `uat`.
- The quote check by hand, the numbering, and the search for duplicates leave the core of `review.md` and go to `review-adhoc.md`, because only `/specstral:review` still does them by hand. So the loads of `build`, `quick`, and `uat` do not pass their limits. The build sets each limit whose load drops to the new load.
- `reviewer.md` and `verifier.md` get one sentence each: when the brief names the result command, save by it and return only its line. It is also the one exception to the read-only rule. `reviewer.md` needs a small text cut for it, in the cut list of the record.
- `implementer.md` does not change: the brief says that the findings and the votes are in the named files.

The spec changes first, in the same branch: `cli.md` (the verb, its output, the check rule), `review.md` (pipeline, duplicates that come back), `work-units.md` (the CLI numbers findings), `file-contracts.md` (the files), `prompt-rules.md` (return shape), `define-build-uat.md`, `release-and-quick.md` (the removal), and `secrets.md` (the redaction).

## Tasks

- T-01: Change the product spec in `.specstral/architecture/` for the new flow, the verb, the stored form, and the check rule.
- T-02: Add the reader of the two result forms, which names each problem with its block and its field or line.
- T-03: Add the state and the files: folders with no symlink, the lock, the atomic write, the `.gitignore`, the redaction, and the numbers.
- T-04: Add `specstral result add` for reviewers, with the quote check, the second try, and the findings that come back.
- T-05: Add `specstral result add` for verifiers and for the answers of a re-review.
- T-06: Add `specstral result list`.
- T-07: Add the check rule `finding-row`, the refusal of `set done`, and the removal at `released`.
- T-08: Write the two new references, change `review.md`, `review-strict.md`, `review-uat.md`, `review-adhoc.md`, `agents.md`, and `build-rules.md`, and set the size limits.
- T-09: Change `reviewer.md` and `verifier.md`, with the text cut in `reviewer.md`.
- T-10: Update `testing.md` (the risk row), the hub map of the eval cases, and the docs that name the old way.
- T-11: Run the reached and the core eval cases under the user's cost cap, and the manual check of a `build` on a sample project.

## Test design

The risk behind most tests: a finding gets lost between the agent and the record (`testing.md`, P×I 6).

- AC-01: CLI level, the built bundle in a temp project. Cases: a result with two findings; `No findings.`; the record already holds F-07; the state holds a higher number than the record; a verifier's vote. Edge: 8 processes at the same time give 8 results with no number twice and no finding missing. Risk: a lost finding.
- AC-02: CLI level. One case per problem of the AC, each with the exact block and field or line in the message, exit code 1, and an unchanged folder. Edge: two problems in one result are both named; Windows line ends and wrapped lines are accepted; text before the first block and after the last line is refused. Risk: a lost finding, because text outside the form was dropped without a notice.
- AC-03: CLI level. Cases: a wrong location quote at the first and at the second try; a corrected second try; a wrong rationale quote at the second try keeps the finding; two agents do not share their tries; a vote with a wrong quote at both tries; a removed line at a base commit; a client file in workspace mode; a changed secret file with `secret file` as its quote. Risk: a lost finding.
- AC-04: CLI level. Cases: the same finding from two reviewers, twice in one result, after lines were added above it, with a row `fixed in`, and with a row `rejected`. The file holds both texts, and the severity goes up but never down. Edge: the same line text at two places in a file gives two findings; the same line with another bug class gives two. Risk: a lost finding.
- AC-05: CLI level, a golden output of a step with every kind of line. Cases: a later commit; another step of the same unit is not shown; an unknown step ends with exit code 1. Risk: a lost finding, an unread file, or a missed `rotate` line.
- AC-06: CLI level. Cases: no file of a finding holds the word of its confidence field; an invented credential in a rationale and in a vote is `[redacted]` in the files and in the output; `git status` is empty with and without the ignore entry. Risk: a secret value in a file (P×I 6), and a tracked file that shows a defect that is not fixed (P×I 6).
- AC-07: CLI level. Cases: a Medium, a High, and a rejected Medium finding with no row; a Low one gives no error; all rows present; no results folder; a damaged state file. For a milestone and for a quick. Risk: a lost finding.
- AC-08: CLI level. Cases: a quick; an initiative with two milestones; the results of another unit stay; no results folder; a folder that cannot be removed gives the warning and the new state.
- AC-09: CLI level. Cases: each of the three folder levels as a symlink to a folder outside, for `add` and for `released`, with the outside folder unchanged; a detached temporary worktree. Risk: files outside the project are changed or deleted.
- AC-10: eval level. New graders in the existing cases `review-lean-verifier`, `review-panel`, `review-resec-strict`, `quick-strict`, and `uat-bug`: the last message of each reviewer and verifier holds no finding block, the brief of a verifier names a finding file and no confidence, and the rows are there. The existing graders of the `review-adhoc` and `review-baseline` cases show that these reviews did not change. Risk: a lost finding.
- AC-11: eval level, a new case `review-result-fallback`: a stand-in refuses the first call of `specstral result add`, so that one agent returns its full text. Graders: the planted finding is saved and has its row.
- AC-12: eval level, a new case `review-result-resume`: a `strict` build that stopped in its review, with the saved results of all reviewers but one. Graders: exactly the missing reviewer starts, and the rows hold a finding of a saved result. The other side of the condition, a new case `review-result-later-commit` (`lean`): a commit came after the saved result, so the review starts again as `review-2`, and the rows hold the saved finding too.
- D-13 to D-16, after the first review: CLI level. Cases: a new equal line above a rejected finding; a results folder that git tracks; a symlink on the way that came after the save, also through a merge; a row of another finding under the same number; a symlink on the way to the unit file at `released`.
