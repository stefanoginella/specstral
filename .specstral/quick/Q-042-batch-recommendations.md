---
id: Q-042
title: remove the recommendations phrase
type: feature
rigor: lean
status: defined
spec_hash: ba9513effc73bae88bd14a44d583075e33b8faaa70f27a2300b46f4ef1b2e00a
---

## Spec

An interview batch offers the phrase "use your recommendations for the rest". The phrase confuses: "the rest" also covers later batches that the user has not seen, and the long sentence of Q-014 did not solve that. The session understands the same wish in the user's own words, so no batch offers a phrase for it, and the prefix that marked such choices leaves too. The reply itself keeps working (M-010.AC-04 stays). The quick takes B-181: its cause, the sentence "The milestone split still comes." in a first-batch question of `plan`, leaves with the phrase.

### Acceptance criteria

- AC-01: No interview batch offers "use your recommendations" or another ready phrase that ends the interview, in its reply line or in a question, when a `plan`, `define`, or `quick` batch goes as text or through the ask tool (supersedes Q-014.AC-01) (supersedes Q-014.AC-02).
- AC-02: No `D-##` row starts its Why with `Recommended, not asked:`, and gate 1 shows the decisions that the user left to the session like each other decision, when the user leaves questions to the session in their own words.

## Route

quick

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | No phrase at all: the user says in their own words what the session may choose | The user's choice: a modern model does this when asked, and a phrase needs an explanation | "Use your recommendations" for the shown batch only |
| D-02 | The mark `Recommended, not asked:` leaves too | The user's choice: gate 1 already shows each decision | Keep the mark for questions that the user never saw |
| D-03 | The `plan` summary still names the choices that the user left to the session | `plan` has no gate 1, so its summary is the user's only view of them | Name none |
