---
id: Q-045
title: simpler plan row questions
type: feature
rigor: lean
status: released
spec_hash: ddab3ff11146b2d4d68b2797c631b065a235810c1ff61b7ca933bce16f3586df
ac_test_commits:
  - 393777e76f27fa28f4b59307da815973d8e1036c 24273ed5d011
  - 0750aab855d712c5127d04648da25b7f86703428 ddab3ff11146
changelog:
  - "Changed: `/specstral:plan` asks about every matching or due roadmap row in its first batch of questions, each with a recommended choice, also when there are more than 4 rows."
---

## Spec

`/specstral:plan` asks which matching rows of `roadmap.md` the initiative takes. Fixed rules set the type of each question, their order, what happens past 4 questions, and the letter layout. They cost about 2,100 tokens in every run, and with more than 4 row questions they move the rest to batch 2, against the spec, which says batch 1. One rule replaces them: the first batch names each matching row with its text, recommends a choice, and lets the user choose. What a taken row changes in `roadmap.md` stays as it is, and so do the rows that are taken with no question (the input names them, or `plan` runs with no input). The quick takes B-337 and B-210.

### Acceptance criteria

- AC-01: The first batch of `/specstral:plan` names each roadmap row that matches the idea or is due, with its text and a recommended choice, and lets the user choose for each one, when there are more than 4 such rows; no later batch asks about them.
- AC-02: The initiative takes only the rows that the user chose, and the plan commit removes these rows and keeps the others, when the user takes some of more than 4 such rows and leaves the rest.
- AC-03: The roadmap rules that only `plan` loads take at most 1,500 tokens in every run (about 2,100 before), when the budget check counts them.

### Amendments

- D-03: The AC-03 test counts only the roadmap files that `plan` loads and no other command loads, without the growth of shared files (F-01). The acceptance criteria do not change.

## Route

quick

## Checklist

- [x] AC-01: the first batch names every matching or due row, with a recommended choice for each
- [x] AC-02: the plan takes only the chosen rows, and the others stay
- [x] AC-03: the plan-only roadmap rules take at most 1,500 tokens
- [x] review: lean, the combined, agent instructions, and documentation quality lenses; 13 findings, 12 fixed (F-01 with the approved D-03), F-13 listed; two re-reviews closed every fix and found nothing new
- [x] verify: `npm run check:static` and the full test suite pass at a91b212 (1,514 tests); CI green on PR #68 at a91b212; `specstral check Q-045` 0 errors; no `src/` or version change, so no bundle commit; evals $29.05 of the $35 cap: red $1.30 (q045-red), green $7.30 (q045-green), fix round $1.71 (q045-fix1), all 27 reached cases $17.42 (q045-smoke), F-14 $1.32 (q045-fix2); q045-smoke: each case at 0.88 or more, 21 at 1.00; one failed grader was a real problem (F-14), and the others reject correct runs: B-201 (`plan-row-later`, `plan-row-next`, `plan-replan-due-rows`), B-320 (`offers-keep-no-due`), B-329 (`text-names-row-taken`), B-211 and B-297 (`removed-after-commit`); manual check ($1.15): `claude -p` running `plan` on a fresh sample with 7 rows in a `mktemp -d` folder with this repo's `plugin/`: the first batch showed each row with its text, lettered choices, and a recommendation, and after a mixed answer the plan commit removed only the two chosen rows

## AC tests

