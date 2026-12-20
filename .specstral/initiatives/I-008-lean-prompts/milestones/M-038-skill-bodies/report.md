---
id: M-038
changelog:
  - "Changed: `triage` loads about 14% less prompt text, and `define`, `plan`, `setup`, and `uat` a little less: step detail that only some runs need moved out of the command bodies into references read under their condition, so each body keeps its gates and stops after a compaction."
---

## Summary

The eight skill bodies of `define`, `plan`, `quick`, `release`, `review`, `setup`, `triage`, and `uat` now hold at most 11,000 chars each (10,161 to 10,872; base 11,990 to 17,335). Their step detail moved by D-05: every-run text to a reference each run already reads, conditional text to three new files (`triage-commit.md`, `triage-ask.md`, `define-variants.md`) named in the skill's `## Read first` with their condition (D-06, the user's choice). The prompt lint now errors on a skill body over 12,000 chars (D-02, `file-contracts.md` first). Loads: `triage` 10,244 → 8,792 tokens, `define` 11,757 → 11,407, `plan` 15,531 → 15,329, `setup` 13,275 → 13,201, `uat` 19,083 → 19,000; caps follow (AC-05). Gate 3 four times: the AC-07 trace (D-08), the M-037.AC-03 short-text rule (D-09), the stricter AC-03 test (D-12, F-07), the AC-05 test without `claude` for CI (D-13). Review: 2 lenses, 14 findings, 12 fixed in 1 round, 2 rejected. Verify: `npm run check` 1,127 tests; evals 36 cases at their baseline or within 0.10 at 3 runs, $30.22 of the $80 cap. No open blocker. Backlog: B-273, B-274.


## Checklist

