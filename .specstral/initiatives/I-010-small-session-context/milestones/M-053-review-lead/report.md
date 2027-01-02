---
id: M-053
changelog:
  - "Added: one agent, the review lead, runs the review of a `build`, a `quick`, and a `uat` fix with all its fix rounds, so the main session stays smaller. A quick that the session makes itself and a `design` milestone have none."
  - "Added: `specstral result progress <ID>` shows in one line how far a review is. In an interactive session, you see this line every 30 minutes while a review runs."
  - "Added: the setting `review_lead` in `config.yaml` sets the model and effort of the review lead, `opus high` without it. `/specstral:setup` offers it in an old project. An older Specstral version refuses this line, so update Specstral for the whole team first."
  - "Added: `specstral result add <ID> <step> review-lead` refuses a complete review while a reviewer, a verifier, a re-review, or the result of a finding is missing."
  - "Changed: a review finishes all work that needs no answer before it asks, and then asks all its open questions together."
---

## Summary

One agent, `review-lead`, runs the whole review of a unit: it starts the reviewers, the `merger`, the verifiers, and the fix agents, decides about each finding, and writes the findings in the record. The session starts it, reads its result with `specstral result list`, and asks the user what only the user can decide. The contract is in `.specstral/architecture/review-lead.md`, the rules of the session are in `plugin/references/review-lead.md`, and those of the lead in `plugin/agents/review-lead.md`.

- `specstral result add <ID> <step> review-lead` compares a `complete` result with the saved results and the record, and refuses it while a step is missing (`src/results/lead-review.ts`).
- The review had 65 findings ([full texts and red runs](report-findings.md)): 8 lenses, 51 votes, 2 fix rounds. 57 are fixed (F-65 in `uat`), 3 rejected, and 5 listed. The review found that a decision of this build (D-15) made AC-03 weaker with no yes of the user: it is taken back (D-19, D-22).
- Accepted changes of ACs and their tests: D-17 to D-21, and D-23.
- In a headless `strict` build of the sample project, the main session stayed under 96k tokens, and the lead under 123k.
- In `uat`, 2 interactive reviews ran (`report-evals.md` `## Manual checks`). In the first one, the lead ended too early, because its fix agent had ended its turn during a long test run. That is fixed, and the second run proves it: one lead, 43 minutes. The review of these fixes and F-65 gave F-66 to F-71: 5 are fixed, and F-70 is rejected.
- Not seen in a live session: the update line in its exact words. The second run described it in other words, and the rule now asks for the line unchanged (bd2e853).
- Before the release: the reached eval cases that did not run after the fixes (`report-evals.md` `## Runs`), and `/specstral:setup` in this repo for the `review_lead` line (D-16).

## Checklist

- [x] T-01: check with a small plugin, headless and interactive, that a lead can start 3 agents at the same time in the foreground, what it sees at the depth limit, and whether the eval graders see the calls of the lead
- [x] T-02: change the product spec in `.specstral/architecture/`, with the new area file `review-lead.md`
- [x] T-03: add the reader of the lead's form and `specstral result add <ID> <step> review-lead`, with the stored form, the file, and the redaction
- [x] T-04: add the checks of a `complete` and a `stopped` result against the state and the record
- [x] T-05: add the lines of the lead to `specstral result list`, and the command `specstral result progress`
- [x] T-06: add the role `review_lead` to the config check, the template, `/specstral:setup` (not to the config of this repo: D-16)
- [x] T-07: write `plugin/agents/review-lead.md`, and change `result-add.md` and the lines about who starts agents in `agents.md`
- [x] T-08: make `review.md` and its parts independent of who runs them, with the hand-in and the rerun for the lead
- [x] T-09: write `plugin/references/review-lead.md`, change `build-rules.md`, `ac-changes.md`, `review-uat.md`, and the `build`, `quick`, and `uat` skills, and set the size limits
- [x] T-10: update the risk row in `testing.md`, the glossary, the hub map of the eval cases, and the user docs that name the config roles or the review
- [x] T-11: change the graders of the review cases that look at the agents of the main session, and add the new cases
- [x] T-12: run the new, the reached, and the core eval cases under the user's cost cap, and prepare the sample project for the interactive check in `uat`: done, $150.33 of $150 ([runs, manual check, spend](report-evals.md))
- [x] review (skipped: performance: small local files, no code that runs per request or on growing data; UI/a11y: no UI)
- [x] verify (checker at d61aaac with the waiting docs: `npm run check:static` clean; `npm test` 2286 of 2287, and the other one needs a signing key that its sandbox hides (B-379); `specstral check` with no errors; ebe3272 and 9d94b97 red, 57c420a and 296bc24 green as recorded; the bundle in each commit of `src/`. CI green on d61aaac, with all tests. Session checks: AC-12 in the saved session of the manual check. Skipped: the live part of AC-06: it needs an interactive session, so `uat` has it; 6 review cases after the fixes, and the other reached cases: the cost limit, so they run before the release)

