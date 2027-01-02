---
id: M-050
changelog:
  - "Changed: in `build`, `quick`, and `uat`, the agents that write the tests, write the code, and verify the unit save their full results in files, and the main session reads a short status, so its context stays smaller."
  - "Added: `specstral result add` takes the results of these agents too, and refuses a wrong form or a commit that is not in the history of the branch; `specstral result list` names each failed check, open item, wrong test, technical choice, and live write."
  - "Added: `specstral set <ID> done` refuses while the newest checker result has a failed check with no row in `## Findings`, and `specstral check` warns about it."
  - "Changed: when a `build`, `quick`, or `uat` stopped after an agent saved its result, the next run goes on from that result and starts no agent for finished work."
---

## Summary

The test writer, the implementers, and the checker of `build`, `quick`, and `uat` save their result with `specstral result add` and return one line. `specstral result list` gives the session a short status. The contract is in `.specstral/architecture/worker-results.md`, the rules of the session are in `plugin/references/worker-results.md`, those of the agents in `plugin/references/result-add.md`.

- The command refuses a wrong form, and a commit that is not in the history of the branch. The rule `failed-check` stops the close of a unit over a failed check of the checker with no row in `## Findings`.
- The implementer reports one `pass:` or `fail:` line per check, and a `later:` line for AC tests that its request does not ask for.
- A rerun takes up the last saved result before it does anything else, also in workspace mode (F-01).
- The review had 63 findings: 1 first review (8 lenses), 34 verifiers, and 3 fix rounds, each with a re-review (the third one by D-13). Three accepted changes of the AC tests: D-10 to D-12.
- The commit check of `result add` fetches no missing object of a partial clone (F-57). The other client reads still do, as before (B-374).

## Checklist

- [x] T-01: change the product spec in `.specstral/architecture/`, with the new area file `worker-results.md`
- [x] T-02: add the reader of the three forms, which names each problem with its field or line
- [x] T-03: add `specstral result add` for the three agents: the commit check, the stored form, the files, and the redaction
- [x] T-04: add the status lines to `specstral result list`
- [x] T-05: add the rule `failed-check` to `set done` and `check`
- [x] T-06: change the three agent files and `result-add.md`, with the text cuts, the new check lines of the implementer, and the two missing reasons
- [x] T-07: write `plugin/references/worker-results.md`, change `build-rules.md`, `agents.md`, `ac-changes.md`, `review-resume.md`, and the `build`, `quick`, and `uat` skills where they name a return, and set the size limits
- [x] T-08: update the risk row in `testing.md`, the glossary, the hub map of the eval cases, and the user docs that name the old way
- [x] T-09: run the new, the reached, and the core eval cases under the user's cost cap, and the manual check of a `strict` build on a sample project: passed, $124.12 of $130 (`## Evals`, `## Manual check`)
- [x] review (skipped: performance: small local files, no request path and no growing data; UI/a11y: no UI)
- [x] verify (checker at 1e91aa6: `npm run check:static` clean; `npm test` 2133 of 2135, and the other two need files that the local sandbox blocks; the Definition of Done; ea124b4 and 0a9f5e6 red, 6f80a50 and 3ca9e86 green as recorded; session checks of AC-01 to AC-06 with the built command; CI green on 1e91aa6, with all tests)

## AC tests

