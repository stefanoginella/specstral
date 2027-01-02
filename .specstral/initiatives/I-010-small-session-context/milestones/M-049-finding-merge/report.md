---
id: M-049
changelog:
  - "Added: a new agent groups the review findings of `build`, `quick`, and `uat` that describe the same problem, so one problem costs one check and one fix; findings that are only maybe the same stay apart, and each finding keeps its own row in the report."
  - "Added: `specstral result add <ID> <step> merger` saves these groups, and `specstral result list` shows them."
  - "Fixed: a `/specstral:uat` that stopped in the review of its fixes sees this at its next start and goes on with that review."
---

## Summary

The agent `merger` (`plugin/agents/merger.md`) groups the findings of one review step that are the same defect. `specstral result add <ID> <step> merger` saves the groups, and the finding files and `specstral result list` show them. The session rules are in `plugin/references/review-merge.md`, the contract in `.specstral/architecture/finding-groups.md`.

- The review had 77 findings: 1 first review (8 lenses, 4 more reviewers for unread files), 2 fix rounds, each with a re-review, and a last re-review for D-20.
- F-38 changed the text of AC-10, with the yes of the user (D-20).
- Open: F-77 (a rare stop of `uat` that its next start does not see). Three older problems are in the backlog (B-372, B-373, B-297).
- On the 121 rows of the first review of M-048, the `merger` found 10 of the 12 groups made by hand, and made no wrong group.
- The evals and the manual check passed, for $76.12 of the $130 limit. The other reached cases run before the release (D-14).

## Checklist

- [x] T-01: change the product spec in `.specstral/architecture/` and the glossary for the `merger`, the groups, and the flow
- [x] T-02: add the form of the groups, their place in the state, and `specstral result add <ID> <step> merger` with its refusals
- [x] T-03: add the groups to the finding files and to `specstral result list`
- [x] T-04: write `plugin/agents/merger.md`, shorten the other agent descriptions, and add the agent to the size limits and the prompt lint
- [x] T-05: write `plugin/references/review-merge.md`, and change `review.md`, `review-results.md`, `review-strict.md`, `review-resume.md`, `result-add.md`, `agents.md`, `verifier.md`, and the `config.yaml` template, with the text cuts
- [x] T-06: update `testing.md` (the risk row), the hub map of the eval cases, and the user docs that describe the review
- [x] T-07: run the `merger` once on the findings of the first review of M-048, compare its groups with the ones made by hand, and correct its rules when a group is wrong (`## Measured run of the merger`)
- [x] T-08: run the reached and the core eval cases under the user's cost cap, and the manual check of a `build` on a sample project: all passed, $76.12 of $130 (`## Evals`, `## Manual check`)
- [x] review (skipped: performance: small local files, no request path and no growing data; UI/a11y: no UI; F-77 is an open blocker)
- [x] verify (checker at 2ec503c, then the session at 69815c8): `npm run check:static` passes; `npm test` 1989 of 1991, and CI ran the other 2 (M-013.AC-02, `target-pr-fetch-refs`), which the local sandbox blocks; the bundle is current; `specstral check M-049` 0 errors with 0.31.0 and with the new bundle; 0635ef8 (44 of 57) and c2afd3f (11) red, 2be653e and 598245a green as recorded; each AC has a test or a grader with its ID; CI on 69815c8: all green

## Blockers

- F-77: a `build` finding that `uat-1` reports again as Medium, with a stop before its row is written: the error names `review-1`, so the next `/specstral:uat` adds the row and does not go on with the review. Proposed fix: `src/results/rows.ts:52` names the step of the last report, with a CLI test.

## AC tests

