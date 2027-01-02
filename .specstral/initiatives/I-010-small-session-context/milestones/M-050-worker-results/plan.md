## Approach

The flow of one agent run:

1. The session picks a step name: `tests-1` for the AC tests, `build-1`, `build-2` for each implementer run, `fix-1` for a fix round or the fix loop, and `verify-1` for the checker. In `uat`, the names count on. The brief holds the full command line, for example `specstral result add M-050 build-1 implementer`, and the path of `plugin/references/result-add.md`.
2. The agent passes its result on stdin, in the form of its `## Return` section. A refusal names each problem, and the same agent corrects it. After 3 refusals, or when the command does not start, it returns its full text and the last error (the rule of M-048, unchanged).
3. The session runs `specstral result list M-050 build-1` and works from the status. An agent that the list does not name has no result: the session hands in its full text when it has one, else the rule `- Return shape` of `plugin/references/agents.md` holds.

The code, on top of M-048 and M-049:

- `src/results/form.ts` has 409 lines, so the reader of the three new forms goes in a new file, `src/results/work.ts`. It uses the same helpers for lines, fences, and `rotate:` lines, and gives the same kind of problem list.
- The forms are those of the `## Return` sections. `none` is a value. Fields with more than one entry take one entry per line (`commits:` as today, and a repeated `fail:` or `open:` line). An entry can have indented lines below it, which belong to it. Why: agents wrap long lines, and M-048 accepts that too.
- A check line is split at its first `: `, so `npm run test:unit` stays whole.
- The commit check: each hash resolves to a commit that is an ancestor of HEAD, in the root or in the client repo. The client repo is read only in the safe form of `src/workspace.ts`. Why ancestor and not only "exists": a commit on another branch is as wrong for the record as a missing one.
- Stored form: `state.json` keeps `version: 1`, and an entry of `results` gets one new optional field for the work of these agents, as M-049 did for `groups`. The full text goes to `<agent>-<step>.md`, and a second save of the same agent and step to `<agent>-<step>-2.md`. Why keep both: a second agent finishes the work of a stopped one, and both results count.
- Each loaded value is checked before use, as for the other entries, because a cloned repo can hold a crafted state.
- `result list` prints the new lines after the `agent:` lines. The output of a step with only reviewers, verifiers, and a `merger` does not change.
- The rule `failed-check`, next to `finding-row`: it takes the newest checker result, and looks for each failed check in the rows of `## Findings` whose lens is `checker` and whose location holds the name of the check. The refusal prints the exact text for the location cell. `specstral check` gives the same as a warning (D-04).

The prompts:

- New: `plugin/references/worker-results.md`, for the session: the step names, what each line of the status asks for, the hand-in of a returned full text, and the rerun (D-07). `build-rules.md` names it in `## Parts` for every run that starts one of these agents.
- What the session does with each line stays in its present home: `ac-changes.md` (wrong AC test, open item), `build-rules.md` (failed check, major technical choice), and `live-write.md`. The new file only points there.
- `review-resume.md` says "the last step that has a result". It becomes the last review step. Why: a `verify-1` or `fix-1` step must not decide how a review goes on.
- `result-add.md` gets the few rules that only these agents need: run the command after the last commit, and an "apply" run of the test writer uses the same form as its first run.
- `test-writer.md`, `implementer.md`, and `checker.md` each get the one sentence that `reviewer.md` has. In `checker.md` it is also the one exception to its read-only rule.
- Room: `implementer.md` has about 25 characters left, `test-writer.md` about 30, and the loads of `build` and `uat` 1 or 2 tokens. So each addition needs a cut of the same size. First what the command now checks: for these agents, the session no longer reads the `## Return` section with `awk` and no longer compares each field. The cut list goes in the report, as in M-049.
- The `- Comments:` line is equal in three files by the prompt lint, so its new reason goes in all three (AC-08).

The spec changes first, in the same branch: a new area file `architecture/worker-results.md` for the three forms, the status lines, and the rule `failed-check`, because `review-results.md` is over its size limit; then `cli.md`, `define-build-uat.md`, `work-units.md`, `prompt-rules.md`, `file-contracts.md`, `workspace-flow.md`, and `secrets.md`, each with a pointer.