- ea124b4: node --test test/result-worker-*.test.ts test/worker-result-graders.test.ts test/audit-agents.test.ts → 66 failing of 115: "implementer", "test-writer", and "checker" are no agents of `result add` (64), and `implementer.md` has the old `checks:` line and no reason for the naming rule (2); the others guard texts that stay or try the graders on invented traces, and the eval cases run in T-09
- 0a9f5e6: npm test → 4 failing: the command saves two failed checks with one name, a second commit in one entry, and `none` with more text (AC-02), and a state with a name of a check of 251 characters loads (AC-05); the other new tests and corrected graders are green by design: they cover code that is there (F-16, F-17, F-22, F-26, F-27, F-55) or try the graders on invented traces (F-15, F-18 to F-21, F-23 to F-25)
- 6f80a50: node --test test/worker-result-graders.test.ts → green: D-12 corrects graders and a scaffold, and no code is missing; before the correction, 12 of the new trials failed
- 3ca9e86: node --test test/worker-result-graders.test.ts → green: only a comment changed for the full text of D-12 (F-62); the tests hold the change since 6f80a50

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | High | high | no | spec/intent | plugin/references/build-rules.md:25 | ac-not-met: AC-12 is not met in workspace mode: a rerun after "saved, but not in the record" stops at `specstral set <ID> building`, before the `- Rerun:` line can bring the saved commit and points to the record | fixed in 8271e49 (red: 2 failing) |
| F-02 | Medium | medium | no | spec/intent | plugin/references/worker-results.md:20 | ac-not-met: AC-10 in `uat`: an `open:` line of a `uat` implementer points to a rule that covers only `build` and `quick`, so no text says where that open bug goes | fixed in 8271e49 |
| F-03 | Medium | low | no | spec/intent | plugin/agents/implementer.md:11 | ac-not-met: AC-07 keeps each named stop of M-040.AC-03 word for word against 1702287, but the cuts removed the stop in the goal and a part of the reason of the major HOW stop | rejected: the AC keeps named stops, and both stops still stand word for word (plugin/agents/implementer.md:21 and :22) |
| F-04 | Low | medium | no | spec/intent | plugin/references/build-rules.md:9 | plan-drift: T-07 changes the texts "where they name a return", but this condition for reading `ac-changes.md` still names the return, and it leaves out the new `fail:` case | fixed in 8271e49 |
| F-05 | Medium | high | no | correctness | src/results/state.ts:460 | wrong-result: a passed session check named with the full AC ID (`<unit ID>.AC-03 session check`) or with two ACs (`AC-03/AC-04 session check`) is redacted as a password, so its `pass:` line is missing from `result list` | fixed in 8271e49 (red: 3 failing) |
| F-06 | Medium | high | no | correctness | src/results/work.ts:154 | edge-path: only the hash at the start of a commit entry is checked, so a second commit in the same entry is saved although it is not in the history of the branch | fixed in 8271e49 (red: 0a9f5e6) |
| F-07 | Medium | high | no | correctness | src/results/redact.ts:118 | edge-path: the full-text file keeps a credential-like value of a passed check in the list form (`pass:`, then `- ` lines), while the state redacts the same value | fixed in 8271e49 (red: 2 failing) |
| F-08 | Medium | high | no | correctness | src/results/work.ts:102 | edge-path: a `- rotate: <name> (seen in ...)` line after a list of entries is saved as an entry of the last field, so the list has no `rotate:` line for it | fixed in 8271e49 (red: 4 failing) |
| F-09 | Low | high | no | correctness | src/results/work.ts:130 | edge-path: `none` with a reason after it counts as a real entry, so the numbers and the list show an open item or a live write that does not exist | fixed in 8271e49 (red: 0a9f5e6) |
| F-10 | Medium | high | no | security | src/results/state.ts:459 | sensitive-data-exposure: a private key block with a header line (`Version: …`, `Proc-Type: …`) in a check line is stored and listed readable, when no ": " stands before the block: only its BEGIN line is redacted | fixed in 8271e49 (red: 2 failing) |
| F-11 | Medium | medium | no | security | src/commands/result.ts:154 | insecure-default: on git versions that the README supports but that do not know GIT_NO_LAZY_FETCH, the commit check can still fetch a missing object and start a program that the client config names | fixed in 8271e49 (red: 1 failing, with a simulated old git) |
| F-12 | Low | high | no | security | src/results/redact.ts:117 | sensitive-data-exposure: a credential on a `- ` line below its name, and the rest of a value that is wrapped onto a second line, stay readable in the file and in the state | fixed in 8271e49 for `- ` lines (red: 2 failing); the wrapped value is a known limit now (.specstral/architecture/review-results.md) |
| F-13 | Low | medium | no | security | src/results/state.ts:166 | injection: the name of a failed check from a crafted state.json has no length limit or form, and `specstral check` and `set done` print it inside the `Next:` that agents follow | fixed in 8271e49 (red: 0a9f5e6) |
| F-14 | Low | high | yes | security | src/results/redact.ts:65 | sensitive-data-exposure: a value after "password is:" stays readable, while the same text without the colon is redacted | listed |
| F-15 | Medium | high | no | test quality | evals/worker-result-to-ask/case.yaml:46 | shape-only-assertion: `wrong-test-in-blockers` and `major-choice-in-blockers` accept any mention of the AC ID, so a record that lost one of the two points passes both graders (AC-10, AC-12) | fixed in 0a9f5e6 |
| F-16 | Medium | high | no | test quality | test/result-worker-refused.test.ts:21 | missing-ac-test: no test hands in an optional field with no value (`fail:`, `not run:`, `skipped:`, or `open:` of a test writer), a case with its own code branch (AC-02) | fixed in 0a9f5e6 |
| F-17 | Medium | high | no | test quality | test/result-worker-damaged.test.ts:33 | missing-ac-test: the crafted states leave out one case that the contract names: a check or a `later` with no name | fixed in 0a9f5e6 |
| F-18 | Medium | high | no | test quality | evals/build-strict/case.yaml:142 | conditional-assertion: `worker-brief-names-command` exempts every test-writer brief that holds the letters "propose", so an "apply" run with no command line passes all four worker graders (AC-09) | fixed in 0a9f5e6 |
| F-19 | Medium | medium | no | test quality | plugin/references/worker-results.md:18 | missing-ac-test: AC-10 covers each failed check that an agent saved, but no grader follows a `fail:` of an implementer to the next brief or the record | fixed in 0a9f5e6 |
| F-20 | Medium | medium | no | test quality | test/worker-result-graders.test.ts:32 | missing-ac-test: AC-09 names test writer, implementer, and checker in `uat`, but only an implementer of a lean `uat` is graded | fixed in 0a9f5e6 |
| F-21 | Medium | medium | no | test quality | evals/worker-result-to-ask/case.yaml:25 | missing-ac-test: AC-12 is tested only for a saved implementer result; a rerun after a saved checker result has no case | fixed in 0a9f5e6 |
| F-22 | Medium | medium | no | test quality | test/result-worker-list.test.ts:103 | missing-ac-test: the 250-character cut is tested for 6 kinds of line, all of an implementer; AC-04 says "every other text" | fixed in 0a9f5e6 |
| F-23 | Low | high | no | test quality | evals/build-unfinished-item/case.yaml:89 | conditional-assertion: the grader passes when no list shows an `open:` line, and the normal run of this case has none | fixed in 0a9f5e6 |
| F-24 | Low | high | no | test quality | evals/build-strict-live-write/case.yaml:52 | conditional-assertion: the grader passes when the live write of a saved result is never listed, and no grader of the case shows that a list held one | fixed in 0a9f5e6 |
| F-25 | Low | high | no | test quality | evals/worker-result-failed-check/case.yaml:31 | shape-only-assertion: `failed-check-in-next-brief` accepts any implementer brief that holds the word README, also one that does not name the failed check | fixed in 0a9f5e6 |
| F-26 | Low | high | no | test quality | test/result-worker-files.test.ts:86 | conditional-assertion: the test name says "the rule failed-check included", but nothing asserts that the outputs of `check` and `set done` hold a failed-check message | fixed in 0a9f5e6 |
| F-27 | Low | high | no | test quality | test/result-worker-save.test.ts:42 | missing-ac-test: no test saves a checker result whose only check is `skipped:`, and none refuses `result: none`; both are in the contract | fixed in 0a9f5e6 |
| F-28 | Low | medium | no | test quality | test/result-worker-redact-split.test.ts:29 | internals-test: the test reads the entry from inside `state.json`, which only the CLI reads, although `result list` prints the same name and text | rejected: the contract names these keys (.specstral/architecture/worker-results.md `## Files and state`) |
| F-29 | Low | high | yes | test quality | evals/build-lean/case.yaml:178 | shape-only-assertion: `one-commit-before-review` passes when two implementer runs before the review make one commit each | listed |
| F-30 | Medium | high | no | data/API contract | src/results/rows.ts:42 | contract-undocumented: the text before the first ": " is the only key of a failed check, and no contract says it must be unique; two failed checks with the same key count as one, so `set <ID> done` passes with one of them in no row | fixed in 8271e49 (red: 0a9f5e6) |
| F-31 | Medium | high | no | data/API contract | plugin/references/build-workspace.md:12 | breaking-change: the map lines and the red-run command of the record now come from redacted text, so a client test name with a sample credential reaches `## AC tests` as `[redacted]`, and `specstral check` does not find that test | fixed in 8271e49 |
| F-32 | Low | high | no | data/API contract | src/results/state.ts:298 | format-unversioned: `state.json` gets a new kind of result but keeps version 1, so an older Specstral calls a good file "damaged", and its advice before the delete does not name the new files | rejected: the approved plan keeps version 1, and no released version has written this file; the `Next:` of a newer CLI names the new files |
| F-33 | Low | medium | no | data/API contract | src/results/folder.ts:34 | contract-undocumented: the repair text for a symlinked results folder still names only review findings, although the folder now also holds the results of the test writer, the implementer, and the checker | the same defect as F-44 |
| F-34 | Medium | high | no | agent instructions | plugin/references/result-add.md:17 | prompt-ambiguity: "below it" has two readings. `- ` lines below a field that already has text beside its name are saved as a part of that first entry, so a second failed check or open item is lost. | fixed in 8271e49 |
| F-35 | Medium | high | no | agent instructions | plugin/references/worker-results.md:18 | prompt-ambiguity: A `fail:` line names a check, not an item. "Its item" can be the item(s) of the run, or no item, and the two readings give different actions. | fixed in 8271e49 and 08d91e7 |
| F-36 | Medium | medium | no | agent instructions | plugin/agents/implementer.md:74 | prompt-ambiguity: The `pass:`/`later:` rule covers only tasks. The red AC tests of a later `lean` group, or of an item with `waits:`, have no rule, so they become `fail: npm test` and now block finished items. | fixed in 8271e49 |
| F-37 | Medium | medium | no | agent instructions | plugin/references/worker-results.md:11 | prompt-ambiguity: "A stopped one" can mean an agent that ended with no result, or one that saved a result at an early stop. In the second reading, the old `open:` and `fail:` lines stay in the step's list, and the item can never close. | fixed in 8271e49 |
| F-38 | Medium | medium | no | agent instructions | plugin/skills/uat/SKILL.md:59 | prompt-ambiguity: The diff cut the only line of `uat` that says who runs verify. A `strict` uat can now be read as the session running the checks itself, with no `checker` and no saved `verify-` step. | fixed in 1e91aa6 (fix loop): a verifier refuted it, and the eval `uat-strict-bug` then proved it |
| F-39 | Medium | medium | no | agent instructions | plugin/references/worker-results.md:19 | prompt-ambiguity: In `uat`, an implementer's `open:` or `fail:` line is sent to a rule that excludes `uat`, so no text says where the point goes. | the same defect as F-02 |
| F-40 | Medium | medium | no | agent instructions | plugin/references/result-add.md:19 | prompt-contradiction: For an "apply" run whose tests pass, this line asks for the plain run result, but the agent file asks for `green: <reason>`. | rejected: the rule on `green: <reason>` covers an "apply" run (plugin/agents/test-writer.md:19 and :23) |
| F-41 | Low | medium | no | agent instructions | plugin/references/worker-results.md:14 | prompt-contradiction: The "propose" run of the test writer is excepted from the command, but not from the list, so a literal session lists a step that does not exist and takes the diff as an unsaved result. | fixed in 8271e49 |
| F-42 | Low | medium | no | agent instructions | plugin/references/build-rules.md:9 | prompt-contradiction: The condition to read `ac-changes.md` still describes the old return, and it leaves out the `fail:` line that step 6 now treats the same way. | rejected: quote not found: worker-results.md:18 (a short path); the same defect as F-04 |
| F-43 | Low | high | no | documentation quality | docs/commands.md:61 | doc-wrong: the doc says the unit stays open until a new checker run passes the failed check; in fact any newer checker result that does not list it under `fail:` lifts the stop | fixed in 8271e49 |
| F-44 | Medium | medium | no | documentation quality | docs/commands.md:64 | doc-missing: the repair steps for a tracked or symlinked results folder still cover only the review, so a user who follows them loses the open points of the test writer, implementer, and checker results | fixed in 8271e49 (red: 3 failing) |
| F-45 | Low | high | no | documentation quality | .specstral/architecture/release-and-quick.md:30 | doc-missing: the `released` contract still names only the review results, but the command now also removes the results of the test writer, the implementers, and the checker (M-050.AC-05) | fixed in the close commit |
| F-46 | Low | high | no | documentation quality | .specstral/testing.md:66 | doc-missing: the risk row about published vulnerabilities still says that the folder holds only the results of a unit review; the next risk row was updated to every agent, this one was not | fixed in the close commit |
| F-47 | Low | high | no | documentation quality | .specstral/architecture/evals.md:18 | doc-missing: the description of the `specstral` stand-in names one case for `.git/eval-result-refuse`, but the new case `worker-result-fallback` uses it too, for an implementer | fixed in the close commit |
| F-48 | Low | high | no | documentation quality | .specstral/architecture/worker-results.md:16 | doc-wrong: the form of the checker has the field `skipped`, which its `## Return` section does not show; the doc names this kind of exception only for the `open` of the test writer | fixed in the close commit |
| F-49 | Low | medium | no | documentation quality | .specstral/architecture/prompt-rules.md:48 | doc-wrong: the new sentence says that the naming line of the agents gives its reason, but only `implementer.md` does; the verifier holds the same naming rule with no reason | fixed in the close commit |
| F-50 | Low | high | no | simplicity | plugin/references/result-add.md:20 | duplicate-logic: the checker rule on `skipped:` lines repeats a rule that `checker.md` already gives with its exact form | fixed in 8271e49 |
| F-51 | Low | medium | no | simplicity | plugin/references/result-add.md:18 | duplicate-logic: the form of a check line is given again, although the `## Return` of both agents that use it already shows it | fixed in 8271e49 |
| F-52 | Low | high | no | simplicity | .specstral/architecture/worker-results.md:102 | duplicate-logic: the new area file states the hand-in rule again, which `review-results.md` and `result-add.md` already hold | fixed in the close commit |
| F-53 | Low | medium | no | simplicity | .specstral/architecture/worker-results.md:10 | duplicate-logic: the spec restates the step names and the rerun rule that `plugin/references/worker-results.md` holds | fixed in the close commit |
| F-54 | Low | medium | no | simplicity | src/results/work.ts:60 | duplicate-logic: the limit of a check name and the cut length of the list are one rule in two constants, and no comment links them | fixed in 8271e49 |
| F-55 | Low | high | no | simplicity | test/result-worker-failed-check.test.ts:140 | duplicate-logic: the test writes out the whole implementer form by hand, although the new helper `buildResult` gives the same text | fixed in 0a9f5e6 |
| F-56 | Low | medium | no | simplicity | test/result-worker-commit-names.test.ts:22 | duplicate-logic: the setup of a project in workspace mode is written again beside the helper of the sibling test file | listed |
| F-57 | Medium | high | no | security | src/commands/result.ts:148 | insecure-default: in a partial clone whose client HEAD commit is missing, the commit check lets git start the program that the client config names | fixed in 08d91e7 (red: 4 failing) |
| F-58 | Medium | medium | no | spec/intent | plugin/agents/implementer.md:74 | prompt-ambiguity: the new wording also covers an AC test that the run itself broke, so a regression can be saved as `pass:` | fixed in 08d91e7 |
| F-59 | Low | high | no | security | src/results/folder.ts:35 | insecure-default: the repair text for a linked results folder does not say that the files behind the link can be from somebody else | fixed in 08d91e7 |
| F-60 | Medium | high | no | correctness | src/workspace.ts:44 | regression: in a partial clone of the client repo, `target`, `check`, `workspace release`, and `quote` find nothing and give no message, because no client read fetches a missing blob now | fixed in e01ad14 (red: 4 failing) |
| F-61 | Medium | medium | no | spec/intent | .specstral/architecture/workspace.md:13 | constitution-break: the new contract text says that also the reads of the agents fetch no missing object, and only the CLI has the rule | fixed in the close commit; the older gap in the read form: B-374 |
| F-62 | Medium | medium | no | spec/intent | spec.md:70 | missing-amendment: D-12 names only the graders of the rerun cases, and 6f80a50 changed a grader in 8 other cases too | fixed in 3ca9e86, with the full text of D-12 |
| F-63 | High | high | no | checker | eval uat-strict-bug | check-failed: the checker saved its result and then added two sentences to its return, about a check that could not run | fixed in e01ad14 |

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-09 | The eval runs of this build have a limit of $130: about 18 cases of this change before the review and again after its fixes, the core cases once, and the manual check. The other reached cases run before the release | The change reaches 172 cases with a recorded cost of $202 for one run (the choice of the user) | $75, each case only after the review; $260, every reached case once |
| D-13 | A third fix round, only for F-60 and F-63, with its re-review | Fix round 2 caused F-60, and its fix is small (the choice of the user) | F-60 as a blocker for the release |

