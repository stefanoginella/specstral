---
id: Q-045
title: simpler plan row questions
type: feature
rigor: lean
status: defined
spec_hash: 24273ed5d01109be44bf08fe7dbd2dac83ec96e413a18f4d04a6fc28179058ad
---

## Spec

`/specstral:plan` asks which matching rows of `roadmap.md` the initiative takes. Fixed rules set the type of each question, their order, what happens past 4 questions, and the letter layout. They cost about 2,100 tokens in every run, and with more than 4 row questions they move the rest to batch 2, against the spec, which says batch 1. One rule replaces them: the first batch names each matching row with its text, recommends a choice, and lets the user choose. What a taken row changes in `roadmap.md` stays as it is, and so do the rows that are taken with no question (the input names them, or `plan` runs with no input). The quick takes B-337 and B-210.

### Acceptance criteria

- AC-01: The first batch of `/specstral:plan` names each roadmap row that matches the idea or is due, with its text and a recommended choice, and lets the user choose for each one, when there are more than 4 such rows; no later batch asks about them.
- AC-02: The initiative takes only the rows that the user chose, and the plan commit removes these rows and keeps the others, when the user takes some of more than 4 such rows and leaves the rest.
- AC-03: The roadmap rules that only `plan` loads take at most 1,500 tokens in every run (about 2,100 before), when the budget check counts them.

## Route

quick

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | A matching `Quick:` row is still offered with leave recommended | The user chose it in M-031 D-05: the row is queued as quick work | The session picks the recommendation for each `Quick:` row |
| D-02 | All row choices come in the first batch, joined in fewer questions when they are more than 4 | It is what the spec already says (M-031.AC-05), and the user sets the scope before the other questions | Accept that the rest waits for batch 2 |