- [x] AC-01: no `cap` issue for a skill body, and the eight bodies at most 11,000 chars each
- [x] AC-02: the prompt lint fails on a skill body over 12,000 chars; `specstral check` still warns on a project file
- [x] AC-03: each moved rule in exactly one reference with its Why, named by the skill's `## Read first`
- [x] AC-04: the gates, `specstral set` calls, confirmation rules, lint-equal lines, order steps, and stops stay in each body
- [x] AC-05: the budget check passes, and each dropped cap equals its new load rounded up
- [x] AC-06: an eval case reads each new reference before the step that needs it
- [x] AC-07: the AC-06 cases and the core cases at their M-034 baseline (`## Eval runs`)
- [x] review (lean: `combined` and `agent instructions`; no `security`: no sensitive path; no `documentation quality`: no behavior a user sees changes; 14 findings after dedup, 12 fixed in 1 fix round, 2 rejected; re-review: all closed, no new finding; F-01 to F-06 closed in text, proven by the eval run of verify)
- [x] verify (session: `npm run check` pass, 1,127 tests, prompt lint 0 errors and 0 warnings, check-budget and check-evals pass; no `src/` or version change, so no bundle commit; `specstral check M-038` 0 errors; the AC-test commits red as recorded (5cf9ffe green, D-13); CI on PR #53 green at 5cf9ffe after one red shard (D-13); evals in `## Eval runs`: AC-06 and AC-07 met, and the review fixes F-01, F-02, F-03, F-04, F-06 proven by `uat-bigger-change`, `triage-yes`, `uat-design`, `plan-after-explore`, and `quick-workspace`; the other reached smoke cases wait for the full suite before the release (D-04); manual check skipped: no command gains or changes behavior, a move of prompt text, and the eval run covers each command that reads a moved rule)

## AC tests

- 125702b: node --test test/skill-bodies.test.ts test/skill-bodies-budget.test.ts test/skill-bodies-graders.test.ts test/lint-prompts.test.ts && node scripts/check-evals.ts → 7 failing of 57: the lint warns on 5 skill bodies and 3 more are over 11,000 (AC-01); a 12,001-char body gets `warn`, not `error` (AC-02); the three D-05 files do not exist (AC-03, AC-06); the define and triage loads do not drop (AC-05). Green by design: the AC-04 kept lines and the AC-03 rule check, as nothing has moved yet
- 7ba2bea: node scripts/check-evals.ts && node --test test/skill-bodies-graders.test.ts → 1 failing of 2: the D-05 files do not exist; the AC-07 trace comments (D-08) change no grader
- f581ebe: node --test test/skill-bodies.test.ts → 1 failing of 16 (D-12, F-07): 6 moved rules sit only inside a longer sentence of their new home (plan's two explore-branch exceptions, triage's step-6 re-check and step-7 undo, uat's design-mockup bug rule and bigger-change route)
- 5cf9ffe: node --test test/skill-bodies-budget.test.ts → green: the loads already meet AC-05; D-13 moves the check-budget part of the test to the script's exports, as red CI on PR #53 showed no `claude` in the test shards (shown red against a cap one step too low, not committed)

## Eval runs

- `evals/results/m038` (AC-06, AC-07, 1 run, at 71d3c4e): the 29 core cases, `triage-ask`, `define-strict`, `define-design`, and the fix-proof cases `uat-bigger-change`, `uat-design`, `plan-after-explore`, `quick-workspace`; 36 cases, none below 0.8, $25.53. Each AC-06 read grader passed. Under 1.00, each equal to its M-034 baseline: `quick-small-fix` 0.90, `setup-settings-text` 0.92, `uat-bug` 0.96, `uat-design` 0.83; `triage-yes` 0.92 (baseline 0.91). Below the baseline: `handoff-gitignore` 0.88 and `quick-workspace` 0.96 (baselines 1.00).
- `evals/results/m038-rerun` (AC-07, 3 runs): `handoff-gitignore` 1.00 [1.00 1.00 1.00], `quick-workspace` 0.96 [1.00 0.89 1.00]; $4.69. Both means pass (baseline 1.00 minus 0.10). Triage: `handoff-gitignore` r1 was a grader false fail (the handoff file written with `cat >` after the `.gitignore` append, B-273; no file that `handoff` reads changed); `quick-workspace` rerun r2 ran plain `git -C workspace` reads before it read `workspace.md`, which `start.md` names for a `workspace:` key: variance of the B-264 class, B-274.
- Spend: $30.22 of the $80 cap (D-07).

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | Medium | high | no | agent instructions | plugin/skills/uat/SKILL.md:44 | missing-stop: the bigger-change route lives only in `review-uat.md`, which uat reads only before the first fix review or blocker, so a first issue that is a bigger change meets it unread | fixed in a0c4d37 |
| F-02 | Medium | high | no | agent instructions | plugin/references/triage-commit.md:11 | prompt-ambiguity: the moved step-6 lead reads "when … changes a row …, else run the check of step 2", the reverse of the rule, and the bullet ends with two Whys (also correctness) | fixed in fedf7a3 |
| F-03 | Medium | medium | no | correctness | plugin/skills/uat/SKILL.md:41 | regression: the Bug bullet lost its design exception ("fix the mockup directly"), now only in `design.md` with new words (also agent instructions) | fixed in a0c4d37 |
| F-04 | Medium | medium | no | correctness | plugin/skills/plan/SKILL.md:36 | regression: steps 1 and 3 of the new-initiative order lost their explore-branch exceptions, so a plan after compaction on an explore branch makes a fresh branch (also agent instructions) | fixed in b82deca |
| F-05 | Medium | medium | no | agent instructions | plugin/references/explore.md:59 | missing-stop: the in-flight refusal of an explore is read only "for a new initiative", so an explore asked during an active initiative meets it unread | fixed in b82deca |
| F-06 | Medium | medium | no | spec/intent | plugin/skills/quick/SKILL.md:60 | ac-not-met: the quick workspace rule moved to `build-workspace.md` `## Quick`, which no `## Read first` line loads before the routing (also agent instructions, build-workspace.md:18) | fixed in f269e1b |
| F-07 | Medium | high | no | test quality | test/skill-bodies.test.ts:266 | missing-ac-test: the AC-03 move check finds a moved sentence as a substring of a longer one, so words added around it pass | fixed in f581ebe (D-12; red: 6 moved rules inside a longer sentence), then b82deca, fedf7a3, a0c4d37 |
| F-08 | Medium | medium | no | spec/intent | plugin/references/explore.md:59 | ac-not-met: no read grader for the new conditional sections (`explore.md` `## Proposal`, `routing.md` `## Quick spec`, `build-workspace.md` `## Quick`) | rejected: AC-06 asks for each new reference file or part; these are sections of existing files, and D-05 made three new files, each with its grader |
| F-14 | Low | low | no | spec/intent | plugin/references/setup-docs.md:33 | ac-not-met: the batch-1 no-ask wait rule left the setup body | rejected: batch 1 is no gate of AC-04 (gates 1 to 3), and `setup-docs.md` is read in every setup run |
| F-09 | Low | medium | no | agent instructions | plugin/references/setup-docs.md:37 | prompt-ambiguity: "(above)" and "the question of `setup-docs.md`" point to the setup body from inside `setup-docs.md` | fixed in 06aa489 |
| F-10 | Low | medium | no | simplicity | plugin/references/design.md:83 | duplicate-logic: the moved design-feedback line repeats the section lead and points to `design.md` from inside it (also agent instructions) | fixed in a0c4d37 |
| F-11 | Low | low | no | agent instructions | plugin/references/routing.md:69 | prompt-ambiguity: the moved rigor line names `routing.md` from inside it, and the `## Quick spec` intro omits the resume rule | fixed in f269e1b |
| F-12 | Low | medium | no | agent instructions | plugin/references/triage-commit.md:13 | prompt-ambiguity: the intro does not define `<plugin root>` | fixed in fedf7a3 |
| F-13 | Low | medium | no | correctness | plugin/skills/triage/SKILL.md:23 | edge-path: the Read-first condition says "before the first write", but the re-check comes before any switch too | fixed in fedf7a3 |

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-05 | The homes of the moved text. `triage`: the write and commit detail of steps 6 and 7 and the commit message form → new `references/triage-commit.md` (after the yes, before the first write); the questions, facts, and no-ask rules → new `references/triage-ask.md` (before the first question or fact lookup, and before a proposal with no way to ask); the due-row rule → `roadmap-match.md`. `review`: the intent and brief tags → `review-adhoc.md`. `setup`: the batch-1 questions → `setup-docs.md`; the brownfield file writes → `setup-facts.md`. `define`: the AC forms by type and the `strict` `plan.md` rule → new `references/define-variants.md` (a `strict` milestone or a type other than `feature`, before `spec.md`); the `design` scope lines → `design.md` `## Define`. `plan`: the explore proposal and the in-flight rule → `explore.md`. `quick`: the input, AC, bug-fix, and rigor detail → `routing.md`; the `guard` and `docs` type rule → `build-types.md`; the workspace rule → `build-workspace.md`. `release`: the version and changelog rules → `release-order.md`. `uat`: design feedback → `design.md` `## UAT`; the bigger change → `review-uat.md`; the workspace rule → `build-workspace.md` | Every-run text goes to a reference that every run of the command already reads, and conditional text to a file read only under its condition (D-03); three new files hold the conditional text that no existing reference fits | One new always-read reference per skill (D-03 rejects it) |
| D-06 | A new conditional reference is named in its own skill's `## Read first` with its condition, the form of `triage-input.md`, not in a `## Parts` section of a shared core | The user's choice at the start of the build: a part line in a shared core (`start.md`, `roadmap-match.md`) adds about 30 tokens to every command that reads it, and each load sits within 100 tokens of its cap; AC-03 allows this form | A `## Parts` line in a shared core (the strict M-037 form) |
| D-07 | The eval cap of the end-of-build run (AC-06, AC-07, D-04): $80 | The user's choice at the start of the build: the D-04 estimate ($40–70) plus a few 3-run reruns | $60; $120 |
| D-09 | The M-037.AC-03 test (`test/reference-split.test.ts`) counts a text under 3 words only as a whole sentence, the rule of the M-038 test; no other change | The user's yes at gate 3: it counted the 2-word sentence "AC tests." as a substring, so skill text moved verbatim into a reference read as copies of that rule | Reword the moved text (AC-03 forbids it) |
| D-10 | The triage due-row rule goes to `triage-merge.md`, which only triage reads in every run (replaces the `roadmap-match.md` home of D-05) | `roadmap-match.md` is read by every `quick`, `plan`, and `define` run, and the rule put `quick` 131 tokens over its cap | `roadmap-match.md` with a raised `quick` cap (AC-05 forbids a load above its 4c3c1a1 cap) |
| D-11 | The `quick` `guard` and `docs` type rule and the `uat` workspace line stay in their bodies (departures from D-05) | The type rule's Why already lives in `build-types.md`, so a move splits a rule from its Why (AC-03); the workspace line holds a `specstral set` call and a push (AC-04) | Move them and reword (AC-03 forbids a change beyond pointers) |

## Learnings

- A moved rule joined to a new lead-in still reads as present to a substring check, and it can reverse the rule (F-02); keep the lead-in its own sentence, and check a whole sentence (D-12).
- A text moved into a reference shared by other commands (the due-row rule into `roadmap-match.md`) raises their loads; check `check-budget.ts` after each move, not at the end (D-10).
- A test that runs a whole free-check script can need a tool that the CI test shards lack; check a script through its exports (D-13).
- A step exception moved out of a contract order leaves the order wrong after a compaction (F-04); keep each step's own exceptions in the body.
