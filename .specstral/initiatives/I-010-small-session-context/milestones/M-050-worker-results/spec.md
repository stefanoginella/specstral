---
id: M-050
title: worker results
type: feature
rigor: strict
uat: no
status: done
spec_hash: 411b2a7a2473cca6de8ae4f257fa3a0e90aada5ff53c813f64e797f5df51ff2c
ac_test_commits:
  - ea124b4aeb9fe941acf8ec5caf44d29e9156575b caac1ac7ea20
  - 0a9f5e6caa882b60c67a7dfd9b30086c9c7cd897 24874deae90e
  - 6f80a50e051dcdeb4cb5a0a6196eaa7362b3aeee 4d3ed639501e
  - 3ca9e86167138418534ed1c14cda3e5df36a61bf 411b2a7a2473
---

## Goal

The test writer, the implementer, and the checker still return their whole result to the main session of `build`, `quick`, and `uat`, about 21,000 tokens in an average `build` (I-010 D-13). After this milestone, they save it with `specstral result add`, as the reviewers do since M-048, and the session reads a short status. The status always names each failed check, open item, wrong AC test, major technical choice, and live write, so none of them gets lost between the agent and the record. It is for users whose sessions get too large, with the same quality of the build.

## Scope

- `specstral result add <ID> <step> <agent>` for `test-writer`, `implementer`, and `checker`: it checks the form and the commits, saves the full text in a file, and prints one line.
- `specstral result list <ID> <step>`: also prints the short status of these agents.
- The runs of these agents in `build`, `quick`, and `uat`, at both rigors, also in workspace mode: the AC tests, each implementer run, each fix round, and verify.
- The implementer reports one line per check.
- A failed check of the checker cannot get lost at `specstral set <ID> done`.
- The ways out: an agent that cannot run the command, and a session that stopped after a save.
- The spec and the plugin prompts of this flow, changed together (I-010 `## Approach`), and the text cuts that make room in the prompts (B-305).

## Out of scope

- A command that closes checklist items or checks that an item is done (B-348).
- Briefs that the CLI writes: M-051.
- The `explorer` in `build` and `quick`: M-052.
- A fix that the test writer only proposes ("propose"): it returns the diff to the session, as today (D-08).
- The verify that the session runs itself in a `lean` unit: no agent hands in a result there.
- `/specstral:review`, the baseline review, `plan`, `define`, `triage`, and `setup` (I-010 D-04).

## Acceptance criteria