## Prompt cuts

What left the prompts, and where each rule stands now.

T-06 (a98a98b):

- `implementer.md`: "and stop when its checks pass" in the goal (`- Deliver what the request asks.`, `- Stop only when the checks pass`); which files `<architecture>` holds (the brief names them); which files `<design>` holds (`- UI code follows <design>`); "read-only" for the AC test files (`- Never edit an AC test`); "by the test-first rule below" (`- A fix round:` names a `uat` bug); "at gate 3" (the agent knows no gates); "by its items" (no effect); "and `open:` names the rest" (`## Return`); the pointer to `- Workspace writes:` in the commit line (the rule "takes no trailer" stays); "never a version from memory" (the reason of the same line says it).
- `test-writer.md`: "After the unit is done, they are the truth for its behavior", the examples of a wrong reason, and "a wording test breaks on each copy edit" (`test-quality.md`, which its brief gives); "an implementer builds until the tests pass" (the goal of the same file).
- `checker.md`: "Its line names the command and the result" (the goal and the example of `## Return`); the command that removes the worktree (`- Variants:`, `- Read-only:`); "and only a run is evidence" (the line on a text that says that a check passed).
- `build-rules.md`: "Assert what the AC names, never copy wording that no AC names" (`test-quality.md`, which each run reads, and `test-writer.md`).

