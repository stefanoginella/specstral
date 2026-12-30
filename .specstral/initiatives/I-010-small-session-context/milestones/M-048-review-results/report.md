---
id: M-048
changelog:
  - "Added: `specstral result add` and `specstral result list`: the review agents of `build`, `quick`, and `uat` save their full results in `.specstral/.local/results/`, and the main session reads one short line per finding, so it fills up more slowly."
  - "Added: a `build`, `quick`, or `uat` that stopped in the middle of a review goes on with the saved results and starts only the missing reviewers."
  - "Added: `specstral check` and `specstral set <ID> done` report a saved Medium, High, or Critical finding with no row in `## Findings`, so no such finding gets lost."
  - "Changed: a review finding with a wrong quote is refused once with the reason, so the agent can correct it; a wrong quote only in its reasoning no longer rejects the finding."
  - "Changed: `specstral set <ID> released` removes the saved review results of the released work, and refuses when the unit file is behind a symlink."
---

## Summary

`specstral result add` and `specstral result list` are built, with the check rule `finding-row`, the removal at the release, and the prompts of the new review flow (T-01 to T-10). The exact contract is `.specstral/architecture/review-results.md`.

- The first review (8 lenses, 7 more reviewers for unread files, 53 votes) gave 122 findings: no Critical, no High after the votes. The spec has 5 stricter or clearer changes from it (D-13 to D-17). The full rows: [F-01 to F-60](report-findings.md), [F-62 to F-129](report-findings-2.md).
- The checks, the evals, and the manual check passed. The eval runs have a limit of $120 (D-12); $115.89 is used.
- Two open blockers, F-128 and F-129: the new credential forms of fix round 2 also hide normal text of a review.

## Checklist

- [x] T-01: change the product spec in `.specstral/architecture/` for the new flow, the verb, the stored form, and the check rule
- [x] T-02: add the reader of the two result forms, which names each problem with its block and its field or line
- [x] T-03: add the state and the files: folders with no symlink, the lock, the atomic write, the `.gitignore`, the redaction, and the numbers
- [x] T-04: add `specstral result add` for reviewers, with the quote check, the second try, and the findings that come back
- [x] T-05: add `specstral result add` for verifiers and for the answers of a re-review
- [x] T-06: add `specstral result list`
- [x] T-07: add the check rule `finding-row`, the refusal of `set done`, and the removal at `released`
- [x] T-08: write the two new references, change `review.md`, `review-strict.md`, `review-uat.md`, `review-adhoc.md`, `agents.md`, and `build-rules.md`, and set the size limits
- [x] T-09: change `reviewer.md` and `verifier.md`, with the text cut in `reviewer.md`
- [x] T-10: update `testing.md` (the risk row), the hub map of the eval cases, and the docs that name the old way
- [x] T-11: run the reached and the core eval cases under the user's cost cap, and the manual check of a `build` on a sample project: 51 cases at 0.91 or more, the manual check passed, $115.89 of $120 (`## Evals and manual check`)
- [x] review (3 steps: 8 lenses with 7 more reviewers for unread files, then 2 fix rounds, each with a `combined` re-review; 60 votes; F-128 and F-129 are open blockers; skipped: performance: small local files, no growing data and no request path, and the time of the credential patterns is tested; UI/a11y: no UI)
- [x] verify (checker at ba136e8): `npm test` 1903 of 1905 pass, the other 2 need an env file and a signing key that the local sandbox hides (M-013.AC-02, `target-pr-fetch-refs`), and CI ran them; `npm run check:static` passes with each prompt size within its cap; the bundle is current; `specstral check M-048` 0 errors with 0.31.0 and with the new bundle; 438fcdf red (77 failing of 86), add98dd red (28 failing of 183), d9b5975 green as recorded; each AC has a test or a grader with its ID; CI on ba136e8: all tests green, CodeQL red (`js/bad-tag-filter` in `src/results/record.ts`), fixed in 78e4fd8; CI on 78e4fd8: all green

## AC tests

