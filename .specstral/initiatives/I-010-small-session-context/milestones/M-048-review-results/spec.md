---
id: M-048
title: review results
type: feature
rigor: strict
uat: no
status: done
spec_hash: 78eed1955fcb79541fbe96c0b18076a62e39c70e77289150847182b64465807a
ac_test_commits:
  - 438fcdf96a8632299b572611edeb30ae92ea4a67 fe14256691af
  - add98ddbfed177750bd2874548b1fe25bae44991 4d8b338be6d1
  - d9b5975e0924927c5a26afdac5992439c36ba104 78eed1955fcb
---

## Goal

The main session of `build`, `quick`, and `uat` fills up with the text of its agents, and reviewers and verifiers write 75% of it. After this milestone, these agents save their full result in files through a new command, `specstral result`, and the session gets one short line per finding. It opens a full text only when it needs it. The command also takes over exact work that the session does by hand today: the check of the form and the quotes, the numbers of the findings, and the search for exact duplicates. No finding may get lost on this new way. It is for users whose sessions get too large, at the same quality of the review.

## Scope

- `specstral result add`: saves the result of one reviewer or verifier, after a check of its form and its quotes. The result comes on stdin, in the form of the agent's `## Return` section.
- `specstral result list`: prints the short lines of one step of a unit. A step is one review of the unit: the first review, a re-review after a fix round, or the review of a `uat` fix.
- The first reviews, the re-reviews, and the `uat` fix reviews of `build`, `quick`, and `uat`, at both rigors, also in workspace mode.
- Verifiers get the path of the file of their finding. Fix agents get the folder and the finding IDs.
- The way out when an agent cannot run the command.
- A review that stopped in the middle goes on with the saved results.
- `specstral check` and `specstral set` protect the saved findings, and `specstral set <ID> released` removes the files (I-010 D-10).
- The spec and the plugin prompts of this flow, changed together (I-010 `## Approach`).

## Out of scope

- Findings that describe the same defect in other words: M-049.
- The results of the test writer, the implementer, and the checker: M-050.
- Briefs that the CLI writes: M-051.
- `/specstral:review` and the baseline review: they keep their way of taking results (I-010 D-04). So does `specstral quote`, which `/specstral:review` still uses.
- The CLI does not combine the votes of a panel into a result. The session does the triage, as today.
- The CLI does not write the rows of `## Findings` (D-03).

## Acceptance criteria