Prior work: Superpowers lets its implementer return at most 15 lines, and reported agents that could not write their report and report files that were committed to git (I-010 `## Approach`). The hand-in of the full text and the ignored folder of M-048 cover both.

## Tasks

- T-01: Change the product spec in `.specstral/architecture/`, with the new area file `worker-results.md`.
- T-02: Add the reader of the three forms, which names each problem with its field or line.
- T-03: Add `specstral result add` for the three agents: the commit check, the stored form, the files, and the redaction.
- T-04: Add the status lines to `specstral result list`.
- T-05: Add the rule `failed-check` to `set done` and `check`.
- T-06: Change the three agent files and `result-add.md`, with the text cuts, the new check lines of the implementer, and the two missing reasons.
- T-07: Write `worker-results.md` in `plugin/references/`, change `build-rules.md`, `agents.md`, `ac-changes.md`, `review-resume.md`, and the `build`, `quick`, and `uat` skills where they name a return, and set the size limits.
- T-08: Update the risk row in `testing.md`, the glossary, the hub map of the eval cases, and the user docs that name the old way.
- T-09: Run the new, the reached, and the core eval cases under the user's cost cap, and the manual check of a `strict` build on a sample project.

## Test design

The risk behind most tests: a failed check gets lost between the agent that reports it and the record (`testing.md`, P×I 6).

- AC-01: CLI level, the built bundle in a temp project. Cases: one full result of each agent; an implementer result with only `none` values; a checker with only passed checks. Edge: wrapped lines, Windows line ends, and one code fence around the result; a check name with a colon. Risk: a lost failed check.
- AC-02: CLI level. One case per kind of problem and per agent, each with the exact line of the message, exit code 1, and an unchanged folder. Edge: two problems are both named; the old line `checks:` is refused with the new form in the message; both contradictions of a checker result. Risk: a lost failed check.
- AC-03: CLI level. Cases: an unknown hash, a commit of another branch, a short and a full hash of a right commit, the harness commit of a test writer, `commits: none`, a client commit in workspace mode. Edge: the client repo is unchanged after the check. Risk: a program of the client repo runs on the host (P×I 6).
- AC-04: CLI level, one expected output per agent with every kind of line. Edge: a text of 250 and one of 251 characters; a major technical choice of 900 characters in full; a `|` in a text; a passed session check of an AC beside other passed checks; a step with a reviewer only prints what it printed before. Risk: a lost failed check.
- AC-05: CLI level. Cases: the full text in the file; two saves in one step; an invented credential in a live-write command, in the evidence of a failed check, and in an open item; `git status` shows nothing; `released` removes the files. Risk: a secret value in a file (P×I 6).
- AC-06: CLI level. Cases: no row; a row of another check; a row of another lens; the right row; a later result that passes; a `lean` unit with no checker result; a damaged state. For `check`: a warning and exit code 0. Risk: a lost failed check.
- AC-07 and AC-08: file level, in `test/audit-agents.test.ts`. The tests of M-040.AC-03 get the new ID, and their list of agreed differences gets the new lines of the implementer. The limits stay checked by the test of Q-036.AC-04.
- AC-09: eval level. New graders in `build-strict`, `build-lean`, `quick-strict`, and `uat-bug`: the last message of each of these agents is only the line of the command, and a `result list` of its step comes before the next agent and before the record change. Risk: a lost failed check.
- AC-10: eval level. `build-strict-live-write` (a live write reaches `## Blockers`), `build-unfinished-item` (an open item stays open), and a new case `worker-result-failed-check`: a `strict` unit whose Definition of Done has an item that fails at verify. Graders: the check is in the brief of the fix agent, or in `## Findings` and `## Blockers`. Wrong AC tests and major technical choices: a new case `worker-result-to-ask`, a rerun with both in one saved result.
- AC-11: eval level, a new case `worker-result-fallback`: the stand-in of `review-result-fallback` refuses the first call of `result add`, now of an implementer. Graders: the session hands in the text, and the open point is in the record.
- AC-12: eval level, in `worker-result-to-ask`: the session stopped after the save. Graders: no second implementer for the finished item before the question, and both points are in `## Blockers`.