- 438fcdf: node --test test/result-*.test.ts test/review-result-graders.test.ts → 77 failing of 86: the CLI has no verb `result`; the 9 that pass check the offline graders, the stand-in, and `set released` with no saved results; the eval cases are checked offline, their runs are T-11
- add98dd: npm test → 28 failing: `src/` has the old rules of D-13 (7), D-14 (5), D-15 (11), and D-16 (5); the new tests of F-48 to F-53, F-59, F-95 to F-97, and F-101 and the corrected graders of D-17 are green: they test code and prompts that are there
- d9b5975: node --test test/review-result-graders.test.ts → green: only the graders of D-22 changed, in the same commit as their tests; before that change, 5 failing: a correct fix brief is red

## Blockers

- F-128: `src/results/redact.ts:48`: when a quote in a review text ends with `token =`, `token ===`, or `password:`, the text up to the next quote is stored as `[redacted]`. Example, the evidence of a vote: `src/auth.ts:2 "if (token ===" stops an empty token, so the attack cannot reach src/serve.ts:5 "join(root, url)"`. The row and the verdict stay; the reason is lost.
- F-129: `src/results/redact.ts:51`, `:55`, and `:60`: a quoted place after a word such as `token` is stored as `[redacted]`, when "or", a comma, or a bracket stands before it. Example: "the token is checked in `src/auth.ts:2` or `src/serve.ts:5`". The location of the finding itself stays.

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | Medium | high | no | spec/intent | plugin/references/review-uat.md:7 | ac-not-met: in a `uat` fix review, the … | fixed in 1be05b7 |
| F-02 | Medium | high | no | spec/intent | src/results/state.ts:272 | ac-not-met: the "first try" belongs to step … | fixed in 1be05b7 |
| F-03 | Medium | medium | no | spec/intent | plugin/references/review-results.md:16 | ac-not-met: the fallback names no action … | rejected: the same case as F-77: the `Next:` line of each refusal names the repair (src/results/folder.ts:38, src/results/state.ts:210) |
| F-04 | Low | medium | no | spec/intent | plugin/references/result-add.md:11 | ac-not-met: no text that a reviewer reads … | fixed in 1be05b7 (the same defect as F-71) |
| F-05 | Low | high | no | spec/intent | .specstral/architecture/review-results.md:45 | ac-not-met: AC-03 says that a vote with a … | fixed in 1be05b7 |
| F-06 | Low | high | no | spec/intent | .specstral/architecture/review.md:29 | constitution-break: this contract line is no longer … | fixed in the close commit |
| F-07 | Low | high | no | spec/intent | .specstral/initiatives/I-010-small-session-context/milestones/M-048-review-results/report.md:14 | plan-drift: T-08 is closed and names a … | fixed in the close commit |
| F-08 | Medium | high | no | correctness | src/baseline/record.ts:175 | wrong-result: two different defects of one bug … | rejected: AC-04 asks for one number per code line, and the file of the finding holds both texts (spec.md AC-04); M-049 has the findings in other words |
| F-09 | Medium | high | no | correctness | src/commands/result.ts:110 | wrong-result: when a second reviewer reports a … | fixed in 1be05b7 |
| F-10 | Medium | high | no | correctness | src/baseline/record.ts:176 | wrong-result: a new line with the same text … | fixed in 1be05b7 |
| F-11 | Medium | high | no | correctness | src/results/state.ts:272 | edge-path: the first try of a new agent … | fixed in 1be05b7 (the same defect as F-02) |
| F-12 | Medium | high | no | correctness | src/results/state.ts:250 | wrong-result: a record row whose text holds … | fixed in 1be05b7 |
| F-13 | Medium | high | no | correctness | src/results/state.ts:250 | edge-path: a text like F-1234567890 in ## … | fixed in 1be05b7 |
| F-14 | Low | high | no | correctness | src/commands/result.ts:35 | edge-path: in a folder that is no git repo, … | fixed in 1be05b7 |
| F-15 | Low | high | no | correctness | src/commands/result.ts:133 | edge-path: a wrong citation in a finding … | fixed in 1be05b7 |
| F-16 | Low | high | no | correctness | src/results/form.ts:256 | edge-path: an indented rotate: line below … | fixed in 1be05b7 |
| F-17 | Low | high | no | correctness | src/results/rows.ts:29 | edge-path: a row below a ### heading in ## … | fixed in 1be05b7 |
| F-18 | Low | high | no | correctness | src/results/quotes.ts:12 | edge-path: `localhost:3000 "text"` in the … | fixed in 1be05b7 |
| F-19 | Medium | high | no | security | src/results/state.ts:199 | unsafe-deserialization: a state.json that a cloned repo … | fixed in 1be05b7 |
| F-20 | Medium | high | no | security | src/commands/set.ts:395 | injection: `set <ID> released` writes the … | fixed in 1be05b7 |
| F-21 | Medium | high | no | security | src/results/folder.ts:104 | sensitive-data-exposure: when a cloned repo tracks files … | fixed in 1be05b7 |
| F-22 | Medium | high | no | security | src/results/state.ts:97 | sensitive-data-exposure: common forms of a credential are … | fixed in 1be05b7 |
| F-23 | Medium | high | no | security | src/results/quotes.ts:79 | sensitive-data-exposure: at the second try, a quoted line … | fixed in 1be05b7 |
| F-24 | Medium | high | no | security | src/results/state.ts:250 | unsafe-deserialization: a row or saved finding … | fixed in 1be05b7 (the same defect as F-13) |
| F-25 | Medium | high | no | security | src/commands/result.ts:117 | injection: the separator is not escaped in … | fixed in 1be05b7 |
| F-26 | Low | medium | no | security | src/results/state.ts:210 | injection: the Next: line for a damaged … | fixed in 1be05b7 |
| F-27 | Medium | medium | no | security | src/results/state.ts:292 | injection: the finding and vote files do … | fixed in 1be05b7 |
| F-28 | Medium | high | no | security | src/results/form.ts:109 | injection: a U+2028 or U+2029 character in … | fixed in 1be05b7 |
| F-29 | Low | high | yes | security | src/commands/quote.ts:49 | injection: a cited path that is a submodule … | listed |
| F-30 | Low | high | yes | security | src/results/quotes.ts:28 | sensitive-data-exposure: a link with a harmless name to a … | listed |
| F-31 | Low | high | no | security | src/results/state.ts:96 | unsafe-deserialization: the private key pattern takes … | fixed in 1be05b7 |
| F-32 | Low | low | no | security | plugin/references/review-results.md:16 | injection: the session's hand-in rule does … | fixed in 1be05b7 |
| F-33 | Medium | high | no | security | src/results/state.ts:239 | injection: a crafted state.json with the … | fixed in 1be05b7 |
| F-34 | Low | high | no | simplicity | src/results/state.ts:60 | unneeded-code: the text of the Checked: line is … | fixed in 1be05b7 |
| F-35 | Low | high | no | simplicity | src/results/folder.ts:15 | duplicate-logic: lstatOrNone is a line-for-line … | listed |
| F-36 | Low | high | no | simplicity | src/results/quotes.ts:12 | duplicate-logic: the citation pattern is a copy … | fixed in 1be05b7 |
| F-37 | Low | high | no | simplicity | src/results/form.ts:283 | duplicate-logic: readReview and readVote each … | fixed in 1be05b7 |
| F-38 | Low | high | no | simplicity | src/commands/result.ts:200 | duplicate-logic: two private functions named … | fixed in 1be05b7 |
| F-39 | Low | medium | no | simplicity | src/commands/result.ts:18 | unneeded-code: each problem line is cleaned … | fixed in 1be05b7 |
| F-40 | Low | high | no | simplicity | src/results/state.ts:270 | naming: isFirstTry reads like a question … | fixed in 1be05b7 |
| F-41 | Low | high | no | simplicity | src/results/state.ts:325 | unneeded-code: the default for `wrong`, and the … | fixed in 1be05b7 |
| F-42 | Low | medium | no | simplicity | src/results/state.ts:222 | unneeded-code: the ENOTDIR case cannot happen, … | fixed in 1be05b7 |
| F-43 | Low | medium | no | simplicity | plugin/references/result-add.md:15 | duplicate-logic: the read-only exception stands … | fixed in 1be05b7 |
| F-44 | Low | high | no | simplicity | test/result-check-folder.test.ts:15 | duplicate-logic: the test helper linkOut is … | fixed in 1be05b7 |
| F-45 | Medium | high | no | test quality | evals/review-lean-verifier/case.yaml:110 | missing-ac-test: `saved-findings-have-rows` can … | fixed in add98dd |
| F-46 | Medium | high | no | test quality | evals/quick-strict/case.yaml:106 | missing-ac-test: in `quick`, no grader fails when … | fixed in add98dd |
| F-47 | Medium | high | no | test quality | evals/uat-bug/case.yaml:159 | missing-ac-test: for `uat`, AC-10 has no grader … | fixed in add98dd |
| F-48 | Medium | high | no | test quality | test/result-list.test.ts:13 | missing-ac-test: no test has more than one file … | fixed in add98dd |
| F-49 | Medium | high | no | test quality | test/result-again.test.ts:17 | missing-ac-test: the raised severity of a finding … | fixed in add98dd |
| F-50 | Medium | high | no | test quality | test/result-finding-rows.test.ts:72 | missing-ac-test: no test covers a Low finding … | rejected: a finding has one severity field, and tests cover its raise and the rule (test/result-again.test.ts:22, test/result-finding-rows.test.ts:48) |
| F-51 | Medium | medium | no | test quality | test/result-outside-project.test.ts:21 | missing-ac-test: no test has a symlink inside the … | fixed in add98dd |
| F-52 | Medium | high | no | test quality | test/result-release.test.ts:43 | missing-ac-test: the release of an initiative is … | fixed in add98dd |
| F-53 | Medium | medium | no | test quality | src/results/form.ts:101 | missing-ac-test: several documented forms have no … | fixed in add98dd |
| F-54 | Medium | medium | no | test quality | evals/review-result-fallback/case.yaml:33 | missing-ac-test: a session that hands in only a … | fixed in add98dd |
| F-55 | Medium | medium | no | test quality | evals/review-result-resume/scaffold.sh:19 | missing-ac-test: the condition of AC-12, no … | fixed in add98dd |
| F-56 | Medium | medium | no | test quality | evals/review-panel/case.yaml:77 | missing-ac-test: `verifier-brief-no-confidence` … | fixed in add98dd |
| F-57 | Low | high | no | test quality | evals/quick-strict/case.yaml:113 | conditional-assertion: in quick-strict, … | fixed in add98dd |
| F-58 | Low | medium | no | test quality | evals/review-result-resume/case.yaml:21 | missing-ac-test: `missing-reviewer-starts` also … | fixed in add98dd |
| F-59 | Low | high | no | test quality | test/result-add-form.test.ts:32 | missing-ac-test: the missing-field test leaves … | fixed in add98dd |
| F-60 | Low | medium | no | test quality | test/result-state-damaged.test.ts:52 | test-bloat: 14 tests carry the ID of AC-09, … | fixed in 1be05b7 |
| F-62 | Low | high | no | data/API contract | src/results/state.ts:327 | contract-undocumented: a rejected finding that the same … | fixed in 1be05b7 |
| F-63 | Low | high | no | data/API contract | src/results/rows.ts:29 | contract-undocumented: a row under a `###` heading … | fixed in 1be05b7 (the same defect as F-17) |
| F-64 | Low | high | no | data/API contract | src/baseline/record.ts:84 | contract-undocumented: `result add` ends with … | fixed in 1be05b7 |
| F-65 | Low | high | no | data/API contract | src/results/state.ts:249 | migration-unsafe: a finding number of 10 or more … | fixed in 1be05b7 (the same defect as F-13) |
| F-66 | Low | medium | no | data/API contract | src/results/state.ts:132 | format-unversioned: the lens names of the installed … | fixed in 1be05b7 |
| F-67 | Low | high | no | data/API contract | .specstral/architecture/review-results.md:87 | contract-undocumented: `result list` also refuses a … | fixed in the close commit |
| F-68 | Low | medium | no | data/API contract | src/commands/result.ts:152 | contract-undocumented: the contract calls an unknown … | fixed in the close commit |
| F-69 | Low | high | yes | data/API contract | src/cli.ts:30 | contract-undocumented: the usage text that the diff … | listed |
| F-70 | Medium | high | no | agent instructions | plugin/references/review-results.md:24 | prompt-contradiction: the fix agent's brief names only … | fixed in 1be05b7 |
| F-71 | Medium | high | no | agent instructions | plugin/references/result-add.md:16 | prompt-ambiguity: no text of the saved-result flow … | fixed in 1be05b7 |
| F-72 | Medium | high | no | agent instructions | plugin/references/review-results.md:13 | prompt-contradiction: a `uat` fix review must answer … | fixed in 1be05b7 (the same defect as F-01) |
| F-73 | Medium | high | no | agent instructions | plugin/references/review-results.md:25 | prompt-ambiguity: after a stop between a fix … | fixed in 1be05b7 |
| F-74 | Medium | medium | no | agent instructions | plugin/references/review-results.md:16 | prompt-ambiguity: the list contract has no list … | fixed in 1be05b7 |
| F-75 | Medium | medium | no | agent instructions | plugin/references/review-results.md:19 | prompt-ambiguity: the `again:` rule covers two row … | rejected: `<rejected>` holds the listed and accepted ones, and an open finding needs no new vote (plugin/references/review.md:57, D-05) |
| F-76 | Medium | medium | no | agent instructions | plugin/references/review-results.md:11 | prompt-ambiguity: a later session does not know … | fixed in 1be05b7 |
| F-77 | Medium | medium | no | agent instructions | plugin/references/review-results.md:16 | prompt-ambiguity: no line says what to do with a … | rejected: the `Next:` line of each refusal names the repair, and a run of it saved the text (src/results/folder.ts:38, src/results/state.ts:210) |
| F-78 | Low | medium | no | agent instructions | plugin/references/review-results.md:24 | prompt-ambiguity: the brief must name vote files, … | fixed in 1be05b7 |
| F-79 | Low | medium | no | agent instructions | plugin/references/review-results.md:7 | prompt-contradiction: the goal and its failure mode … | fixed in 1be05b7 |
| F-80 | Low | medium | no | documentation quality | README.md:200 | doc-missing: "After a rotate row" does not … | fixed in 1be05b7 |
| F-81 | Low | high | no | documentation quality | docs/commands.md:60 | doc-wrong: The sentence promises that no … | fixed in 1be05b7 |
| F-82 | Low | medium | no | documentation quality | README.md:211 | doc-wrong: The README says the folder holds … | fixed in 1be05b7 |
| F-83 | Low | high | no | documentation quality | .specstral/architecture/review-results.md:87 | doc-wrong: The contract names only `add` as … | fixed in the close commit (the same defect as F-67) |
| F-84 | Low | high | no | documentation quality | .specstral/architecture/review-results.md:13 | doc-wrong: The doc calls an unknown … | fixed in the close commit (the same defect as F-68) |
| F-85 | Medium | high | no | spec/intent | src/results/rows.ts:23 | ac-not-met: when a folder on the way to … | fixed in 1be05b7 |
| F-86 | Medium | high | no | correctness | evals/review-docs-strict/case.yaml:36 | regression: the grader `claim-verifier` … | fixed in add98dd |
| F-87 | Medium | high | no | correctness | evals/review-panel/case.yaml:90 | wrong-result: `fix-brief-no-full-text` passes … | fixed in add98dd |
| F-88 | Low | medium | no | correctness | evals/review-panel/case.yaml:56 | wrong-result: the grader fails a run in which … | fixed in add98dd |
| F-89 | Low | medium | no | correctness | evals/review-result-resume/case.yaml:31 | wrong-result: the grader fails when the … | fixed in add98dd |
| F-90 | Low | medium | no | correctness | plugin/agents/implementer.md:15 | regression: the implementer's own file still … | fixed in 1be05b7 |
| F-91 | Low | high | no | correctness | .specstral/architecture/workspace.md:35 | wrong-result: the contract lists every verb … | fixed in the close commit |
| F-92 | Medium | high | no | security | src/results/rows.ts:23 | insecure-default: when a merged branch tracks a … | fixed in 1be05b7 (the same defect as F-85) |
| F-93 | Medium | high | no | test quality | .specstral/architecture/review.md:35 | missing-ac-test: no eval checks what the session … | rejected: AC-04 is at the level of the command and tested (test/result-again.test.ts:54) |
| F-94 | Low | medium | no | test quality | .specstral/architecture/prompt-rules.md:55 | missing-ac-test: no eval has an agent that ends … | listed (+1 more Low) |
| F-95 | Medium | high | no | test quality | .specstral/architecture/secrets.md:23 | missing-ac-test: no test refuses a finding that … | fixed in add98dd |
| F-96 | Medium | high | no | test quality | .specstral/architecture/secrets.md:20 | missing-ac-test: the redaction test puts no … | fixed in add98dd |
| F-97 | Medium | high | no | test quality | .specstral/architecture/cli.md:45 | missing-ac-test: no test shows that `check` gives … | fixed in add98dd |
| F-98 | Medium | medium | no | test quality | .specstral/architecture/review.md:32 | missing-ac-test: no test or eval has a finding … | fixed in 1be05b7 |
| F-99 | Medium | medium | no | test quality | .specstral/architecture/adhoc-review.md:46 | missing-ac-test: this unit moved the quote check … | rejected: out of scope of M-048, whose text moved with no change (spec.md `## Out of scope`) |
| F-100 | Low | medium | no | test quality | .specstral/architecture/review.md:30 | missing-ac-test: no eval checks the saved results … | fixed in add98dd |
| F-101 | Low | medium | no | test quality | .specstral/architecture/work-units.md:78 | missing-ac-test: no test runs `result add` while … | fixed in add98dd |
| F-102 | Medium | medium | no | data/API contract | src/results/state.ts:210 | contract-undocumented: the `Next:` text for a damaged … | fixed in 1be05b7 |
| F-103 | Medium | medium | no | data/API contract | plugin/references/review-results.md:25 | migration-missing: a handoff file that holds the … | listed: no reproduction (the eval review-lean-verifier, whose handoff file holds the text of a reviewer, scored 1.00) |
| F-104 | Low | high | no | data/API contract | plugin/agents/implementer.md:15 | contract-undocumented: the brief contract of the … | fixed in 1be05b7 (the same defect as F-90) |
| F-105 | Low | high | no | data/API contract | plugin/references/review.md:103 | contract-undocumented: the new flow writes rows with an … | fixed in 1be05b7 |
| F-106 | Low | high | no | data/API contract | plugin/references/writers.md:27 | contract-undocumented: the shipped who-writes-what list … | fixed in 1be05b7 |
| F-107 | Low | low | no | data/API contract | plugin/references/review-results.md:22 | contract-undocumented: no plugin file gives the field … | fixed in 1be05b7 |
| F-108 | Medium | high | no | agent instructions | src/commands/result.ts:185 | prompt-contradiction: when no agent of a step could … | fixed in 1be05b7 |
| F-109 | Medium | high | no | agent instructions | src/commands/result.ts:61 | unsafe-instruction: when the refused citation is on … | fixed in 1be05b7 |
| F-110 | Medium | high | no | agent instructions | src/results/state.ts:210 | unsafe-instruction: `result add` gives the repair … | fixed in 1be05b7 (the same defect as F-102) |
| F-111 | Low | medium | no | agent instructions | src/results/folder.ts:38 | unsafe-instruction: the refusal for a symlink tells … | fixed in 1be05b7 |
| F-112 | Low | medium | no | agent instructions | src/commands/result.ts:41 | unsafe-instruction: the `unknown-unit` refusal tells … | fixed in 1be05b7 |
| F-113 | Low | low | no | agent instructions | src/results/folder.ts:111 | unsafe-instruction: the lock refusal asks an agent … | fixed in 1be05b7 |
| F-114 | Low | medium | no | agent instructions | src/commands/result.ts:59 | prompt-ambiguity: for … | fixed in 1be05b7 |
| F-115 | Low | high | no | agent instructions | .specstral/architecture/review.md:36 | prompt-contradiction: this contract line still says … | fixed in the close commit |
| F-116 | Low | high | no | documentation quality | docs/commands.md:60 | doc-missing: no user doc says that a symlink … | fixed in 1be05b7 |
| F-117 | Low | high | no | documentation quality | docs/commands.md:60 | doc-missing: the paragraph leaves out that … | fixed in 1be05b7 |
| F-118 | Low | high | no | documentation quality | evals/review-panel/case.yaml:86 | doc-wrong: the comment says that the grader … | fixed in add98dd (the same defect as F-87) |
| F-119 | Low | high | no | documentation quality | evals/review-result-resume/case.yaml:24 | doc-wrong: the comment limits the grader to … | fixed in add98dd |
| F-120 | Low | high | no | documentation quality | test/review-result-graders.test.ts:11 | doc-wrong: the header says that the … | fixed in add98dd |
| F-121 | Low | high | no | documentation quality | test/helpers.ts:618 | doc-wrong: the comment says that the helper … | fixed in add98dd |
| F-122 | Low | high | no | documentation quality | test/result-add-save.test.ts:8 | doc-wrong: the header points to a section … | fixed in add98dd |
| F-123 | Medium | high | no | security | src/results/folder.ts:70 | unsafe-deserialization: a submodule at … | fixed in 3e900ac (red: 2 failing: result list prints the planted vote) |
| F-124 | Medium | high | no | security | src/results/redact.ts:18 | sensitive-data-exposure: common forms of a hardcoded … | fixed in 3e900ac (red: 7 failing: the value is in F-01.md) |
| F-125 | Medium | high | no | test quality | evals/review-panel/case.yaml:91 | wrong-result: `fix-brief-no-full-text` fails a … | fixed in d9b5975 (red: 5 failing: a correct brief is red) |
| F-126 | Medium | high | no | agent instructions | plugin/references/review-results.md:20 | prompt-contradiction: another defect behind an … | fixed in 3e900ac and ba136e8 |
| F-127 | Medium | high | yes | security | src/baseline/state.ts:245 | unsafe-deserialization: a baseline review trusts a … | listed, B-370 |
| F-128 | Medium | high | no | correctness | src/results/redact.ts:48 | regression: when a cited quote ends with … | blocker |
| F-129 | Medium | high | no | correctness | src/results/redact.ts:55 | regression: a file:line in backticks or … | blocker |