## AC tests

- ebe3272: node --test test/result-lead-*.test.ts test/result-progress.test.ts test/review-lead-*.test.ts test/parse.test.ts → 77 failing: "review-lead" is no agent of `result add`, `progress` is no action of `result`, no agent file and no session rules of the lead, and `review_lead` is no known role; the tests of the graders (AC-01, AC-07 to AC-10) try them on invented traces and are green, and the eval cases run in T-12
- 57c420a: node --test test/review-lead-graders.test.ts test/workspace-line.test.ts test/workspace-line-safe.test.ts → green: D-17 and D-18 correct tests and graders whose code already meets the rule; the new trial of the two trailer graders failed on their old patterns
- 9d94b97: node --test test/result-lead-*.test.ts test/review-lead-*.test.ts → 11 failing: an `Agent:` blocker still takes the place of a reviewer or a vote, an open finding with no blocker and a new AC test with no later review are saved, a second result in one step gets no refusal of its own, and the rule for a new lead does not leave out the minutes (D-19, D-21); the corrected graders and the tests of F-32 to F-35, F-53, and F-54 are green, because only the test was missing
- 296bc24: node --test test/result-progress.test.ts test/review-lead-rules.test.ts → green: D-23 gives a test more room in time, and the rule text of the new case of AC-10 is there already

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | High | high | no | spec/intent | src/results/lead-review.ts:128 | weakened-ac: AC-03 refuses a `complete` result with a missing reviewer, vote, or re-review; an `Agent:` blocker line … | fixed in 628b413 |
| F-02 | Medium | medium | no | agent instructions | plugin/references/review-lead.md:37 | prompt-contradiction: after a yes on a waiting AC change, the rules make the new lead run the whole review again, not … | fixed in 628b413 |
| F-03 | Medium | high | no | data/API contract, spec/intent | src/results/lead-review.ts:59 | breaking-change: `result add … review-lead` refuses a correct `complete` result of the `uat` fix review of a `docs` or … | fixed in 628b413 |
| F-04 | Medium | high | no | data/API contract, spec/intent, correctness | src/results/lead-review.ts:51 | breaking-change: after a build review that ended with no `complete` lead result, a later `uat` or late-code lead is … | fixed in 628b413 |
| F-05 | Medium | high | no | spec/intent | src/results/lead-review.ts:61 | ac-not-met: after a stop in the middle of `review-1` and a later commit, the whole review runs again as `review-2` … | fixed in 628b413 |
| F-06 | Medium | high | no | correctness, data/API contract | src/results/lead-review.ts:87 | wrong-result: a finding of an earlier, completed review whose missing verifier the user already decided on is checked … | fixed in 628b413 |
| F-07 | Medium | high | no | correctness, data/API contract, spec/intent | src/results/lead-review.ts:95 | edge-path: when an `again:` line in the last re-review is another defect that is then rejected, the review cannot end … | fixed in 628b413, and the rest in d61aaac |
| F-08 | Medium | high | no | correctness | src/results/lead-review.ts:128 | wrong-result: one old `Agent: reviewer (<step>)` blocker turns off every later-review check and the "no saved … | fixed in 628b413 |
| F-09 | Medium | high | no | correctness, simplicity | src/results/lead-review.ts:60 | wrong-result: a reviewer blocker of a re-review step also excuses the same lens in the first review step, so a strict … | fixed in 628b413 |
| F-10 | Medium | high | no | correctness | src/results/lead-review.ts:79 | wrong-result: a finding rejected with enough votes that comes back with a higher severity makes the result refused … | fixed in 628b413 |
| F-11 | Medium | high | no | correctness | src/results/lead-review.ts:28 | edge-path: an unescaped `\|` in the result cell makes the command read only the end of that cell, so a High finding … | fixed in 628b413 |
| F-12 | Medium | high | no | correctness, data/API contract | src/commands/result.ts:194 | edge-path: saving the same `complete` result again in the same step is refused with `review: no saved reviewer` and an … | fixed in 628b413 |
| F-13 | Medium | high | no | security | src/results/lead-review.ts:84 | insecure-default: a `complete` result passes with an unverified Critical finding when its row says anything but `fixed` … | fixed in 628b413 |
| F-14 | Medium | high | no | security | src/results/lead-review.ts:87 | insecure-default: votes are only counted and re-review answers are never read, so a Critical finding with 3 … | rejected: .specstral/architecture/review-lead.md `- Votes:` asks for a count, and … |
| F-15 | Medium | high | no | security | src/results/lead-review.ts:102 | insecure-default: an AC-test commit that the lead got made after the last review is accepted in a `complete` result … | fixed in 628b413 |
| F-16 | Medium | medium | no | security | plugin/references/review-lead.md:29 | broken-access: the lead approves AC changes itself, and nothing compares the spec with its `AC changes` or checks the … | fixed in 628b413 |
| F-17 | Medium | high | no | security, agent instructions | plugin/references/review-results.md:22 | sensitive-data-exposure: a leaked credential that a reviewer or fix agent reports is lost when the lead ends without a … | fixed in 628b413, and the rest in d61aaac |
| F-18 | Medium | high | no | security | src/results/lead-review.ts:59 | insecure-default: after one `complete` lead, a later lead passes with no security lens on the new code: `complete` … | rejected: .specstral/architecture/review-lead.md `- The lens sets that always run` asks for none on late … |
| F-19 | Medium | high | no | agent instructions | plugin/references/review-lead.md:42 | missing-stop: "a higher number" also fits the minutes in the progress line, so a lead that saved nothing new is … | fixed in 628b413 |
| F-20 | Medium | high | no | agent instructions, spec/intent | plugin/skills/uat/SKILL.md:43 | prompt-contradiction: in `uat`, "run that step again" for an `- Agent: reviewer` or `- Agent: verifier` blocker has no … | fixed in 628b413 |
| F-21 | Medium | high | no | agent instructions | plugin/references/worker-results.md:19 | prompt-contradiction: a `uat` issue that is still open after the last fix round must be a `- Gate 3:` blocker, and the … | fixed in 628b413 |
| F-22 | Medium | high | no | agent instructions | plugin/references/review-lead.md:30 | prompt-ambiguity: the session must set the row of the finding that a check proves, but the `not run:` line does not … | fixed in 628b413 |
| F-23 | Low | high | no | agent instructions | plugin/agents/review-lead.md:30 | prompt-contradiction: the lead must add or change checklist items by the rules that it follows, but its `Edit` list … | fixed in 628b413 |
| F-24 | Medium | medium | no | agent instructions | plugin/agents/review-lead.md:17 | prompt-ambiguity: the lead's file does not know two items that the session puts in `<context>`: the open items with … | fixed in 628b413 |
| F-25 | Medium | medium | no | agent instructions | plugin/agents/review-lead.md:38 | prompt-ambiguity: after a compaction, the lead reads the record again but not the review rules, which are then gone … | fixed in 628b413 |
| F-26 | Medium | medium | no | agent instructions | plugin/agents/review-lead.md:28 | prompt-ambiguity: the headless wait looks only at the list, so it misses agents that are never in it, and it starts a … | fixed in 628b413 |
| F-27 | Medium | medium | no | agent instructions | plugin/agents/review-lead.md:26 | prompt-ambiguity: in workspace mode, the lead is never told to read `workspace.md` or `build-workspace.md`, which hold … | rejected: plugin/references/ac-changes.md:36 leads to plugin/references/build-rules.md:12, which names … |
| F-28 | Medium | high | no | documentation quality | .specstral/architecture/define-build-uat.md:45 | doc-wrong: the spec still says a waiting AC change is asked alone, but a stopped review now asks it together with all … | fixed in the close commit |
| F-29 | Medium | high | no | documentation quality | .specstral/architecture/evals.md:12 | doc-wrong: the smoke run command lacks CLAUDE_CODE_FORWARD_SUBAGENT_TEXT=1, so a run by it passes the canary graders … | fixed in the close commit |
| F-30 | Medium | medium | no | spec/intent | evals/build-strict/case.yaml:215 | missing-amendment: the graders of the done AC M-037.AC-05 now ask that the lead, not the session, reads the parts, but … | fixed in the close commit |
| F-31 | Medium | high | no | test quality | evals/build-lean/case.yaml:149 | tautological-assertion: `no-session-code-edit` (build-lean, and the same pattern at evals/uat-bug/case.yaml:115) was … | fixed in 9d94b97 |
| F-32 | Medium | high | no | test quality | test/review-lead-rules.test.ts:19 | tautological-assertion: The only free check of AC-06 "no such line after the lead has ended" passes when the stop rule … | fixed in 9d94b97 |
| F-33 | Medium | high | no | test quality | test/result-lead-review.test.ts:56 | missing-ac-test: No test saves a uat fix review after a `complete` lead of the build, which is the normal order of … | fixed in 9d94b97 |
| F-34 | Medium | high | no | test quality | test/result-lead-votes.test.ts:85 | missing-ac-test: No test checks the votes of a main finding whose group has mixed marks or confidences. A main finding … | fixed in 9d94b97 |
| F-35 | Medium | high | no | test quality | src/commands/result.ts:191 | missing-ac-test: No CLI test saves or lists the result of a lead in workspace mode, so the client commit of a lead … | fixed in 9d94b97 |
| F-36 | Medium | high | no | test quality | evals/review-lead-ask/case.yaml:33 | missing-ac-test: AC-09 says that "the session then asks all open points together", but no case has more than one open … | fixed in 9d94b97 |
| F-37 | Medium | high | no | test quality | evals/review-lead-ask/case.yaml:20 | missing-ac-test: No grader checks that the lead re-reviews its fixes before it stops. AC-09 "The lead finishes each … | fixed in 9d94b97 |
| F-38 | Medium | high | no | test quality | evals/review-lead-stopped/case.yaml:3 | missing-ac-test: Two conditions of AC-10 have no test at any level: a lead that ended with no saved result but saved … | fixed in 9d94b97 |
| F-39 | Medium | high | no | test quality | evals/review-lead-ac-change/case.yaml:98 | tautological-assertion: `summary-names-change` passes on a normal build summary that does not name the safe change, so … | fixed in 9d94b97 |
| F-40 | Medium | medium | no | test quality | evals/setup-missing-values/case.yaml:29 | missing-ac-test: No case covers the old project of AC-11 ("offers it in an old one"): a config.yaml that has the … | fixed in 9d94b97 |
| F-41 | Medium | medium | no | test quality | evals/build-workspace/case.yaml:146 | missing-ac-test: AC-01 holds for `build`, `quick`, and a `uat` fix "also in workspace mode", but only build-workspace … | fixed in 9d94b97 |
| F-42 | Low | high | no | spec/intent | src/results/state.ts:302 | ac-not-met: `result progress` prints the time of the last change of `state.json`, and a refused quote changes it too … | listed |
| F-43 | Low | medium | no | correctness | src/results/lead-review.ts:113 | edge-path: `fixed:` is checked in one direction only, so a result with `fixed: none` beside a row `fixed in …` is … | listed |
| F-44 | Low | high | no | data/API contract | src/schema.ts:19 | contract-undocumented: a config with the new `review_lead` line is an error for each older Specstral version, and no … | fixed in 628b413 |
| F-45 | Low | medium | no | agent instructions | plugin/references/review-lead.md:40 | prompt-ambiguity: when the hand-in of the lead's text is refused too, the rules point in a circle | fixed in 628b413 |
| F-46 | Low | medium | no | agent instructions | plugin/agents/review-lead.md:33 | prompt-contradiction: the lead must write a "known limit" sentence in `architecture.md` for some pre-existing … | fixed in 628b413 |
| F-47 | Low | high | no | agent instructions | plugin/skills/review/SKILL.md:37 | prompt-contradiction: `/specstral:review` points to 10 lens names in `review.md`, which now names only 5 | fixed in 628b413 |
| F-48 | Low | medium | no | agent instructions, simplicity | plugin/references/build-rules.md:41 | prompt-contradiction: this "contract" line names no exception, but in a `design` unit, in a quick that the session … | fixed in 628b413 |
| F-49 | Low | medium | no | agent instructions | plugin/references/routing.md:69 | prompt-contradiction: the quick rules still list one `implementer` per fix round as an agent of the session's `lean` … | fixed in 628b413 |
| F-50 | Low | high | no | documentation quality, simplicity | .specstral/architecture/define-build-uat.md:74 | doc-wrong: the `## uat` section names a quick as an exception for who fixes a bug, but `uat` takes only a milestone | fixed in the close commit |
| F-51 | Low | high | no | documentation quality | README.md:19 | doc-wrong: the README says that a review lead runs the review in every build, quick, and uat; a small quick and a … | fixed in 628b413 |
| F-52 | Low | medium | no | documentation quality | README.md:115 | doc-missing: the README's cost note and its list of the agents of a build do not name the new agent that runs in both … | fixed in 628b413 |
| F-53 | Low | high | no | test quality | test/result-lead-review.test.ts:140 | tautological-assertion: The assertion for "The implementers of the build came before the review, and their step is no … | fixed in 9d94b97 |
| F-54 | Low | high | no | test quality | test/review-lead-rules.test.ts:24 | missing-ac-test: The test name says "no other agent file does", but the fixed list leaves out two of the agent files … | fixed in 9d94b97 |
| F-55 | Low | high | no | simplicity | evals/_fixture/review-lead/build.sh:41 | duplicate-logic: lines 36 to 61 of the new fixture script repeat the body of evals/_fixture/ac-change/build.sh, which … | listed |
| F-56 | Low | high | no | simplicity | src/results/state.ts:72 | unneeded-code: `lenses`, `fixed`, and the `skipped lens` entries of a saved lead are stored and validated in … | listed |
| F-57 | Low | medium | no | simplicity | .specstral/architecture/review-lead.md:22 | duplicate-logic: the waiting docs restate procedure that the plugin files hold, where this repo's rule asks a new spec … | fixed in the close commit |
| F-58 | Low | high | no | simplicity | src/results/work.ts:64 | duplicate-logic: the diff replaces the derived list `[...CHECK_KINDS, 'later']` with a hand-written copy of the four … | fixed in 628b413 |
| F-59 | Low | high | no | simplicity | test/result-lead-votes.test.ts:8 | duplicate-logic: the new tests repeat the same constants and small helpers per file, although test/helpers.ts got the … | listed |
| F-60 | Medium | high | no | correctness | src/results/lead-review.ts:80 | regression: a `lean` review whose `security` reviewer never ran on the unit is saved as `complete`, when a re-review … | fixed in d61aaac |
| F-61 | Medium | high | no | correctness | src/results/lead-review.ts:111 | wrong-result: a High finding that its verifiers lowered to Medium or Low, and that the review rules then list, makes … | fixed in d61aaac |
| F-62 | Medium | high | no | correctness | src/results/lead-review.ts:104 | edge-path: a finding that the user already accepted or put on the backlog makes a later lead's `complete` result … | fixed in d61aaac |
| F-63 | Medium | high | no | spec/intent | plugin/references/review-lead.md:39 | ac-not-met: when the user goes on without a missing reviewer, the main session runs the rest of the review itself … | fixed in the close commit |
| F-64 | Medium | medium | no | spec/intent | plugin/references/review-uat.md:12 | prompt-contradiction: in `uat`, two files give a different result for a finding that the user puts on the backlog at a … | fixed in d61aaac |
| F-65 | Medium | high | no | correctness | src/results/lead-review.ts:169 | wrong-result: a fix whose `combined` re-review is missing is saved as `complete` when only the `security` reviewer of … | fixed in 3807270 |
| F-66 | Medium | medium | yes | correctness | plugin/agents/review-lead.md:30 | edge-path: the lead runs test suites itself after a fix round, but has no rule for its own long command, and … | fixed in 79b56d6 |
| F-67 | Medium | medium | no | agent instructions | plugin/agents/implementer.md:31 | prompt-ambiguity: the new line forbids to end the turn when the host moved the command to the background, but does not … | fixed in 79b56d6 |
| F-68 | Medium | medium | no | correctness | plugin/agents/implementer.md:26 | regression: the shortened line lets more files answer a major HOW choice than before, such as a test or a vote file, so … | fixed in 79b56d6 |
| F-69 | Medium | high | no | correctness | plugin/agents/reviewer.md:22 | missing-stop: the new wait has no time limit, so an agent whose background command hangs waits for ever, because it may … | fixed in 22e51d8 |
| F-70 | Medium | medium | no | correctness | plugin/agents/reviewer.md:22 | edge-path: the wait ends only when the output shows the end, but a command that succeeds with no output, or that is … | rejected: plugin/agents/reviewer.md:22 asks for the end in the output, and the host writes an exit line there … |
| F-71 | Medium | medium | no | correctness | plugin/agents/review-lead.md:31 | edge-path: the limit of an hour of a worker is as long as the one of the lead for a missing worker, which starts … | fixed in bd2e853 |

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-14 | All paid Claude runs of this build have a limit of $150: the T-01 check, about 20 cases of this change before the review and again after its fixes, and the core cases once. The other reached cases run before the release | The three milestones before it used $76 to $124, and this change starts more agents per case (the choice of the user) | $90, each case only after the review; $300, every reached case once |
| D-15 | An `Agent: reviewer (<step>)` blocker also takes the place of a re-review, or of the only reviewer, in a `complete` result, and a finding that a vote took out of its group needs its own votes | The review must be able to end when a reviewer gives no result twice, and the user decides that blocker; a finding on its own must not close with no verifier | A `stopped` result with a point for the user: an unattended build then stops for an agent that failed; no check of the finding that left its group |
| D-16 | The config of this repo gets no `review_lead` line in this build; the next `/specstral:setup` after the release offers it | The installed 0.32.0 refuses the line as an unknown role, so `specstral check` and the close would fail. Without the line, the lead runs with the same value, `opus high` | Add it now, as the plan says |
| D-22 | Replaces the first half of M-053.D-15: an `Agent:` blocker takes the place of no reviewer and of no vote. A lead whose reviewer or verifier gave no result twice saves `stopped`, with a point that offers to run it again or to go on without it | AC-03 and M-053.D-05 refuse a `complete` result while a step is missing, and the user gave no yes to the exception (F-01, F-08, F-09) | Keep the exception, with a question to the user for a weaker AC-03 |

