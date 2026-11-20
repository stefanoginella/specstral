---
id: Q-005
title: setup takes settings text on a rerun
type: feature
rigor: strict
status: defined
spec_hash: 25ca06e80c1991c2d8a0ebd8cdbabdd9e3ea448105fa7f5fb80b0bffdc9f71fa
---

## Spec

A user who wants to change one setting today reruns `/specstral:setup` and gets the whole interview again, and setup takes no argument, so `/specstral:setup set default_rigor to strict` has no rule; `default_rigor` and `agents` take a default and are never shown, so the user does not know they can change them ([R-006](../research/R-006-feedback-triage-2026-11.md) `### setup: deep and quick modes`). Setup stays one batch with defaults (no separate deep mode): a rerun takes settings text (the command's argument, a key and value or a plain sentence) and changes only what it names, and batch 1 shows the defaulted settings with their values and how to change them. The repairs of each rerun (the `AGENTS.md` block, the hook copy, the doc fates, the line fixes) still run, and ask only when they find something. Rigor `strict`: the settings argument is a new option that the user chose to keep a quick.

### Acceptance criteria

- AC-01: A setup rerun changes only the settings that its text names, keeps every other `config.yaml` value, still runs its repairs, and asks no batch-1 question, when the text names each setting and value clearly.
- AC-02: A setup rerun asks one question that shows its reading of the text, or the text's value next to the code fact, and changes no setting before the answer, when the text is unclear or contradicts a fact from the code.
- AC-03: Batch 1 shows `default_rigor` and the `agents` roles as one optional item, with their values and how to change them, when setup asks batch 1 on a first run or a rerun.

## Route

quick

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | The settings text may change each `config.yaml` value and the branch-protection choice | The user's answer; these are all the choices setup makes | `config.yaml` values only |
| D-02 | On a first run, the text answers the batch-1 choices it names, and batch 1 asks only the rest | The user's answer; one rule for both runs | A first run ignores the text |
| D-03 | The batch-1 item takes a free-text reply that changes a defaulted setting in the same batch, and also names the rerun form | The user's answer; no rerun for a change decided on the spot | The item names only the rerun form |