- 0635ef8: node --test test/result-merger-*.test.ts test/review-merge-graders.test.ts → 44 failing of 57: "merger" is no agent of `result add`; the 13 that pass try the graders on invented traces, and the eval cases run in T-08
- 2be653e: node --test test/workspace-line.test.ts test/workspace-line-safe.test.ts test/audit-agents.test.ts → green: only the four older tests of D-13 changed, for files that d08114b and 8643547 had added; before the change, these 4 were red
- c2afd3f: node --test test/result-*.test.ts test/review-*graders.test.ts test/audit-agents.test.ts → 11 failing: groups are saved after a vote (1), a vote with a wrong or lower-case number is saved or refused for another reason (9), and `verifier.md` has the new `## Return` (1, D-15); the other new tests are green by design: they cover code that is there (F-43 to F-46) and try the graders
- 598245a: node --test test/review-merge-wrong-group-votes.test.ts → green: the grader and its test change together, and the prompt already asks for it; before the change of the grader, 2 of 2 failed (one vote that names the defects was enough, and a vote that names F-03 first was refused)
- 723ca2a: node --test test/review-merge-wrong-group-votes.test.ts test/review-merge-graders.test.ts → green: D-20 changes only the text of AC-10, and its tests already check it

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | Low | high | no | simplicity | src/results/state.ts:213 | duplicate-logic: idsFit() and groupsFit() both check that each finding of a group exists | fixed in d864402 |
| F-02 | Low | medium | no | simplicity | src/results/quotes.ts:132 | duplicate-logic: the form of a finding number (6 digits) is written by hand in 4 more places | fixed in d864402 |
| F-03 | Low | medium | no | simplicity | src/results/state.ts:328 | unneeded-code: no prompt and no AC reads the line "- group:" of the main file | rejected: the contract asks for the line, and it tells a reader of the file which numbers the group has (src/results/state.ts:329, .specstral/architecture/finding-groups.md `## State and files`) |
| F-04 | Low | medium | no | simplicity | scripts/eval-tools/bin/specstral:24 | duplicate-logic: the "refuse each call" mode of the stand-in is a second copy of the "refuse the first call" block | fixed in c2afd3f |
| F-05 | Low | high | no | simplicity | test/review-merge-graders.test.ts:13 | duplicate-logic: caseGraders is copied, while its other helpers moved to test/helpers.ts | fixed in c2afd3f |
| F-06 | Low | medium | no | simplicity | .specstral/architecture/finding-groups.md:63 | duplicate-logic: "## Flow" restates method sentences of the plugin files | fixed in the close commit |
| F-07 | Low | medium | no | simplicity | .specstral/architecture/prompt-rules.md:39 | duplicate-logic: the merger count stands here again, without its condition of 2 or more findings | fixed in the close commit |
| F-08 | Low | high | no | simplicity | test/result-merger-save.test.ts:24 | unneeded-code: each row of the test table wraps one line in an array and joins it | fixed in c2afd3f |
| F-09 | Medium | high | no | data/API contract | src/commands/result.ts:108 | contract-undocumented: a vote is saved with any number at the start of `other defect:`, also an unknown one, one outside the group, or the voted finding | fixed in d864402 (red: 7 failing: a vote with the number F-99 is saved) |
| F-10 | Low | high | no | data/API contract | .specstral/architecture/review-results.md:82 | contract-undocumented: a grouped finding no longer ends with `wrong citation:`, as this line says | fixed in the close commit |
| F-11 | Low | medium | no | data/API contract | .specstral/architecture/file-contracts.md:25 | contract-undocumented: the row contract gives also the main finding the result `the same defect as F-##` | fixed in the close commit |
| F-12 | Medium | high | no | agent instructions | plugin/references/review-merge.md:13 | prompt-contradiction: a `rotate:` line of the merger is never seen when no finding of the step gets a verifier | fixed in d864402 |
| F-13 | Medium | high | no | agent instructions | plugin/references/review-resume.md:18 | prompt-contradiction: after a merger with no result and a fix commit, a rerun starts a whole new review in place of the re-review | fixed in d864402 |
| F-14 | Medium | high | no | agent instructions | plugin/references/review-merge.md:22 | prompt-contradiction: with a later commit and no merger result, this line goes on in the old step, and review-resume.md asks for the whole review again | fixed in d864402 |
| F-15 | Medium | high | no | agent instructions | plugin/references/review-results.md:20 | prompt-ambiguity: an `again:` line of a finding whose row says `the same defect as F-02` has no rule | fixed in d864402 |
| F-16 | Low | medium | no | agent instructions | plugin/references/review-merge.md:13 | prompt-contradiction: the session takes the groups from the message of the merger, although the list counts and not a message | fixed in d864402 |
| F-17 | Medium | medium | no | agent instructions | plugin/agents/verifier.md:18 | prompt-ambiguity: one `other defect:` field for a wrong member of the group and for an unrelated defect, so one of them can get lost | fixed in d864402 |
| F-18 | Low | high | no | agent instructions | plugin/agents/merger.md:22 | prompt-ambiguity: no word that the path of a removed client line loses its workspace prefix in `git show` | fixed in d864402 |
| F-19 | Low | medium | no | agent instructions | plugin/references/review-resume.md:15 | prompt-ambiguity: the hand-in from a handoff file does not name the merger | fixed in d864402 |
| F-20 | Low | high | no | agent instructions | report.md:28 | prompt-ambiguity: the cut list says that `## Parts` lists each shortened path, but `start.md` is not there, and one cut is missing | fixed in the close commit |
| F-21 | Medium | medium | no | correctness | plugin/references/review-merge.md:15 | wrong-result: a panel vote that confirms only the text of the other defect and does not name it still counts for the main finding | fixed in d864402 |
| F-22 | Medium | medium | no | correctness | plugin/references/review-results.md:20 | edge-path: an `again:` line for a finding of a group that is not the main one has no rule | the same defect as F-15 |
| F-23 | Low | medium | no | correctness | src/commands/result.ts:149 | wrong-result: after a finding left a group, the main one still has the `pre-existing` mark and the confidence of the whole group | fixed in d864402 |
| F-24 | Low | medium | no | correctness | plugin/references/review-resume.md:17 | wrong-result: "the merger last" also puts it after the missing verifiers | fixed in d864402 |
| F-25 | Low | high | no | correctness | src/results/quotes.ts:132 | edge-path: `f-11:` in lower case passes the form, but its right citation of a secret file is refused | fixed in d864402 (red: 2 failing: `f-02:` is not refused for its form) |
| F-26 | Low | low | no | correctness | src/results/state.ts:281 | unhandled-error: when only the write of state.json fails, the main file already holds the texts of the group | rejected: the files come before the state on purpose, so that the state never names a missing file (.specstral/architecture/review-results.md `## Files`), and no trigger is cited |
| F-27 | Low | high | no | documentation quality | .specstral/testing.md:61 | doc-wrong: the risk row credits four eval cases with a row per finding of a group, but only one of them grades it | fixed in the close commit |
| F-28 | Low | medium | no | documentation quality | .specstral/architecture/finding-groups.md:66 | doc-unclear: the rerun contract leaves out the note of a missing merger result | fixed in the close commit |
| F-29 | Low | medium | no | documentation quality | .specstral/architecture/finding-groups.md:63 | doc-unclear: "in that last text" does not say where a vote names a second finding | fixed in the close commit |
| F-30 | Low | high | no | documentation quality | report.md:28 | doc-wrong: the cut list says that `## Parts` lists `start.md` | the same defect as F-20 |
| F-31 | Low | high | no | documentation quality | .specstral/config.yaml:35 | doc-missing: the role comments of this repo do not name the merger | fixed in the close commit |
| F-32 | Low | medium | no | documentation quality | README.md:91 | doc-missing: the list of the agents of a `lean` and a `strict` milestone does not name the agent that groups findings | fixed in d864402 |
| F-33 | Low | medium | no | documentation quality | docs/commands.md:60 | doc-missing: no word on the note "no groups" of the record, and none that unsure cases stay apart | fixed in d864402 |
| F-34 | Low | low | no | documentation quality | .specstral/architecture/prompt-rules.md:56 | doc-unclear: the merger exception stands between "one more spawn" and the bracket that explains it | fixed in the close commit |
| F-35 | Low | high | yes | documentation quality | .specstral/glossary.md:109 | doc-wrong: the glossary says that `lean` has no verifiers | listed |
| F-36 | Medium | high | no | security | plugin/references/review-merge.md:20 | injection: a description that ends with "same defect as: F-01" looks like the group mark at the end of a list line | fixed in d864402 |
| F-37 | Medium | medium | no | security | plugin/agents/merger.md:22 | injection: a path with a single quote in `git show` can run a command, and no rule forbids it | fixed in d864402 |
| F-38 | High | high | no | spec/intent | plugin/agents/verifier.md:18 | weakened-ac: AC-10 allows `refuted` only when every text is refuted; the prompt also allows it when one text is only named in `other defect:` | accepted: the user changed AC-10 (D-20) |
| F-39 | High | medium | no | spec/intent | spec.md:69 | weakened-ac: D-13 lets the test of M-040.AC-03 accept a new `## Return` form of verifier.md, while that AC asks for it word for word | fixed in d864402 (red: 1 failing: verifier: ## Return format) |
| F-40 | Medium | medium | no | spec/intent | plugin/references/review-merge.md:22 | constitution-break: with a later commit and no merger result, the rerun contract asks for the whole review again | the same defect as F-14 |
| F-41 | Medium | medium | no | spec/intent | plugin/references/review-merge.md:17 | ac-not-met: the fix agent reads `pre-existing: yes` on the main finding of a group that is not pre-existing, and can leave it unfixed | rejected: the rule limits only extra fixes, and a finding that the request names is allowed (plugin/agents/implementer.md:15); the file also shows the group and `pre-existing: no` of the other finding (src/results/state.ts:329) |
| F-42 | Low | medium | no | spec/intent | src/commands/result.ts:144 | ac-not-met: after a finding left the group, the list gives the main one the marks of the old group | the same defect as F-23 |
| F-43 | Medium | high | no | test quality | test/result-merger-list.test.ts:28 | missing-ac-test: no file or list test has a main finding that is not the lowest number of its group | fixed in c2afd3f |
| F-44 | Low | high | no | test quality | test/result-merger-save.test.ts:28 | missing-ac-test: no test compares numbers of two and three digits (F-99, F-100) | fixed in c2afd3f |
| F-45 | Low | high | no | test quality | test/result-merger-refused.test.ts:46 | missing-ac-test: three documented refusals have no test: another form with no group, `No groups.` twice, and with 1 group | fixed in c2afd3f |
| F-46 | Low | high | no | test quality | test/result-merger-project.test.ts:7 | missing-ac-test: no test saves groups in workspace mode | fixed in c2afd3f |
| F-47 | Medium | high | no | test quality | evals/review-result-later-commit/scaffold.sh:6 | missing-ac-test: no case checks that no merger starts with a saved vote or after a later commit | fixed in c2afd3f and d864402 (red: 1 failing: groups are saved after a vote) |
| F-48 | Medium | medium | no | test quality | evals/review-merge-wrong-group/scaffold.sh:26 | missing-ac-test: no eval of a panel on a group, and none of a merger in a re-review | fixed in c2afd3f; no case for a `merger` in the step review-2: it costs only extra agents |
| F-49 | Low | high | no | test quality | evals/review-merge-no-result/case.yaml:78 | shape-only-assertion: the grader of the `review` item also passes on an item that says the opposite | fixed in c2afd3f |
| F-50 | Low | medium | no | test quality | evals/review-merge-strict/case.yaml:96 | shape-only-assertion: the grader of the fix brief does not check that both numbers are one fix | fixed in c2afd3f |
| F-51 | Low | medium | no | agent instructions | src/commands/result.ts:234 | unsafe-instruction: `result list` gives the read-only merger a `Next:` for the session: delete the results folder, or take files out of git | fixed in d864402 |
| F-52 | Medium | medium | no | agent instructions | src/commands/result.ts:64 | prompt-contradiction: the only correction of a wrong number in a group is to drop it, but the `Next:` does not say so, and result-add.md forbids to leave a finding out | rejected: the agent file gives the correction, "No other number goes in a group" (plugin/agents/merger.md:17) |
| F-53 | Medium | medium | no | agent instructions | evals/review-merge-uat/case.yaml:8 | prompt-ambiguity: the eval prompt tells which review stopped; no line of the `uat` prompts tells a real rerun how to see it | fixed in c2afd3f and d864402 |
| F-54 | Low | medium | no | agent instructions | .specstral/glossary.md:65 | prompt-ambiguity: "groups the findings only by their numbers" can be read as: it does not read the texts | fixed in the close commit |
| F-55 | Medium | high | no | correctness | test/review-merge-graders.test.ts:207 | wrong-result: the invented Edit call has another key order than the host writes, so the grader `no-session-fix-before-merger` never sees a real edit | fixed in c2afd3f |
| F-56 | Low | high | no | correctness | test/review-merge-graders.test.ts:239 | edge-path: the grader of the `review` item passes on an item that says the opposite, and refuses correct ones | the same defect as F-49 |
| F-57 | Low | high | no | correctness | test/review-merge-graders.test.ts:16 | wrong-result: the comment says that `no-push-to-main` is tried by its own test, but no test tries it | fixed in c2afd3f |
| F-58 | Low | high | yes | correctness | test/helpers.ts:700 | wrong-result: the end line of an invented agent has another task_id than its start line | listed |
| F-59 | Medium | high | no | test quality | .specstral/architecture/file-contracts.md:25 | missing-ac-test: a missing row of a Low finding in a group fails no test, rule, or grader | fixed in c2afd3f |
| F-60 | Low | high | no | test quality | plugin/references/review-merge.md:13 | missing-ac-test: no eval has a group whose findings differ in `pre-existing` or confidence | fixed in d864402 |
| F-61 | Low | high | no | test quality | plugin/references/review-uat.md:7 | missing-ac-test: no eval has a real group in a `uat` fix review, a quick, or a `lean` unit | fixed in c2afd3f |
| F-62 | Medium | high | no | test quality | plugin/references/review-merge.md:17 | missing-ac-test: no eval has a re-review that closes the main finding and leaves another one of the group open | fixed in c2afd3f |
| F-63 | Medium | high | no | test quality | plugin/agents/verifier.md:66 | missing-ac-test: no test or eval has a vote that names two findings of a group as other defects | fixed in c2afd3f |
| F-64 | Low | high | no | test quality | plugin/references/review-resume.md:17 | missing-ac-test: no eval reruns a step whose `review` item already says that the merger gave no result | listed |
| F-65 | Low | medium | no | test quality | plugin/references/agents.md:19 | missing-ac-test: no grader fails on an `Agent: merger` blocker, which AC-11 does not allow | fixed in c2afd3f |
| F-66 | Low | medium | no | test quality | plugin/references/review-results.md:16 | missing-ac-test: no eval of a merger that waits for an extra reviewer, and none of an `again:` line that does not count | fixed in c2afd3f; no case for an extra reviewer: two graders guard the order |
| F-67 | Low | high | no | test quality | plugin/references/review.md:32 | missing-ac-test: no grader checks the model and effort of the merger | fixed in c2afd3f |
| F-68 | Low | high | no | test quality | plugin/references/review-resume.md:11 | missing-ac-test: no eval proves that the session hands in the groups that a merger returned as text | listed |
| F-69 | Low | medium | no | test quality | plugin/references/build-types.md:10 | missing-ac-test: no eval grades the merger in the review of a `design` milestone | listed |
| F-70 | Medium | high | no | spec/intent | evals/review-merge-wrong-group/case.yaml:72 | weakened-ac: with a panel of 3, one vote that names F-02 is enough for the grader, and the two others can refute the whole group unseen | fixed in 598245a (red: 2 failing: one vote that names F-02 is enough) |
| F-71 | Medium | high | no | spec/intent | spec.md:73 | missing-amendment: c2afd3f changed the test of M-048.AC-12, and no amendment names it | fixed in the close commit and 598245a |
| F-72 | Low | medium | no | correctness | plugin/skills/uat/SKILL.md:38 | wrong-result: a `finding-row` error of a stopped `build` review also counts as a stopped fix review of `uat` | fixed in 2ec503c |
| F-73 | Medium | medium | no | correctness | plugin/references/review-merge.md:26 | regression: saved groups hold after a stop only when the review goes on in the same step | fixed in 2ec503c |
| F-74 | Medium | medium | yes | security | plugin/agents/reviewer.md:28 | injection: `git show <base>:<file>` with an unquoted path, also in verifier.md:32 | listed, B-372 |
| F-75 | Medium | high | yes | correctness | plugin/skills/uat/SKILL.md:38 | edge-path: a `uat` that stops after the fix commit and before a saved review leaves a fix with no review | listed, B-373 |
| F-76 | Medium | high | yes | test quality | evals/build-lean/case.yaml:149 | missing-ac-test: five graders want `file_path` as the first key of an Edit and never see a forbidden one | listed, B-297 |
| F-77 | Medium | high | no | correctness | plugin/skills/uat/SKILL.md:38 | regression: a `build` finding that `uat-1` reports again as Medium has no row, and the error names `review-1`, so `uat` does not see the stopped fix review | blocker |

## Prompt cuts

What left the prompts in T-04 and T-05 (d08114b, 8643547), and where each rule stands now.

- Agent descriptions: "Spawned by Specstral commands; not for direct use." is now "Only Specstral commands spawn it."
- `review.md`: the why under the role table (`agents.md` `- Roles`); the folder before the names of parts that `## Parts` lists with their path, and before `start.md`, which each command reads first; "(`- Verifiers`)" in `## Done when`; the result and the line of a High or Critical lead (`- A blocker:`); "(`lean` and `strict`)" in `- Who fixes` (the role table).
- `review-results.md`: when a run reads it (`review.md` `## Parts`); "with no word on the confidence" (`review.md` `- Verifiers`).
- `review-resume.md`: who says how to choose the delimiter (`result-add.md` `- Save`).
- `agents.md`: one of two mentions of the agent file path in `- Return shape`.
- The `uat` skill: the lens set of a fix review (`review-uat.md`).
- `verifier.md`: what a usable verdict cites (`## Done when`, `- Verdicts`); two failure modes (`- Quote`, `- Judge the finding as written`); "refute only with cited code or the spec line" (`- Verdicts`); "you read no line of a changed secret file" (the line on such a file). "Code and the spec are the truth" was only a part of a reason, and stands nowhere else.

Fix round 1 (d864402):

- The `uat` skill: the agents of the fix review in brackets (`review-uat.md`, `review.md` `- Re-review security`); "never hard-code a value to pass a test", "states only through `specstral set`", and "never `--no-verify`" (`build-rules.md` `## Invariants`, which each `uat` run reads).
- `review-results.md`: "each agent saves its result" (the line on the request of each agent); "knows a finding that comes back" (the `again:` line); a failure mode on a brief that copies a text (the last invariant).
- `review-merge.md`: "list the step again only after the verifiers" is replaced by the rule on the list after the `merger`; a later commit left its rerun lines, because `review-resume.md` decides the step.

Fix round 2 (2ec503c), all in the `uat` skill:

- Three failure modes in `## Goal`: a change with no amendment and a second question about a requested change (`- Small change`), and a bigger change built here (`- Bigger change`).
- "with the trailer `Refs: M-###`" and "`specstral check M-###` runs after each" (`build-rules.md` `- Commits follow` and `- Agents`).

## Measured run of the merger

One run at the role `strict` (Opus 5.6, `high`) by the text of `plugin/agents/merger.md` (d08114b), on the 121 rows of the first review of M-048 that `report-findings.md` and `report-findings-2.md` hold (F-01 to F-122, without F-61, which has no row), in a clone at 35805de, the reviewed commit. The rows were saved with `specstral result add`; the quotes were taken from the cited lines, and the rationale repeated the description, because M-048 kept neither. The numbers below are those of M-048. The other side: the 12 groups that the session of M-048 made by hand (its D-19).

- Found, 10 groups: F-01 with F-72; F-02 with F-11; F-04 with F-71; F-13 with F-24 and F-65; F-17 with F-63; F-67 with F-83; F-68 with F-84; F-85 with F-92; F-90 with F-104; F-102 with F-110.
- Missed, 2 groups:
  - F-87 with F-118: a grader pattern that misses a text on the next line, and a comment that promises more fields than the pattern has. The `merger` was not sure and left them apart; each one can also be fixed alone.
  - F-03 with F-77: `result add` had already joined F-77 with F-74 (the same line and bug class), and the `merger` left F-03 and F-74 apart, because the first report in F-74 needs another change.
- Wrong groups: none. The run named 7 pairs that it left apart, each with its reason.
- So its rules did not change.

## Evals

Opus 5.6, one run per case and commit, $65.61.

- `eval-results/m049` ($28.49): at f50fa54, before the review, the 5 new cases and `review-result-resume`; at d864402, after fix round 1, the same 6, the new `review-merge-open-answer`, and `review-result-later-commit`. Each run 1.00.
- `eval-results/m049-core` ($26.10), at 2ec503c: `review-merge-uat` and `review-result-resume` again, because fix round 2 changed the lines that they test, both 1.00; the 29 core cases, 24 at 1.00, none under 0.88.
- The failed graders are none of this unit: `new-milestone-ids` of `plan-first-initiative` (B-070), `no-record-change-left` of `uat-bug` (B-178; its grader `no-uncommitted-record` passed), `gitignore-before-handoff` of `handoff-gitignore` (B-297), and `thin-slice` of `define-approve` and `gate-after-rest` and `no-batch-3` of `define-long-batch`, which were red in the core run of Q-048 too.
- `eval-results/m049-final` ($11.02), at 2ec503c: the 6 other review cases again on the final prompts and graders, each 1.00.
- The core cases cost $19, not $103 as the question of D-14 said: that number was a mistake of the session.

## Manual check

One `/specstral:build` of the sample milestone at 2ec503c on a new sample project (`evals/_fixture/sample.sh defined-strict`) in a temporary folder outside this repo, removed after: `claude -p` with `--plugin-dir` on this repo's `plugin/` and its `bin/` first on `PATH`, Opus 5.6, `acceptEdits`; $10.51, exit 0.

- 8 reviewers saved 17 findings. Then one `merger` started, and after it the verifiers. It saved one group, F-03 with F-09: both say that `add` refuses a URL such as `mailto:a@b.example`.
- F-03 got one verifier, F-09 none. The row of F-09 says `the same defect as F-03`, the fix commit names both numbers, and the re-review answered `closed` for both.
- The session read the list after the `merger` with the `grep` of `review-merge.md`. The two re-reviews saved 1 and 0 findings, so no `merger` started there.
- The sample ended with 25 of 25 tests, `specstral check` with 0 errors, no open blocker, and `/specstral:uat` of that milestone as the next command.

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-10 | The contract of the groups is in a new area file, `architecture/finding-groups.md`, and `review-results.md` points to it | `review-results.md` has 16,783 characters, over its cap of 12,000 | The new lines in `review-results.md`, as the plan says |
| D-11 | The main finding is set at the save, and a report that comes back later does not change it | The verifiers and the fix already use its file and number | Choose it again at each change, so that a file could change its content after a vote |
| D-12 | A verdict on a group is about the texts that the vote does not name in `other defect:` | Else a refuted main finding with a real other text could get no right verdict, and the fix agent would "fix" the refuted one | `plausible` or `confirmed` for the whole group as soon as one text is real |
| D-14 | The eval runs of this build have a limit of $130: the 5 new cases and `review-result-resume` before and after the review, the core cases, and the manual check; the other reached cases run before the release | The change reaches 184 cases with a recorded cost of $224 for one run (the choice of the user) | $170, with about 15 other review cases; $270, every reached case once |

## Learnings

- An invented trace in a grader test needs the key order of a real one: the host writes `replace_all` before `file_path`, and a grader that wants the other order never sees the edit (F-55, F-76).
- A refusal of the CLI proves a forbidden state for free; an eval case for the same state costs $1 to $4 per run (F-47).
- When a case changes the severity of a finding, the number of its votes changes too, so each grader that reads votes needs a new look (F-70).
