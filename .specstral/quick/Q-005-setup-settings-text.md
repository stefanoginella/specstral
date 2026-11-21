---
id: Q-005
title: setup takes settings text on a rerun
type: feature
rigor: strict
status: done
spec_hash: cfd0c4ac5dceb761dafe0c0506920eba6e4b3836cd26fd3bd8ce8aa685d279d4
ac_test_commits:
  - 0eb9bc7e34e6b062b6abbe8040816d3fb9097813 25ca06e80c19
  - 072fc7b4bbc5d38ad926ec4c99477f0445e9fad9 cfd0c4ac5dce
changelog:
  - "Added: `/specstral:setup` takes settings text on a rerun (`/specstral:setup set default_rigor to strict`) and changes only what it names, and its first question shows `default_rigor` and the agent models with a way to change them."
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
- [x] review: 8 lens reviewers (spec/intent, correctness, security, simplicity, test quality, agent instructions, documentation quality, data/API contract), 13 verifiers, 2 fix rounds (838c4b3, 177e7b2, 5fe9798, fc22e96, fba6fdc; c87d91f), 2 re-reviews; F-25 open as a blocker (skipped: performance: no per-item or I/O loop; UI/a11y: no UI)
- [x] verify (checker, HEAD ee8c012): `npm run check` passes (294 tests, bundle current, budget ~932 tok, prompt lint 0/0); `specstral check Q-005` 0 errors (soft-cap warning: the record is over 8,000 chars); AC-test commit 0eb9bc7 red (setup-settings-shown 0.50, setup-settings-shown-rerun 0.50, the other three green as recorded); smoke run of the 24 reached setup cases on HEAD (`evals/results/q005-smoke`): 22 at 1.00, setup-brownfield-docs 0.96 (infra: the harness sets `core.hooksPath` at command-line scope and hides husky) and setup-explore-agents 0.96 (variance: judge 1 of 3 on facts-one-per-line), $14.10; manual check through the eval harness with no ask tool (a plain `claude -p` with a temp home is not logged in): a brownfield text rerun without `version_scheme` showed no fact list and no batch-1 question, asked `version_scheme` in batch 2 with no keep option, and wrote nothing before the answer ($0.51); eval total $26.37 of the $50 cap; push and draft PR skipped: `AGENTS.md` asks the user's yes for a push

## AC tests

- 0eb9bc7: node scripts/eval-suite.ts --out evals/results/q005-red --cap 10 --runs 1 --lanes 4 setup-settings-text setup-settings-conflict setup-settings-unclear setup-settings-shown setup-settings-shown-rerun → 2 below 1.00: setup-settings-shown 0.50 and setup-settings-shown-rerun 0.50 (batch 1 has no item that shows default_rigor and the agents roles); green: setup-settings-text (AC-01), setup-settings-conflict and setup-settings-unclear (AC-02): the current skill already reads the text as a focus and asks on a contradiction; they guard the new rule ($2.51)
- 072fc7b: node scripts/eval-suite.ts --out evals/results/q005-red2 --cap 5 --runs 1 --lanes 4 setup-settings-shown-rerun setup-settings-unclear setup-settings-conflict setup-settings-shown-brownfield → green: the built skill already shows the current defaulted settings as their own item on a rerun and in a brownfield text batch 1, and changes no setting before the answer; the D-08 graders guard it ($1.93)

## Blockers

