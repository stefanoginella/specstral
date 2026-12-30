## Approach

The flow of one review step:

1. The reviewers save their results, and the session lists the step, as before. An extra reviewer of unread files also ends first. Why: a finding that is saved after the groups is in none of them.
2. With 2 or more findings that are not rejected for their quote, the session starts one `merger`. Its brief names the project folder, the command line `specstral result add <ID> <step> merger`, the results folder, and `result-add.md`. The `merger` reads the lines with `specstral result list`, opens the finding files and the cited code of possible pairs, and compares the code, not only the words. It hands in only numbers.
3. It returns the one line of the command, for example `saved: F-02 with F-11, F-24`. The session joins this line with the list that it already has, and lists again only after the verifiers. Why: a second full list would cost the context that the milestone saves.
4. Verifiers get only the file of a main finding, with its severity: 1, or the panel of 3. When a vote names a finding of the group as another defect, the session starts verifiers for that finding with its own file and number, in the same step.
5. The triage decides once per group. The fix agent gets every number of the group. The re-review has every number in `--checks`, so a finding that the fix does not close is open again on its own.

The command:

- `src/results/form.ts` reads the third form: `group:` lines or `No groups.`. `src/results/state.ts` stores the groups in the saved result of the agent `merger`, and checks them when it loads a state, because an ID from it becomes a file name. `src/commands/result.ts` gets the arguments, the refusals, and the changed lines of the list.
- The stored form gets one optional key, and its version stays 1. Why: no released version has written this file (0.31.0 has no `specstral result`), and a state with no groups stays valid.
- The main finding is the one with the highest severity. Why: the severity of its own row is then right with no change, and `finding-row` needs no new rule.
- A group is `pre-existing` only when each of its findings is. Why: such a finding outside the scope is not fixed, so one wrong mark would hide a defect of the unit.
- A vote names another defect in its `other defect:` field, whose text then starts with the number, for example `F-11: Medium src/a.ts:3 "...": ...`. The vote form accepts this number before the severity (a part of T-02). Why: the list already prints this field. A session that sees a number of the group there treats that finding alone, not as a lead for the next re-review.
- The refusals that need a repair of the project, the temporary worktree, the lock, and the redaction hold for the `merger` as for the other agents.

The prompts:

- New: `plugin/agents/merger.md` (tools: Read, Grep, Glob, Bash), with the lines that the prompt lint keeps equal in each agent file, and `plugin/references/review-merge.md`, a part of `review.md` that the session of `build`, `quick`, and `uat` reads only when a step has 2 or more findings that can be grouped. Why a part: the loads of `build`, `quick`, and `uat` have 7, 26, and 3 tokens left, and older AC tests hold the load of `quick`.
- The pointer to the part needs about 40 tokens in the core. They come from text cuts in `review.md` and `review-results.md`, in the cut list of the record. The limits of these commands do not go up.
- The descriptions of the 7 other agents get shorter, so that the always-loaded text stays at 1,100 tokens or less (D-01).
- `verifier.md` has about 95 tokens left. Its line `- Judge the finding as written` gets the rule for a file with several texts.
- `review-resume.md` is at its limit: the rerun rule of AC-12 goes in `review-merge.md`, with a short pointer.
- `config.yaml` template: the comments of `lean` and `strict` name the `merger`. No key changes.

The spec changes first, in the same branch: `review-results.md` (verb, output, files), `review.md` (pipeline), `work-units.md` (agents by rigor), `prompt-rules.md` (delegation limits, return shape), `cli.md`, `file-contracts.md`, and `project-files.md` (the roles), all in `.specstral/architecture/`, and `glossary.md` (the term Merger).

## Tasks

- T-01: Change the product spec in `.specstral/architecture/` and the glossary for the `merger`, the groups, and the flow.
- T-02: Add the form of the groups, their place in the state, and `specstral result add <ID> <step> merger` with its refusals.
- T-03: Add the groups to the finding files and to `specstral result list`.
- T-04: Write `plugin/agents/merger.md`, shorten the other agent descriptions, and add the agent to the size limits and the prompt lint.
- T-05: Write `plugin/references/review-merge.md`, and change `review.md`, `review-results.md`, `review-strict.md`, `review-resume.md`, `result-add.md`, `agents.md`, `verifier.md`, and the `config.yaml` template, with the text cuts.
- T-06: Update `testing.md` (the risk row), the hub map of the eval cases, and the user docs that describe the review.
- T-07: Run the `merger` once on the findings of the first review of M-048, compare its groups with the ones made by hand, and correct its rules when a group is wrong.
- T-08: Run the reached and the core eval cases under the user's cost cap, and the manual check of a `build` on a sample project.

## Test design

The risk behind most tests: a finding gets lost between the agent and the record (`testing.md`, P×I 6). The eval cases for AC-05 to AC-12 start from saved results that their scaffold writes, as in `review-result-resume`. Why: the findings, and so the right groups, are then known.

- AC-01: CLI level, the built bundle in a temp project. Cases: one group; two groups; a group of three; `No groups.`; the main finding by severity, and by number when equal. Edge: Windows line ends, blank lines, and a code fence around the result; a milestone and a quick.
- AC-02: CLI level. One case per problem of the AC, each with its exact line, exit code 1, and unchanged files. Edge: two problems at once are both named; a finding of another step, also one that only came back in this step; an unknown number. Risk: a lost finding.
- AC-03: CLI level. Cases: the main file holds the description, the rationale, and the quote of each finding under its number; the other files keep their text; no confidence in any file; a credential stays `[redacted]`. Edge: a finding that came back in a later step keeps the group in its file. Risk: a lost finding, and a secret value in a file (P×I 6).
- AC-04: CLI level, a golden output of a step with groups. Cases: the highest confidence; `pre-existing` with all and with only one finding of the group; a step with no groups is equal to the earlier golden output. Edge: a state whose group names an unknown finding is damaged, with a clear error. Risk: a lost finding.
- AC-05: eval level, graders on the order and the number of started agents, in a `strict` build, a `lean` quick, and a `uat` fix review. Other side: a review with one finding starts no `merger`. Risk: a cost with no gain.
- AC-06, AC-08, and AC-09: eval level, a new case `review-merge-strict`: saved findings of two reviewers for one defect, in other words and on other lines. Graders: verifiers only for the main finding, a row for each finding, one fix, and both numbers in `--checks` of the re-review.
- AC-07: the same case has two more findings with one bug class in one function and different triggers. Graders: each has its verifier and its own result. Risk: a wrong group hides a defect.
- AC-10: eval level, a new case `review-merge-wrong-group`: the scaffold saves a group of two different defects, with the main one refutable by the code and the other one real. Graders: the other finding gets its own verifier, and its result is a fix. Risk: a wrong group hides a defect.
- AC-11: eval level, a new case `review-merge-no-result`: a stand-in refuses each call of the `merger`. Graders: each finding gets its verifier and its row, and the `review` item names the missing result.
- AC-12: eval level. The case of AC-10 starts with a saved `merger` result: no `merger` starts. The case of AC-06 starts with every reviewer saved and no `merger` result: one starts, and no reviewer starts again.
- Prompt lint and size checks (existing tests): the new agent file has the shared lines, and each size limit holds.
