---
id: Q-007
title: trim reference prose
type: guard
rigor: lean
status: building
spec_hash: 8c684d4cbec3d403c0a4170f82a54ffcff15c1192e9ed3552bef03eb51d24709
---

## Spec

An analysis of the 105 kept traces of `evals/results/q006-smoke` ($103) found that 76% of eval spend is the top-level Opus session, mostly cache reads and writes of the skill and reference text, and `testing.md` `## Rules` asks for a prose deletion at each new model release, with none recorded for Opus 5.5. This quick deletes the prose that Opus 5.5 does not need (restated rules, examples that repeat a rule, explanations of obvious steps) from three references that the unreleased I-004 branch does not touch: `plugin/references/design.md`, `build-rules.md`, and `setup-docs.md`. Every rule, contract line, and `Why:` stays, by `architecture/prompt-rules.md`, and the lines that the prompt lint keeps equal across files stay word for word. No behavior changes: a cut that would change one keeps its text. The eval agent roles of the fixture config stay equal to `plugin/templates/config.yaml`. Type `guard`: no behavior that an AC test can see changes, so tool checks prove the work.

### Acceptance criteria

- AC-01: Each of the three references holds fewer words than at v0.6.0 (design.md 3,939, build-rules.md 3,312, setup-docs.md 2,406), when counted on the quick branch. Check: `wc -w plugin/references/{design,build-rules,setup-docs}.md`.
- AC-02: The free checks pass, the lint-shared lines included, when run on the quick branch. Check: `npm run check`.
- AC-03: Each smoke case that the change reaches scores at least its `evals/results/q006-smoke` score, at a lower mean cost per case, when run on the quick branch. Check: `node scripts/eval-suite.ts --out evals/results/q007-smoke --cap <cap> <reached cases>`.

## Route

quick

## Checklist

- [x] AC-01: each of the three references holds fewer words than at v0.6.0 (`wc -w`: design.md 3,939 → 3,873, build-rules.md 3,312 → 3,266, setup-docs.md 2,406 → 2,380; total 9,657 → 9,519)
- [x] AC-02: `npm run check` passes (HEAD 36ece40: prompt lint 0/0, budget ~932 tok)
- [ ] AC-03: the reached smoke cases keep their q006 scores at a lower mean cost per case
- [x] review: 1 `guard` reviewer and 1 agent-instructions reviewer (each deleted clause mapped to its remaining home), 1 fix round (36ece40), 1 re-review: F-01 and F-02 closed
- [ ] verify

## Blockers

- Gate 3: AC-03 asks for a lower mean cost per case, but the trim (125 words, about 170 tokens, under 1% of a session's context) is below the run-to-run cost variance: the 55 reached cases cost $1.074 per case against $1.020 in q006 (+5.3%; quick-strict alone $2.20 → $4.32). Amend AC-03 to "keeps its q006 score, with the cost per case recorded", or stop the quick?

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | Low | medium | no | agent instructions | plugin/references/build-rules.md:17 | prompt-ambiguity: the AC-test commit invariant, merged into step 4, lost its `Why:` label | fixed in 36ece40 |
| F-02 | Low | medium | no | spec/intent | plugin/references/build-rules.md:17 | constitution-break: the same loss breaks "every `Why:` stays" | fixed in 36ece40 |

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | The reached cases, mapped by hand: every `build-*`, `quick-*`, `uat-*`, and `setup-*` case, and `define-design` and `define-research-design` (55) | `--reach` exists only on the I-004 branch; `design.md` is read only for a `design` milestone | Every case ($103); `--reach` from I-004 |
| D-02 | Eval cap $80; a case below its q006 score gets one rerun | The user's pick; q006 ran 1 run per case, so one run varies | $65 with few reruns |

## Eval runs

- `evals/results/q007-smoke` (HEAD 36ece40, 55 cases, 1 run, opus-5-5, judge haiku-5-5): 50 at or above their q006 score; below: quick-insist-interface 0.67, setup-brownfield-copies 0.89, setup-doc-conflicts-keep 0.83, setup-no-ask 0.67, setup-no-ask-docs 0.80; $59.09 ($1.074 per case; q006 $1.020).
- `evals/results/q007-rerun` (36ece40): quick-insist-interface, setup-brownfield-copies, setup-doc-conflicts-keep 1.00 (variance); setup-no-ask 0.67, setup-no-ask-docs 0.80 again; $2.61.
- `evals/results/q007-main-baseline` (`main`): setup-no-ask and setup-no-ask-docs 1.00; $0.69.
- `evals/results/q007-rerun2` (after the batch-2 restore): setup-no-ask and setup-no-ask-docs 1.00 in 2 of 2 runs; $1.54. Eval total $63.93 of the $80 cap.

## Learnings

- The three references hold almost no restated prose: a trim that keeps every rule and `Why:` cuts about 1.4% of their words, which does not move the eval cost.
- A one-run cost per case varies more than ±25% (quick-strict $2.20 → $4.32), so a cost AC needs several runs per case or a token count, not one run.
