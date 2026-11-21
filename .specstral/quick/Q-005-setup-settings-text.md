---
id: Q-005
title: setup takes settings text on a rerun
type: feature
rigor: strict
status: building
spec_hash: cfd0c4ac5dceb761dafe0c0506920eba6e4b3836cd26fd3bd8ce8aa685d279d4
ac_test_commits:
  - 0eb9bc7e34e6b062b6abbe8040816d3fb9097813 25ca06e80c19
  - 072fc7b4bbc5d38ad926ec4c99477f0445e9fad9 cfd0c4ac5dce
---

## Spec

A user who wants to change one setting today reruns `/specstral:setup` and gets the whole interview again, and setup takes no argument, so `/specstral:setup set default_rigor to strict` has no rule; `default_rigor` and `agents` take a default and are never shown, so the user does not know they can change them ([R-006](../research/R-006-feedback-triage-2026-11.md) `### setup: deep and quick modes`). Setup stays one batch with defaults (no separate deep mode): a rerun takes settings text (the command's argument, a key and value or a plain sentence) and changes only what it names, and batch 1 shows the defaulted settings with their values and how to change them. The repairs of each rerun (the `AGENTS.md` block, the hook copy, the doc fates, the line fixes) still run, and ask only when they find something. Rigor `strict`: the settings argument is a new option that the user chose to keep a quick.

### Acceptance criteria

- AC-01: A setup rerun changes only the settings that its text names, keeps every other `config.yaml` value, still runs its repairs, and asks no batch-1 question, when the text names each setting and value clearly.
- AC-02: A setup rerun asks one question that shows its reading of the text, or the text's value next to the code fact, and changes no setting before the answer, when the text is unclear or contradicts a fact from the code.
- AC-03: Batch 1 shows `default_rigor` and the `agents` roles as one optional item, with their values and how to change them, when setup asks batch 1 on a first run or a rerun.

### Amendments

- D-08: The AC-02 and AC-03 eval cases cover more of their ACs (F-11 to F-14): the AC-03 rerun case starts from non-template values, the AC-02 cases guard every setting change by Edit, Write, and Bash, and a new case checks AC-03 on a brownfield batch 1.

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
- 072fc7b: node scripts/eval-suite.ts --out evals/results/q005-red2 --cap 5 --runs 1 --lanes 4 setup-settings-shown-rerun setup-settings-unclear setup-settings-conflict setup-settings-shown-brownfield → green: the built skill already shows the current defaulted settings as their own item on a rerun and in a brownfield text batch 1, and changes no setting before the answer; the D-08 graders guard it ($1.93)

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
| D-09 | A rerun with settings text asks a `config.yaml` value that the config lacks in the repairs question, never in batch 1; the branch-protection choice is never a missing value (replaces Q-005.D-07) | The user's answer at gate 3 (F-07): it keeps AC-01, and a found problem is asked like the other repairs | Write the template default without a question; amend AC-01 |
| D-10 | A missing value in the batch-2 question has no keep option: it gets its proposed value, unless the answer names another | A keep answer would leave the config incomplete, and `specstral check` needs each value | A keep option that leaves it missing |