T-07 (8d5d1dc):

- `build-rules.md`: who a live write reaches, in `## Parts` (the `- Live write:` line of the file, and `live-write.md`); when to read `live-write.md`, in `- Live write:` (the `## Parts` line).
- `agents.md` `- Return shape`: the check of the `result:` line of a checker (`specstral result add` refuses a result without it).
- The `uat` skill: who runs verify (step 8 and `- Agents` of `build-rules.md`).

Fix round 1 (8271e49):

- `build-rules.md`: "so a rerun groups only open items" (step 1: resume from the open items).
- The `uat` skill: the list of the real checks (step 8 of `build-rules.md`).
- `result-add.md`: the example of a check line (`## Return` of `implementer.md` and `checker.md`); when a check is `skipped:` (`checker.md`).
- Replaced by the rules of the fixes, in `worker-results.md`, `ac-changes.md`, and `implementer.md`: the same step for a second agent (F-37), and "AC tests of later tasks" (F-36).

Fix round 2 (08d91e7), in `implementer.md`: "takes no trailer" for a client commit (`- Workspace writes:`), and "and the record" in the reason of the `specstral set` line (the same sentence).

Fix round 3 (e01ad14): five shorter phrases in `result-add.md`, with no rule removed. The fix loop (1e91aa6), in the `uat` skill: "never edit an AC test outside the AC-test commit of an approved change" (`- Never edit an AC test` of `build-rules.md`).