## Evals

49 cases, 63 runs, the last run of each at 0.88 or more; the failed graders are known, or they refuse a right run. The runs, the manual check, the steps of the interactive check, and the spend: [evals](report-evals.md).

## Prompt cuts

What left the prompts, and where each rule stands now.

T-08 (69554a3):

- `review.md`: no fix agent in a small quick (`- Who fixes` of the same file); "judged once, also for its fix rounds" (the `lean` line of `- Agents` in `build-rules.md`); the re-review lens sets of `design`, `docs`, and `guard` (`build-types.md`); the names of the 5 core lenses (`review-strict.md`); "read-only, by `review-adhoc.md`" (its `## Parts` line); "of `start.md`" at the `- Secrets:` line (the same line of the reader's own file).
- `review-uat.md`: what `<diff>` holds (`- Rounds` of `review.md`). `review-results.md`, `review-resume.md`: what `<plugin root>` means (the intro of `review.md`).
- `review-resume.md`: a refusal of the list names the steps (`- Steps` of `review-results.md`); why a vote on another defect gets lost (its own `again:` rule).

T-09 (530b7f8; its message says that only `uat` decides a blocker, but `release` does too):

- `review.md`: the decided-blocker rule (`review-uat.md`, which every `uat` run reads; `release` has its own in `release-order.md`).
- `build-rules.md` and the `build` skill: one `implementer` per fix round, and who fixes a finding on a waiting project doc (`- Who fixes` of `review.md`).
- The `build`, `quick`, and `uat` skills: `review.md` in `## Read first` (a part in `build-rules.md` `## Parts`, with its condition).

Fix round 1 (628b413):

- `agents/review-lead.md`: save again after a refusal, and the form of `rotate:` (`result-add.md`); each finding has its row (`review-results.md` `## Done when`).
- `references/review-lead.md`: when the blockers are decided (`- Open blockers` of `build-rules.md`), why the user is asked last (`- Waiting change` of `ac-changes.md`), what stays with no answer (the same file).
- `review-resume.md`: the order of the agents (`review.md`), the next free number (`review-results.md`), why a text is handed in at once (`result-add.md`).
- `review-uat.md`: the lens set and the `<diff>` (`- Rounds` of `review.md`, `build-types.md`).

## Not added

- A check that a finding is not `fixed in` when the last re-review calls it open, or `rejected` against its votes: the contract asks the command only for the number of votes (F-14).
- One more review step in a rare case: two lenses report one defect in the first step, and the last re-review reports another defect on its line. The result is refused until one more reviewer ran. A stop with a clear message.
- Two questions in one batch: the graders `one-question` of `review-lead-ac-change`, `build-weaker-ac`, and `build-unfinished-item` would refuse them, but no run asked so.
- The grader `summary-options-not-taken` in `review-lead-ac-change`: `build-ac-test-fix` tests this rule already.
- `scripts/eval-reach.ts` does not see that `evals/_fixture/review-lead/build.sh` reads other fixture folders through a variable, so a change there does not name the `review-lead-*` cases: no case missed a change so far.

## UAT log

- bug: F-65, a `complete` result was saved when only the `security` reviewer came after a fix → fixed in 3807270 (red: 5 failing: saved as `complete` with exit code 0)
- bug: in the interactive check, the first review lead handed back with no saved result while its fix agent of round 2 still ran: that agent had ended its turn during its own test run in the background, and the host then ordered the lead to hand back → fixed in 5c1ed5e (red: 4 failing: no rule on long commands), 79b56d6, 22e51d8, and bd2e853; proven by the second interactive run
- bug: after 30 minutes, the session described the progress in its own words and did not show the line of `result progress` (AC-06) → fixed in bd2e853 (red: 1 failing: the rule does not ask for the line unchanged); closed in text, with no third interactive run
- accepted: 2027-01-01

## Learnings

- An exception to an approved AC is a weaker AC, also when it looks like a detail of the code. The build has to ask, not to write a decision (D-15, F-01).
- An environment variable of the shell can change how Claude Code runs agents. The eval driver takes such variables out, and a prompt that waits for agents must work in both ways.
- A check over the steps of a review needs a test for each way a unit gets there: a stop, a later `uat`, late code, a review without a lead. Most defects of the first review and all of the second were in one file, for these ways.
- A prompt for an agent that waits needs four things: how to wait, when the wait ends, a limit, and a limit that fits the one of the agent above it. Each review round of `uat` found the next one missing.