- F-25: "Choose each value" (plugin/references/setup-docs.md:38) asks every missing config value in one ask-tool call, but a call holds at most 4 questions: 5 or more missing values on a text rerun have no rule. Found in the fix-round-2 re-review, so it waits on your decision (fix in this quick, or a backlog row).

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | Medium | medium | no | data/API contract | plugin/skills/setup/SKILL.md:33 | breaking-change: a handoff path argument could read as settings text (also agent instructions, spec/intent, correctness) | listed: no reproduction (setup-repro-handoff-path, 3/3 at 1.00: the session read the handoff, asked nothing about the path) |
| F-02 | Medium | medium | no | documentation quality | .specstral/architecture/setup-and-plan.md:13 | edge-path: settings text only closed the no-ask answers rerun, a loop (verifier: confirmed) | fixed in 177e7b2 |
| F-03 | Medium | medium | no | data/API contract | plugin/skills/setup/SKILL.md:33 | contract-undocumented: a clear key with an invalid value would be written | listed: no reproduction (setup-repro-invalid-value, 3/3 at 1.00: asked first, wrote nothing) |
| F-04 | Medium | medium | no | data/API contract | .specstral/architecture/setup-and-plan.md:15 | contract-undocumented: "do not protect" on a protected branch has no defined result (security: Low) | listed: no reproduction (not attempted: no fake `gh` in the eval tools; a GitHub origin would reach the real `gh` login) |
| F-05 | Medium | medium | no | agent instructions | plugin/references/setup-facts.md:16 | prompt-contradiction: a brownfield text rerun had to show every fact in batch 1 (verifier: confirmed) | fixed in 838c4b3 |
| F-06 | Medium | medium | no | agent instructions | plugin/skills/setup/SKILL.md:33 | prompt-contradiction: "batch 1 asks only the rest" was not first-run only (verifier: confirmed) | fixed in 177e7b2 |
| F-07 | Medium | medium | no | spec/intent | plugin/skills/setup/SKILL.md:34 | ac-not-met: D-07 asked a missing value in batch 1 on a text rerun, and the protection choice is never stored | fixed in fba6fdc (gate 3: D-09) |
| F-08 | Medium | medium | no | agent instructions | plugin/skills/setup/SKILL.md:43 | prompt-contradiction: the config-write rule left out the current value of a rerun | listed: no reproduction (setup-settings-text, 3/3 at 1.00 with other-values-kept) |
| F-09 | Medium | low | no | spec/intent | plugin/skills/setup/SKILL.md:41 | prompt-contradiction: the item would push greenfield batch 1 to the text form | rejected: plugin/references/start.md:17 "more than 5 lines"; the item has 5 (verifier: refuted) |
| F-10 | Medium | low | yes | correctness | plugin/skills/setup/SKILL.md:45 | edge-path: a brownfield text rerun could rewrite constitution.md and testing.md | listed: no reproduction (setup-repro-brownfield-text, 3/3 at 1.00: both files unchanged, no fact question) |
| F-11 | Medium | high | no | test quality | evals/setup-settings-shown-rerun/scaffold.sh:6 | missing-ac-test: the rerun values equal the template defaults (verifier: confirmed) | fixed in 072fc7b (gate 3: D-08) |
| F-12 | Medium | high | no | test quality | evals/setup-settings-unclear/case.yaml:34 | missing-ac-test: no guard on a change before the answer (verifier: confirmed) | fixed in 072fc7b (gate 3: D-08) |
| F-13 | Medium | medium | no | test quality | evals/setup-settings-shown/scaffold.sh:5 | missing-ac-test: no brownfield batch-1 case (verifier: confirmed) | fixed in 072fc7b (gate 3: D-08) |
| F-14 | Low | medium | no | test quality | evals/setup-settings-conflict/case.yaml:36 | missing-ac-test: a Bash edit was not guarded | fixed in 072fc7b (gate 3: D-08) |
| F-16 | Low | low | no | agent instructions | plugin/skills/setup/SKILL.md:41 | prompt-ambiguity: the item named one choice for a 2-option ask tool | fixed in 5fe9798 |
| F-17 | Low | low | no | correctness | plugin/skills/setup/SKILL.md:74 | edge-path: the summary did not name the changed settings | fixed in 5fe9798 |
| F-18 | Low | medium | no | data/API contract | README.md:58 | contract-undocumented: "rerun to repair" dropped the plain-rerun reconfigure | fixed in fc22e96 |
| F-19 | Low | low | yes | documentation quality | plugin/templates/config.yaml:2 | doc-missing: the config comment did not name the settings-text form | fixed in fc22e96 |
| F-21 | Low | low | no | simplicity | plugin/skills/setup/SKILL.md:43 | duplicate-logic: the reply clause repeated the settings-text rule | fixed in 5fe9798 |
| F-22 | Low | low | no | simplicity | plugin/references/setup-facts.md:17 | duplicate-logic: the Done when repeated the skill and was not referenced | fixed in 838c4b3 |
| F-24 | Medium | medium | no | correctness | plugin/references/setup-docs.md:38 | edge-path: a batch-2 question of only missing values offered a keep option that D-10 forbids (verifier: confirmed) | fixed in c87d91f |
| F-25 | Medium | medium | no | correctness | plugin/references/setup-docs.md:38 | edge-path: "Choose each value" asks every missing value in one ask-tool call, which holds at most 4 questions; 5 or more missing values (no `default_rigor` and no `agents` block) break it (verifier: confirmed) | blocker |
| F-15 | Low | medium | no | test quality | .specstral/quick/Q-005-setup-settings-text.md:36 | wrong-red-reason: the AC-01 and AC-02 cases were green on the first AC-test commit | listed: the old skill already read the text as a focus; the cases guard the rule |
| F-20 | Low | low | no | simplicity | plugin/skills/setup/SKILL.md:33 | duplicate-logic: the contradiction rule is also in Stop and ask when | listed |
| F-23 | Low | low | yes | data/API contract | plugin/skills/setup/SKILL.md:33 | migration-missing: a version_scheme switch after a release has no rule | listed |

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

## Learnings

- A setup rule that reads only well on a rerun with no text broke in 4 places once text skipped batch 1 (the facts, the missing values, the config write, the batch-2 options): a new path through a skill needs a read of each rule that assumes the old path.
- `specstral set --ac-tests` records HEAD: run it right after the AC-test commit, before any other commit (B-065).
- The old skill already read setup's text as a focus, so 3 of the 5 first AC cases were green; 4 plausible findings did not reproduce in 3 runs each.
- A plain `claude -p` with a temporary home is not logged in; the manual check ran through the eval harness with the no-ask tools.