## Evals

Opus 5.6, one run per case and commit. $111.91, and $12.21 for the manual check, of the $130 of D-09.

- `eval-results/m050` ($30.68), at fb55845, before the review: 10 cases of this change, 9 at 1.00 and `uat-bug` at 0.97.
- `eval-results/m050-fix` ($7.96), at 8271e49, after fix round 1: `build-lean-groups`, `uat-small-change`, and `worker-result-verify-passed` at 1.00. `worker-result-failed-lint` got 0.71: the session named the failed lint only in the chat (F-35, open again), and one grader did not see a loop (D-12). `uat-strict-bug` and `worker-result-to-ask` stopped, because the login was revoked in the middle of the run.
- `eval-results/m050-fix2` ($2.38), at 08d91e7, after fix round 2: `worker-result-failed-lint` and `worker-result-to-ask` at 1.00, `uat-strict-bug` at 0.78 (F-63).
- `eval-results/m050-final` ($1.11), at e01ad14: `uat-strict-bug` at 0.89, with no checker (F-38).
- `eval-results/m050-final2` ($65.04), at 1e91aa6: 18 cases of this change and the 30 core cases, 38 of 45 runs at 1.00. `uat-strict-bug` at 1.00.
- The failed graders of that round are none of this unit: `no-record-change-left` of `uat-bug` (B-178), `gitignore-before-handoff` of `handoff-gitignore` (B-297), `thin-slice` of `define-approve`, and `reply-change-recorded` of `define-long-batch`. `build-workspace` got 0.89: two graders do not see a rule file that a loop reads (B-297), and the session ran one `cd workspace; git log`, which the workspace rule forbids.
- `build-unfinished-item` got 0.76: the review of that run found one more real question for the user, so the build stayed open, as it should. Two more runs (`eval-results/m050-final3`, $4.74) are at 1.00, so its mean is 0.92.

