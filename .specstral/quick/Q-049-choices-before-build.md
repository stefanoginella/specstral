---
id: Q-049
title: major technical choices asked before the build
type: feature
rigor: lean
status: released
spec_hash: 62cda85e18cc49b516fda58f52469fade713f9ffc2931848f74d03fbf24ef602
ac_test_commits:
  - 9eb3cd39e7e316997eac3870cd7e830c56e7a2cf 62cda85e18cc
changelog:
  - "Changed: `/specstral:define` and `/specstral:quick` show every open major technical choice in the approval question, and `/specstral:build` and `/specstral:quick` ask the ones that are still open together, before the first test."
---

## Spec

A build can still stop several times for a major technical choice: a new dependency or external service, a change of stored data, or a change of a public interface. The rules to ask these choices early exist, but they have three gaps. `define` runs its interview before the tasks of a `strict` milestone exist, and never checks the tasks after. `define` skips a choice that has only one sensible option, but the build stops for it. `build` looks for choices only in the acceptance criteria, not in the tasks, so each task finds its own. This quick closes the gaps, so the user answers these choices together, before the work that needs them. Takes B-344.

### Acceptance criteria

- AC-01: `define` asks every major technical choice of the milestone that has a real alternative and that the project files do not answer before it asks for the approval, also a choice that only a task of a `strict` plan shows.
- AC-02: The approval question of `define` and `quick` shows each major technical choice that the work needs and that the project files do not answer as a decision, also one with only one sensible option, and the build does not stop for a choice that it showed.
- AC-03: `build` and `quick` ask all major technical choices that are still open in one batch, when they find one: before the first test for all acceptance criteria and tasks, and during the work for all that is not built yet.

## Route

quick

## Checklist

- [x] AC-01: `define` asks every major choice before the approval, also one that only a task shows
- [x] AC-02: the approval question shows each major choice as a decision, and the build does not stop for it
- [x] AC-03: `build` and `quick` ask all open major choices in one batch, before the first test and during the work
- [x] review: lean, 3 lens sets (`combined`, `agent instructions`, `documentation quality`); 20 findings after dedup: 16 fixed in 1 fix round and the close commit, 4 Low listed; the re-review closed every fix with no new finding
- [x] verify: `npm run check` passes (1,611 tests); `specstral check Q-049` 0 errors; no change of `src/`, so no new bundle; CI on PR #73 green at e774232; evals $17.76 and manual check $1.75, of the $25 cap: q049-red ($2.96), q049-green ($2.19), q049-fix1 ($1.24), and on the final text q049-final ($11.37), 11 cases, one run each: 9 at 1.00, `define-how` 0.93 and `quick-small-fix` 0.96 (both runs correct, a grader too narrow: B-211); `define-task-choices` went from 0.71 to 1.00; the other reached cases wait for the full suite before the release, because of the cap; manual check: `claude -p` running `define` on the notes milestone of a fresh `define-task-choices` sample in a `mktemp -d` folder with this repo's `plugin/`, 2 turns of one session: turn 1 asked the storage of a removed bookmark first and committed nothing; turn 2 showed the asked choice (D-01) and the one with one option (D-05, a `note` field) as decisions in the approval question, with no approval

## AC tests

