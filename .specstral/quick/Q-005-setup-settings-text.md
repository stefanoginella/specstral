---
id: Q-005
title: setup takes settings text on a rerun
type: feature
rigor: strict
status: building
spec_hash: 25ca06e80c1991c2d8a0ebd8cdbabdd9e3ea448105fa7f5fb80b0bffdc9f71fa
ac_test_commits:
  - 0eb9bc7e34e6b062b6abbe8040816d3fb9097813 25ca06e80c19
---

## Spec

A user who wants to change one setting today reruns `/specstral:setup` and gets the whole interview again, and setup takes no argument, so `/specstral:setup set default_rigor to strict` has no rule; `default_rigor` and `agents` take a default and are never shown, so the user does not know they can change them ([R-006](../research/R-006-feedback-triage-2026-11.md) `### setup: deep and quick modes`). Setup stays one batch with defaults (no separate deep mode): a rerun takes settings text (the command's argument, a key and value or a plain sentence) and changes only what it names, and batch 1 shows the defaulted settings with their values and how to change them. The repairs of each rerun (the `AGENTS.md` block, the hook copy, the doc fates, the line fixes) still run, and ask only when they find something. Rigor `strict`: the settings argument is a new option that the user chose to keep a quick.

### Acceptance criteria

- AC-01: A setup rerun changes only the settings that its text names, keeps every other `config.yaml` value, still runs its repairs, and asks no batch-1 question, when the text names each setting and value clearly.
- AC-02: A setup rerun asks one question that shows its reading of the text, or the text's value next to the code fact, and changes no setting before the answer, when the text is unclear or contradicts a fact from the code.
- AC-03: Batch 1 shows `default_rigor` and the `agents` roles as one optional item, with their values and how to change them, when setup asks batch 1 on a first run or a rerun.

## Route

quick

## Checklist

- [x] AC-01: a rerun with clear settings text changes only the named settings, runs the repairs, and asks no batch-1 question (9b1475f, dc51d60)
- [x] AC-02: a rerun with unclear or contradicting text asks one question and changes nothing before the answer (the settings-text rule of 9b1475f)
- [x] AC-03: batch 1 shows default_rigor and the agents roles as one optional item (55885f3, 257a9dc)
- [ ] review
- [ ] verify

## AC tests

- 0eb9bc7: node scripts/eval-suite.ts --out evals/results/q005-red --cap 10 --runs 1 --lanes 4 setup-settings-text setup-settings-conflict setup-settings-unclear setup-settings-shown setup-settings-shown-rerun → 2 below 1.00: setup-settings-shown 0.50 and setup-settings-shown-rerun 0.50 (batch 1 has no item that shows default_rigor and the agents roles); green: setup-settings-text (AC-01), setup-settings-conflict and setup-settings-unclear (AC-02): the current skill already reads the text as a focus and asks on a contradiction; they guard the new rule ($2.51)

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | The settings text may change each `config.yaml` value and the branch-protection choice | The user's answer; these are all the choices setup makes | `config.yaml` values only |
| D-02 | On a first run, the text answers the batch-1 choices it names, and batch 1 asks only the rest | The user's answer; one rule for both runs | A first run ignores the text |
| D-03 | The batch-1 item takes a free-text reply that changes a defaulted setting in the same batch, and also names the rerun form | The user's answer; no rerun for a change decided on the spot | The item names only the rerun form |
| D-04 | The settings-text rule lives in the setup skill and the spec (`setup-and-plan.md` `## setup`); `start.md` and `commands.md` keep their argument rule | The user's answer: only setup takes settings text, and a `start.md` change reaches every eval case | Also name it in `start.md` (a full smoke run) |
| D-05 | Eval cost cap of this quick: $50 | The user's answer (`testing.md` `## Rules`) | $25; $120 |
| D-06 | AC-02 is built by the AC-01 implementer, in the same settings-text rule (9b1475f); no second implementer | One sentence holds both the clear and the unclear case | A second implementer for one clause |
| D-07 | A rerun with settings text still asks for a batch-1 value that the config lacks, as a repair | The old rerun rule asked it; a missing value is a found problem, like the other repairs | Fill it with the default without a question |