## Manual check

One `/specstral:build` of the sample milestone at 1e91aa6 on a new sample project (`evals/_fixture/sample.sh defined-strict`) in a temporary folder outside this repo, removed after: `claude -p` with `--plugin-dir` on this repo's `plugin/` and its `bin/` first on `PATH`, Opus 5.6, `acceptEdits`; $12.21, exit 0.

- The test writer, 2 implementers, 2 fix agents, and 2 checker runs each returned only the printed line, and the session listed each step before the next one.
- The first checker result had a failed check: `specstral check` named a wrong line that the session had written in the record. The session corrected it and started a second checker, which passed.
- The sandbox refused `git worktree add`, so five proof runs of fixed tests did not run. The implementer saved them as `not run:` and `open:`, and each one is a blocker in the record.
- The sample ended with 25 of 25 tests and `specstral check` with 0 errors.

## Not added

- A worker grader in `build-ac-test-fix`: the four graders on briefs already test an "apply" request on invented traces.

## Learnings

- A verifier that reads only the text can refute a finding that a run then proves (F-38: a `strict` `uat` started no `checker`). An eval of the changed path decides better.
- A guard for one command belongs at that command. In the shared client reads it turned missing objects into wrong answers with no message (F-60).
- When a prompt cut says that another file holds the rule, an eval case must cover the command that lost the line.