- AC-01: `specstral result add <ID> <step> <agent>` saves the result and prints one line with the agent, the step, and the numbers of failed checks, of open items, and of points for the user (`saved: implementer build-1, failed: 1, open: 2, to ask: 1`), when the agent is `test-writer`, `implementer`, or `checker` and stdin has the form of its `## Return` section.
- AC-02: `specstral result add` exits with code 1, saves nothing, and names each problem with its field or line, when a result of these agents has a missing field, a field given twice, or a line that belongs to no field, or when a checker result says `result: pass` beside a `fail:` line, or `result: fail` with no `fail:` and no `not run:` line, or when two failed checks have the same name, one entry names more than one commit, or `none` stands with more text.
- AC-03: `specstral result add` exits with code 1, saves nothing, and names the commit, when a commit in a result of the test writer or the implementer is not in the history of the current branch, in workspace mode of the root or the client repo.
- AC-04: `specstral result list <ID> <step>` prints one line for each commit, failed check, AC test that a later task makes pass, wrong AC test, major technical choice, live write, red run, check that did not run or was skipped, open item, and suggestion of these agents, and the path of the file with the full text; wrong AC tests, major technical choices, and live writes stand there in full, every other text over 250 characters is cut and ends with `…`, and passed checks and map lines are only a number, except each passed session check of an AC.
- AC-05: The results folder of the unit has one Markdown file per saved result of these agents with its full text, also when the same agent saves twice in one step, and a text that looks like a credential stands there and in every output as `[redacted]`; `specstral set <ID> released` removes these files too.
- AC-06: `specstral set <ID> done` refuses and names the check, and `specstral check` prints a warning, when the newest saved checker result of a `building` unit has a failed check with no row of the lens `checker` for it in `## Findings`; neither happens, when a later checker result has no failed check.
- AC-07: `plugin/agents/implementer.md` asks for one `pass:` or `fail:` line per check, and one `later:` line for the AC tests of later tasks, in place of the line `checks:`; every other text that M-040.AC-03 names is still in each agent file word for word, except its pointers, when compared with commit 1702287 (supersedes M-040.AC-03).
- AC-08: `plugin/agents/implementer.md` says why a new file is named by area and behavior and why comments are short, and each agent file is still within its limit of Q-036.AC-04, when the milestone is done.
- AC-09: In `build`, `quick`, and `uat`, each test writer, implementer, and checker returns only the line of `result add`, and the session lists the step before its next step, when the brief of the agent names the command.
- AC-10: Each failed check, open item, wrong AC test, major technical choice, and live write that an agent saved is in the next brief, in an open checklist item, or in `## Blockers`, as its rule says, when the session goes on after that agent.
- AC-11: The result of an agent is saved and its open points reach the record, when the agent cannot run `specstral result add` and so returns its full text, which the session then hands in with the same command.
- AC-12: A rerun starts no agent for work that a saved result reports as done, and the points of that result reach the record, when the session stopped after the save and before it wrote the record.

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | Each of the three agents saves its result with `specstral result add` and returns only the one line that it prints. The session then runs `specstral result list` and reads the short status | The user's choice in batch 1: reviewers work this way (M-048 D-02), and a result that was never saved shows at once | `result add` prints the whole status and the agent returns it, so the session trusts text that an agent copied |
| D-02 | The implementer reports one `pass:` or `fail:` line per check, as the checker does, and a `later:` line for the AC tests that a later task makes pass. This replaces the `checks:` line that M-040.AC-03 keeps | The user's choice in batch 1: the command can then show each failed check | Keep the free text line, in which the command cannot see a failed check |
| D-03 | The room in `implementer.md` comes from a text cut, and each cut is listed in the report. The limit of Q-036.AC-04 stays (B-305) | The user's choice in batch 1: every implementer run loads this file | A higher limit, with an AC that supersedes Q-036.AC-04 |
| D-04 | `specstral set <ID> done` refuses while the newest checker result has a failed check with no row in `## Findings`. `specstral check` only warns | The user's choice in batch 1 was an error in both. Changed here, shown at gate 1: the checker runs `specstral check` itself, so an error would make its next run fail because of its last one | An error in `check` too; only a rule in the prompt |
| D-05 | The status shows wrong AC tests, major technical choices, and live writes in full, cuts every other text at 250 characters, and gives passed checks as a number. A passed session check of an AC keeps its line | The user's choice in batch 2: the session needs those three in full to ask the user. The last part is added here: the `verify` item records each session check | Every line short; everything in full |
| D-06 | `result add` refuses a commit that is not in the history of the branch | The user's choice in batch 2: the record and later commands cite these commits | Check only the form |
| D-07 | A rerun lists the last saved result of these agents first, and works from it | The user's choice in batch 2: reviews work this way (M-048 D-08), and no point is reported twice | Only the checklist and git, as before |
| D-08 | A fix that the test writer only proposes is not handed in | The session judges the whole diff at once, so a file saves nothing. Shown at gate 1 | A fourth form for `result add` |

## Amendments

- D-10: AC-02 is stricter: the command also refuses two failed checks with the same name, a second commit in one entry, and `none` with more text (no question asked: each of them hides a failed check or a commit, or shows a point that is none, F-06, F-09, and F-30; not taken: save such a result and count each part).
- D-11: new tests and corrected graders cover more, the texts of the other ACs stay: an optional field with no value, an entry with no name, each kind of line that is cut, a checker with only `skipped:` lines, and the output of `failed-check` in the CLI tests; one grader per point in `worker-result-to-ask`, an "apply" brief with no command, a failed check of an implementer, a test writer and a checker in `uat`, and a rerun after a saved checker result in the evals (no question asked: the approved texts already ask for what they check, F-15 to F-27; not taken: one more case in workspace mode).
- D-12: the graders of the rerun cases take the list of the last step from the output of the command, not from its text; the graders of a listed step in 8 other cases (`build-strict`, `build-lean`, `quick-strict`, `uat-bug`, `uat-small-change`, `uat-strict-bug`, `build-strict-live-write`, `build-unfinished-item`) take its text or its output; and the saved results of the scaffolds have one entry per line; the texts of the ACs stay (no question asked: a correct run that listed the steps in a loop failed, and the new check is about the same list; not taken: a pattern for each form of a loop).
