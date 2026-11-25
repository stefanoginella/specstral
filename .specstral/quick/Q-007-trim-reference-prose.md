---
id: Q-007
title: trim reference prose
type: guard
rigor: lean
status: defined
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