- 393777e: node --test test/plan-roadmap-budget.test.ts, and node scripts/eval-suite.ts --out eval-results/q045-red --cap 4 --runs 1 plan-row-many → AC-03 red: the plan-only rules take about 2,105 tokens; AC-01 red (case 0.70, 4 graders): 2 of the 7 rows are asked in batch 2; AC-02 green: the plan already applies a mixed choice, so its graders guard the behavior and prove no new one ($1.30)
- 0750aab: node --test test/plan-roadmap-budget.test.ts → green: the rules are already under 1,500 tokens (D-03); on the rules before the build, the new test fails at about 2,105 tokens

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | Medium | high | no | test quality | test/plan-roadmap-budget.test.ts:31 | internals-test: the AC-03 test also counts later growth of roadmap lines in 5 shared files, so an unrelated change there fails it | fixed in 0750aab (D-03) |
| F-02 | Medium | high | no | agent instructions | plugin/references/roadmap-match-plan.md:7 | prompt-contradiction: "every row choice is in the first batch" forbids the later question on rows due at a milestone that the user drops, and the match question when batch 1 asks for the idea; also in the spec line (all 3 reviewers) | fixed in 35540b7, the spec line in the close commit |
| F-03 | Medium | high | no | agent instructions | plugin/references/roadmap-match-plan.md:14 | prompt-ambiguity: a `Quick:` row that the input names is taken by line 9, and asked with leave recommended by line 14 | fixed in 35540b7 |
| F-04 | Medium | medium | no | agent instructions | plugin/references/roadmap-match-plan.md:7 | prompt-ambiguity: with no way to ask, choices can come without letters, because `interview.md` asks for answers in words (`plan-row-no-ask` 0.75 before the letter clause, 0.88 after it) | fixed in 35540b7 |
| F-05 | Low | medium | no | agent instructions | plugin/references/roadmap-match-plan.md:9 | prompt-contradiction: the rule on a named row does not point to its limit while an initiative is in flight | fixed in 35540b7 |
| F-06 | Low | medium | no | agent instructions | plugin/references/roadmap-match-plan.md:7 | prompt-ambiguity: "a choice for each" can mean each backlog row inside a matching row | fixed in 35540b7 |
| F-07 | Low | medium | no | agent instructions | plugin/references/roadmap-match-plan.md:12 | prompt-ambiguity: a matching initiative row that is asked shows no gone ID, and does not say that rows can be left out | fixed in 35540b7 |
| F-08 | Low | low | no | agent instructions | plugin/references/roadmap-match-plan.md:7 | prompt-ambiguity: joined due rows can lose the reject choice | fixed in 35540b7 |
| F-09 | Low | low | no | correctness | plugin/references/roadmap-match-plan.md:12 | regression: a long list of taken rows no longer counts for the long-question rule (also the agent instructions lens) | fixed in 35540b7 |
| F-10 | Low | high | no | documentation quality | docs/commands.md:18 | doc-wrong: rows due at a dropped milestone are "asked after the drop", also when the input drops it | fixed in 35540b7 |
| F-11 | Low | high | no | documentation quality | docs/commands.md:18 | doc-wrong: a matching `Quick:` row whose IDs the plan all takes gets no choice | fixed in 35540b7 |
| F-12 | Low | medium | yes | documentation quality | docs/commands.md:18 | doc-wrong: a named row is not taken without a question while an initiative is in flight; also in the spec line | fixed in 35540b7, the spec line in the close commit |
| F-13 | Low | medium | no | test quality | evals/plan-row-many/case.yaml:58 | missing-ac-test: a run with one missing recommendation still scores 0.81; the failed grader shows in the summary | listed |
| F-14 | Medium | high | no | eval | plugin/references/roadmap-match-plan.md:17 | regression: keep was recommended for a due row that fits the active initiative, because the short text said "fits the idea" (`plan-due-rows` 0.95) | fixed in a91b212 (`plan-due-rows` 1.00 in 3 runs) |

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | A matching `Quick:` row is still offered with leave recommended | The user chose it in M-031 D-05: the row is queued as quick work | The session picks the recommendation for each `Quick:` row |
| D-02 | All row choices come in the first batch, joined in fewer questions when they are more than 4 | It is what the spec already says (M-031.AC-05), and the user sets the scope before the other questions | Accept that the rest waits for batch 2 |

## Learnings

- A cut of prompt text can lose one word that carried a rule: "fits the initiative idea" became "fits the idea", and only an eval run showed it. After a cut, compare each condition word with the old text.
- The eval driver splits the money left under `--cap` over the runs. With a cap close to the cost of a run, the `llm` graders are skipped and count as failed.
- The `plan` load is 14,198 of 14,200 tokens: the next rule there needs a cut first.
