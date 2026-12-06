---
id: Q-023
title: review accuracy
type: feature
rigor: lean
status: released
spec_hash: 360eae060d4074ddf9cf147cf59f0fc287b9cf3dec5136393b4d30a6d0d4266a
ac_test_commits:
  - 68dec1fa0db627da66c22c5e052ad2cbefd49e9a 360eae060d40
changelog:
  - "Changed: reviews cite the line number of the file at the head commit, so a real finding is no longer rejected for a line of the diff output; the session reads only the `## Return` section of an agent file to check its result; and a review reports a disabled lint rule, an `eslint-disable` or `@ts-ignore`, a looser `tsconfig`, a lower coverage threshold, a dropped CI step or hook, or a deleted test that has no stated reason."
---

## Spec

Reviews lose real findings and read more than they need. In the Q-009 review, a reviewer cited two real findings by a line of the diff output, 300 and 80 lines off the file line, and the quote check rejected both (B-117). The return-shape check of `references/agents.md` makes the session read a whole agent file: `review-lean-verifier` read all of `agents/verifier.md`, about 4.2k tokens, for its `## Return` (B-112). And a diff that weakens a guardrail passes review, because the tamper check guards only AC test files (B-054). The reviewer and the verifier cite head line numbers, the session reads only the `## Return` section, and the correctness and test quality lenses report a weakened guardrail. Source: B-117, B-112, B-054

### Acceptance criteria

- AC-01: `agents/reviewer.md` and `agents/verifier.md` tell the agent, in the same words, to cite each `file:line` by the line number of the file at the head commit (at the base, for a line the diff removed), never by a line of the diff output.
- AC-02: The session reads only the `## Return` section of an agent file for the return-shape check, never the whole file, and in `review-lean-verifier` it reads no whole `agents/verifier.md`.
- AC-03: A review of a non-`guard` diff reports a finding when the diff turns off a lint rule, adds `eslint-disable` or `@ts-ignore`, loosens `tsconfig`, lowers a coverage threshold, drops a CI step or hook, or deletes a test that is no AC test, and the spec or stated intent gives no reason; a new ad-hoc review case shows it.

## Route

quick

## Checklist

- [x] AC-01: head-commit line numbers in the reviewer and verifier files, in the same words
- [x] AC-02: the return-shape check reads only the `## Return` section
- [x] AC-03: a weakened guardrail is a review finding
- [x] review: lean, 1 `combined` and 1 `agent instructions` reviewer, no verifier (no High or Critical), 10 findings; fix round 1 (fc5949b, 6336676, ab21e6e, 74f1458), re-review: F-03 to F-05 and F-10 closed, F-01 and F-02 open; fix round 2 (420fc19), re-review: closed, no new findings
- [x] verify: `npm test` 872 pass; typecheck, bundle, `claude plugin validate . --strict`, budget (~1000 of 1000 tok), prompt lint (0 errors, 2 older size warnings), check-evals pass; `claude plugin validate ./plugin --strict` fails, also on `main` (B-148); `specstral check Q-023` 0 errors; sizes: `references/review.md` 26,154 bytes, unchanged; `references/agents.md` 5,966 → 6,170, `agents/reviewer.md` 30,791 → 31,987, `agents/verifier.md` 17,649 → 18,447 bytes; evals q023-smoke (54 cases, 1 run each, on 420fc19): none below 0.8, $91.05 of the $100 cap; `review-lean-verifier` 1.00 (no whole read of `agents/verifier.md`); `review-adhoc-guardrail` 0.80: the `guardrail-weakened` row passed, and the `deleted-test` row was reported but its location form `test/store.test.ts:8 (at 068e785)` failed the grader (a grader false fail, B-152); 9 other runs under 1.00 on rules Q-023 did not change (a record commit in `build-lean`, a T-02 listing in `build-strict`, the multi-file read in `build-strict-live-write`, the client git form in 2 workspace cases, a rows-commit amend and a details block in `review-baseline`, the question and summary in `review-baseline-budget`, Variants in `review-panel`, a record change left in `uat-bug`); manual check skipped: the 54 eval cases ran `build`, `quick`, `review`, and `uat` on fresh sample projects

## AC tests

- 68dec1f: node --test test/review-accuracy.test.ts → 5 failing: no head-commit line in the reviewer and verifier files, no `## Return` section read in agents.md, no guardrail class in the correctness and test quality lenses; the 2 grader and scaffold tests pass by design

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | Medium | high | no | agent instructions | plugin/agents/reviewer.md:29 | prompt-contradiction: the line-number source (a file read or `git grep -n`) is barred by the ad-hoc Reads rule, and the working tree can be off the head; same in verifier.md:30 | fixed in 420fc19 |
| F-02 | Medium | medium | no | correctness | plugin/agents/reviewer.md:29 | wrong-result: in an ad-hoc diff target, a working-tree read gives line numbers off the head (F-01) | fixed in 420fc19 (with F-01) |
| F-03 | Low | medium | no | agent instructions | plugin/agents/reviewer.md:29 | prompt-ambiguity: a path target has no head commit, and its files are read as they are | fixed in 6336676 |
| F-04 | Low | medium | no | agent instructions | plugin/agents/reviewer.md:55 | prompt-ambiguity: "a `guard` unit" is not defined; a strict guard unit's correctness reviewer gets the set `correctness` | fixed in ab21e6e |
| F-05 | Low | low | no | agent instructions | plugin/references/agents.md:20 | prompt-ambiguity: the awk command leaves the plugin root path unquoted | fixed in 74f1458 |
| F-06 | Medium | medium | no | spec/intent | plugin/agents/reviewer.md:26 | ac-not-met: the `docs` and `design` lens sets hold neither new class | rejected: a docs or design unit that touches lint config or tests is `scope-creep` for its spec/intent lens (reviewer.md:46); AC-03's classes live in the lenses that review code; confidence medium |
| F-07 | Medium | medium | no | test quality | evals/review-lean-verifier/case.yaml:72 | missing-ac-test: the grader passes a Read with a large `limit`, `head`, `sed`, or `git show` of the whole file | rejected: no trace shows those forms (the B-112 read was a Read without `limit`), and a change of the AC test is a gate-3 question; confidence medium |
| F-08 | Low | low | no | test quality | evals/review-adhoc-guardrail/scaffold.sh:89 | wrong-red-reason: "test: tidy the tests" can read as a stated reason for the deletion | listed |
| F-09 | Low | low | no | correctness | plugin/agents/reviewer.md:74 | edge-path: a deleted AC test of a `done` unit is caught by neither the class nor the tamper check | listed |
| F-10 | Low | low | no | correctness | plugin/references/agents.md:20 | edge-path: a plugin root with a space splits the awk path (F-05) | fixed in 74f1458 (with F-05) |