- AC-01: `specstral result add` prints one line with the IDs of the findings that it saved (`saved: F-03, F-04`, or `saved: no findings`) or, for a verifier, with the finding, the method, and the verdict, when the result has the form of the agent's `## Return` section; the numbers go on after the highest `F-##` of the unit, in its record or in its saved results, and no number is given twice, also when 8 agents save at the same time.
- AC-02: `specstral result add` exits with code 1, saves nothing, and names each problem with its block and its field or line, when the form is wrong: a missing or invalid field, a description over 250 characters, a line that belongs to no field, no `Checked:` or `Files not read:` line, a re-review with no answer for a finding that the command line names, or a vote on an unknown finding or with another method than the command line names.
- AC-03: `specstral result add` exits with code 1, saves nothing, and names each quote that is not in its file near the cited line, when an agent hands in such a result for the first time; at the second try it saves the result and marks the finding as `rejected: quote not found: <file:line>` when the quote of its location is still wrong, or keeps the finding and marks only the wrong citation when it is in the rationale; a verifier's vote with a wrong quote is never saved.
- AC-04: `specstral result add` gives no new number and prints `again: F-03`, when a finding has the same file, bug class, and code line as a finding of the unit that is already saved, also in the same result, after the line moved, or when the row of F-03 says `fixed in` or `rejected`; the file of F-03 then holds both texts, and F-03 has the higher of the two severities.
- AC-05: `specstral result list <ID> <step>` prints the agents whose result is saved with the commit that they read, and whether a later commit exists; then one line per finding (number, severity, confidence, `pre-existing` when it is, lens, location, bug class, description), per vote, and per answer of a re-review; then each `again:` line with the place and the text of its new report, each file that a reviewer did not read, each `rotate:` line, each other defect of a verifier, and the folder of the files, when the step has a saved result; it exits with code 1 and says so, when the step has none.
- AC-06: The folder `.specstral/.local/results/<ID>/` holds one Markdown file per finding, with its full text but without the reviewer's confidence, and one per vote; a text that looks like a credential stands there, and in every output of the command, as `[redacted]`; and `git status` shows none of these files, also when the project's `.gitignore` does not name the folder; `result add` and `result list` refuse a folder in which git tracks a file.
- AC-07: `specstral check` reports an error that names the finding, and `specstral set <ID> done` refuses, when a saved Medium, High, or Critical finding of a `building` unit has no row in `## Findings` of its record; a unit with no saved results gets no such error; both also refuse, when the row with the number of a saved finding is about another finding, or when a folder on the way to the saved results is a symlink or git tracks a file in it.
- AC-08: `specstral set <ID> released` removes the saved results of the quick, or of all milestones of the initiative, and no file of another unit; the state still changes and a warning names the folder, when the files cannot be removed.
- AC-09: `specstral result add` and `specstral set <ID> released` write and remove nothing outside the project, when `.specstral`, `.specstral/.local`, or a folder below it is a symlink, or, for `set`, a folder on the way to the unit file or that file; and `specstral result add` refuses and names the project folder to run it from, when it runs in a temporary worktree with no branch.
- AC-10: In a review of `build`, `quick`, or `uat`, each reviewer and verifier returns only the line of `result add`, the brief of a verifier names the file of its finding and not the reviewer's confidence, the brief of a fix agent names the folder and the finding IDs and not the full texts, and `## Findings` has a row for each saved Medium, High, or Critical finding.
- AC-11: The findings of an agent are saved and have their rows in `## Findings`, when the agent cannot run `specstral result add` and so returns its full text, which the session then hands in with the same command.
- AC-12: A rerun of the command starts only the reviewers whose result is not saved, and `## Findings` also has the findings of the saved ones, when the session stopped in the middle of a review and no commit came after the saved results.

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | The new verb is `specstral result`: `result add` saves the result of one agent, `result list` prints the short lines | The user's choice in batch 1: one verb with two clear steps, whose name also fits the agents of M-050 | `specstral finding`, which does not fit an implementer; `specstral handin` with a second verb for the list |
| D-02 | An agent returns one line with the IDs of its findings. When all agents of a step have ended, the session runs `result list` once and gets one line per finding | The user's choice in batch 1: the lines come from the files and not from a message that an agent copied, and a missing result shows | Each agent returns the short lines itself |
| D-03 | The session writes the rows of `## Findings`. `specstral check` reports an error, and `set done` refuses, while a saved Medium, High, or Critical finding has no row | The user's choice in batch 1: no finding gets lost, and the record has one writer | The CLI writes the rows, or also their results |
| D-04 | A result with a quote that is not found is refused once, with each wrong quote named, so the agent corrects it. With a wrong quote in the second try, the result is saved, and that finding is listed as `rejected: quote not found` | The user's choice in batch 1: about 18 of 2,022 earlier findings of this repo were rejected for their quote, and some were real | Reject at once, as before; refuse until each quote is right, where an agent can leave the finding out |
| D-05 | A finding that is reported again keeps its number, and the list shows `again: F-03`. When F-03 was fixed, the session treats it as open again; when it was rejected, it stays rejected | The user's choice in batch 2: a defect that comes back is not hidden, and nothing is checked twice | A new number for a fixed one, and no notice for a rejected one; drop both, as before |
| D-06 | Stored form: one Markdown file per finding and per vote, which agents read, and one JSON state file per unit, which only the CLI reads | The user's choice in batch 2: the baseline review already has one JSON state file, and a verifier must not see the reviewer's confidence, because it then agrees too easily | Only Markdown files, which the CLI would have to read back; only one JSON file, which costs each agent more tokens |
| D-07 | The rules on how an agent saves its result go in one new shared file in `plugin/references/`, which the brief names. The size limits of the agent files stay (B-305) | The user's choice in batch 2: the rules exist once, and the agents of M-050 use the same file | The rules in both agent files, with other text cut or with higher limits |
| D-08 | A rerun after a stop uses the saved results and starts only the missing agents, when no commit came after them | The user's choice in batch 2: a strict review starts 5 or more agents, and none has to run twice | Start the whole review again, as before |
| D-09 | A wrong quote only in the rationale does not reject the finding at the second try: the finding stays, and the wrong citation is marked | A Critical finding of a baseline review was lost for one wrong citation in its rationale (B-279). Shown to the user at gate 1 | Reject the finding, as the rule for reviews says today |

## Amendments

- D-13: AC-05 is stricter: an `again:` line also shows the place and the text of its new report, and its AC tests expect them (no question asked: a new defect on an equal line hid behind the number of a rejected finding, F-10, and the change only adds text; not taken: a new number for each such report, which breaks AC-04).
- D-14: AC-06 is stricter: `result add` and `result list` refuse a results folder in which git tracks a file (no question asked: the approved text already forbids that `git status` shows these files, and a tracked state holds the votes of somebody else, F-19 and F-21; not taken: a warning that goes on).
- D-15: AC-07 is stricter: `check` and `set done` also refuse a row of another finding under the same number, and a results folder that is a symlink or that git tracks (no question asked: in each case a saved finding got lost with no error, F-85 and F-98; not taken: the warning of the first version, which let `set done` pass).
- D-16: AC-09 is clearer: for `set <ID> released`, it also names the folders on the way to the unit file, and that file (no question asked: the write of the state left the project through them, F-20; not taken: to check only `.specstral` itself).
- D-17: the graders of the eval cases for AC-10, AC-11, and AC-12 are corrected, and new cases and tests cover what they missed; the text of these ACs stays (no question asked: the approved text already asks for what the corrected graders check, F-45 to F-47, F-54 to F-58, F-86 to F-89; not taken: none).
- D-22: the grader `fix-brief-no-full-text` accepts a line that names the vote files without their folder; the text of AC-10 stays (no question asked: AC-10 forbids only the full texts, and a correct brief failed, F-125; not taken: to ask for the full path in each brief, which costs tokens).