- 9eb3cd3: node --test test/technical-choices.test.ts → 4 failing: no rule says that `define` checks the tasks of a `strict` plan, that gate 1 shows a choice with one option, or that `build` and `quick` ask all open choices in one batch; node scripts/eval-suite.ts --out eval-results/q049-red --cap 5 --runs 1 define-task-choices build-choices-together build-choices-resume → `define-task-choices` 0.71 (no decision row for the choice with one option, AC-02), and the two `build` cases 1.00: the model already asks together, so they only guard AC-03 ($2.96)

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | Medium | high | no | spec/intent | .specstral/architecture/project-files.md:71 | constitution-break: the spec still allows a `D-##` row only with a real alternative (also documentation quality, agent instructions) | fixed in the close commit |
| F-02 | Medium | high | no | agent instructions | plugin/references/build-rules.md:60 | prompt-ambiguity: the record's own `D-##` rows are no named answer, so a resumed build can ask again | fixed in 6cd0407 |
| F-03 | Medium | medium | no | agent instructions | plugin/skills/define/SKILL.md:39 | prompt-contradiction: `define` asks the question of a `spike` AC before its research (the session checked the trigger in `define-variants.md`) | fixed in 6cd0407 |
| F-04 | Medium | high | no | agent instructions | plugin/references/build-rules.md:26 | prompt-contradiction: the look for open choices is in step 3, which only `feature` units run (also spec/intent) | fixed in 6cd0407 |
| F-05 | Medium | medium | no | agent instructions | plugin/skills/quick/SKILL.md:54 | prompt-contradiction: the stored data of an insisted interface is neither asked nor shown (the session checked the trigger in `routing.md`) | fixed in 6cd0407 |
| F-06 | Medium | medium | no | agent instructions | plugin/skills/quick/SKILL.md:58 | prompt-ambiguity: no rule for a user who wants another decision at gate 1; D-01 rests on it, so it is in scope | fixed in 6cd0407 |
| F-07 | Low | medium | no | agent instructions | plugin/skills/define/SKILL.md:39 | prompt-ambiguity: a re-define does not count the answers in `report.md` | fixed in 6cd0407 |
| F-08 | Low | medium | no | agent instructions | plugin/skills/define/SKILL.md:47 | prompt-ambiguity: "each major HOW choice" also covers one that the initiative answers (also correctness; two templates) | fixed in 6cd0407 |
| F-09 | Low | low | yes | agent instructions | plugin/agents/implementer.md:26 | prompt-contradiction: the implementer takes `plan.md` as an answer, the build session does not | listed |
| F-10 | Low | high | no | documentation quality | docs/commands.md:19 | doc-wrong: the `define` row leaves out that an answered choice is not asked | fixed in 6cd0407 |
| F-11 | Low | high | no | documentation quality | docs/commands.md:19 | doc-wrong: a new public interface counts too | fixed in 6cd0407 |
| F-12 | Low | high | no | documentation quality | docs/commands.md:23 | doc-missing: the `quick` row does not say that a choice is asked | fixed in 6cd0407 |
| F-13 | Low | medium | no | documentation quality | .specstral/architecture/release-and-quick.md:57 | doc-missing: the spec names the HOW question only for a small quick | fixed in the close commit |
| F-14 | Low | medium | no | documentation quality | .specstral/architecture/principles.md:33 | doc-missing: "one question" per gate against one batch of choices (also `glossary.md`) | fixed in the close commit |
| F-15 | Low | high | yes | documentation quality | README.md:111 | doc-wrong: the short list of the gates leaves out the stop for a major choice | listed |
| F-16 | Medium | medium | no | test quality | test/technical-choices.test.ts:61 | missing-ac-test: no behavior check of a one-option choice in `quick` and of an answered choice in `build` (AC-02) | fixed in 6cd0407 (two eval cases) |
| F-17 | Low | medium | no | correctness | plugin/templates/report.md:39 | wrong-result: "each answer to a gate-3 question" also covers AC changes and live writes | fixed in 6cd0407 |
| F-18 | Low | high | no | test quality | evals/build-choices-together/case.yaml:20 | shape-only-assertion: one question that names both the date and the version passes | listed |
| F-19 | Low | high | no | test quality | test/technical-choices.test.ts:66 | tautological-assertion: the check finds only the old wording of the `## Decisions` line | listed |
| F-20 | Low | low | no | correctness | plugin/skills/quick/SKILL.md:54 | edge-path: "asks only when" is untrue, and "with nothing open, it goes on at once" was lost | fixed in 6cd0407 |

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | A choice with only one sensible option gets no question of its own: it is a decision row that the approval question shows | The user sees it and can object, and the build has its answer | A question for each one, which costs attention and offers no real choice |
| D-02 | A choice that comes up during the work still stops the build, but the session first checks all work that is not built yet and asks everything together | Some choices show only in the code, and one stop is better than one per task | No question after the approval: the session takes the recommended option |

## Learnings

- The rules asked a hidden choice already on the current model: only the choice with one sensible option had no home, and the build stopped for it.
- A manual check from a session with the released plugin needs this repo's `plugin/bin` first on the PATH: else the start routine stops at the older CLI.