## Prompt cuts

What left the prompts, and where each rule stands now: [the end of report-findings-2.md](report-findings-2.md). The first review showed two rules that got lost (F-70, F-71); fix round 1 brought them back.

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-10 | The output, the refusal lines, and the files of `specstral result` are fixed in the new `architecture/review-results.md`, before the AC tests | The tests and the code need one exact contract, and `cli.md` is far over its size cap | Put the detail in `cli.md`; let the tests set the format |
| D-11 | A second result of the same reviewer in a step is saved too, and a second vote of the same method is refused | The extra reviewer of unread files has the same lens set, and repeated findings keep their numbers; a panel counts each method once | Refuse both, or replace the first one |
| D-12 | The eval runs of this build have a limit of $120: first the 7 cases of AC-10 to AC-12, then about 20 other review cases, and the core cases; the other reached cases run before the release | The change reaches 219 cases with a recorded cost of $234 for one run (the choice of the user) | $60, with little left for new runs; $270, every reached case once |
| D-18 | A finding with a wrong line only in its rationale stays (F-15 and F-76 of the first review) | The approved D-09 says so, and both were confirmed; the released version that ran this review would reject them | Reject both by the rule of version 0.31.0 |
| D-19 | Findings about the same defect in other words got one verifier for the group (12 groups) | A second vote on the same defect costs a run and adds nothing | One verifier per finding |
| D-20 | The rules for a returned full text and for a rerun after a stop move into a new part, `review-resume.md` | Older AC tests keep the load of `quick` below 23,283 tokens, and it has 23,252; most reviews need neither rule | Change these older AC tests; cut other rules of the review |
| D-21 | In a `uat` fix review, the issues get the names `issue-1`, `issue-2` in `--checks` and in the answers | An issue of the user has no `F-##`, and its answer had no place in the saved form (F-01) | A free text line, which the list could not match to an issue |

## Evals and manual check

51 cases at ba136e8, each at 0.91 or more, and the manual check passed; $115.89 of $120. The runs, the failed graders, and what the manual check did: [the end of report-findings-2.md](report-findings-2.md).

## Not added

- The rule that a blocker needs a row (`src/commands/check.ts`) still takes the start of an HTML comment inside a row for a comment: a clear error with an unusual trigger, and an old problem.
- `scripts/eval-reach.ts` does not count the verb `backlog` in a trace: a dev script, and the rules of the hub map cover its cases.
- An eval for an agent that ends with no result at all (F-94): no known failure.

## Learnings

- A brief that asks an agent to "look for more forms yourself" made fix round 2 too wide, and its new forms caused both open blockers. A fix brief names the forms, and leaves others to a later unit.
- Sessions often open all finding files of a step after `result list`, so the saved context is smaller than possible. The measurement of I-010 after M-052 will show how much.
