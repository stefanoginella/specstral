---
id: Q-014
title: recommendations reply line
type: feature
rigor: lean
status: building
spec_hash: e635defce930970ff33349e4b4bf95124b55a736de96dcc8f96cdf6099c3f1c5
ac_test_commits:
  - 4230ddec91da818881ab617201b7b4edced46258 e635defce930
---

## Spec

The reply line of a batch offers "use your recommendations for the rest", but it never says what "the rest" covers: the questions of this batch only, or the later batches too. Users read it both ways, and sessions shorten it to "use your recommendations". The line also comes with gate and `setup` batches, where no interview exists for it to end. The interview batches say what the phrase does, in one wording, and the other batches do not offer it.

### Acceptance criteria

- AC-01: The last line of an interview batch written as text offers "use your recommendations for the rest" and says that it takes the recommended choice of each question still unanswered, in that batch and in the later batches, and ends the interview, when a `plan`, `define`, or `quick` batch goes as text.
- AC-02: The first interview batch asked through the ask tool says the same in its question text, when the interview starts with an ask-tool batch.
- AC-03: The last line of a gate question or a `setup` batch written as text does not offer "use your recommendations for the rest", when that question or batch goes as text.

## Route

quick

## Checklist

- [x] AC-01: a text interview batch says what the phrase covers
- [x] AC-02: the first ask-tool batch says the same
- [x] AC-03: gate and setup text batches do not offer the phrase
- [ ] review
- [ ] verify

## AC tests

- 4230dde: eval-suite (q014-red) → 3 graders red: rest-meaning-text (define-long-batch: the reply line offers the phrase with no scope), rest-meaning-ask (define-interview: batch 1 never names the phrase), setup-text-no-rest (setup-brownfield-docs: the setup text batch offers the phrase); gate-text-no-rest green: the gate-1 text of that run already left the phrase out

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | Gate and `setup` text batches do not offer the phrase. | A gate acts only on a yes, and `setup` has no interview for the phrase to end (the user agreed in the session). | Keep the phrase on every text batch, with its meaning. |
