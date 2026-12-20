---
id: M-038
---

## Checklist

- [x] AC-01: no `cap` issue for a skill body, and the eight bodies at most 11,000 chars each
- [x] AC-02: the prompt lint fails on a skill body over 12,000 chars; `specstral check` still warns on a project file
- [x] AC-03: each moved rule in exactly one reference with its Why, named by the skill's `## Read first`
- [x] AC-04: the gates, `specstral set` calls, confirmation rules, lint-equal lines, order steps, and stops stay in each body
- [x] AC-05: the budget check passes, and each dropped cap equals its new load rounded up
- [x] AC-06: an eval case reads each new reference before the step that needs it
- [ ] AC-07: the AC-06 cases and the core cases at their M-034 baseline
- [ ] review
- [ ] verify

## AC tests

- 125702b: node --test test/skill-bodies.test.ts test/skill-bodies-budget.test.ts test/skill-bodies-graders.test.ts test/lint-prompts.test.ts && node scripts/check-evals.ts → 7 failing of 57: the lint warns on 5 skill bodies and 3 more are over 11,000 (AC-01); a 12,001-char body gets `warn`, not `error` (AC-02); the three D-05 files do not exist (AC-03, AC-06); the define and triage loads do not drop (AC-05). Green by design: the AC-04 kept lines and the AC-03 rule check, as nothing has moved yet
- 7ba2bea: node scripts/check-evals.ts && node --test test/skill-bodies-graders.test.ts → 1 failing of 2: the D-05 files do not exist; the AC-07 trace comments (D-08) change no grader

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | Medium | high | no | agent instructions | plugin/skills/uat/SKILL.md:44 | missing-stop: the bigger-change route lives only in `review-uat.md`, which uat reads only before the first fix review or blocker, so a first issue that is a bigger change meets it unread | fix |
| F-02 | Medium | high | no | agent instructions | plugin/references/triage-commit.md:11 | prompt-ambiguity: the moved step-6 lead reads "when … changes a row …, else run the check of step 2", the reverse of the rule, and the bullet ends with two Whys (also correctness) | fix |
| F-03 | Medium | medium | no | correctness | plugin/skills/uat/SKILL.md:41 | regression: the Bug bullet lost its design exception ("fix the mockup directly"), now only in `design.md` with new words (also agent instructions) | fix: two lenses cite the trigger |
| F-04 | Medium | medium | no | correctness | plugin/skills/plan/SKILL.md:36 | regression: steps 1 and 3 of the new-initiative order lost their explore-branch exceptions, so a plan after compaction on an explore branch makes a fresh branch (also agent instructions) | fix: two lenses cite the trigger |
| F-05 | Medium | medium | no | agent instructions | plugin/references/explore.md:59 | missing-stop: the in-flight refusal of an explore is read only "for a new initiative", so an explore asked during an active initiative meets it unread | fix |
| F-06 | Medium | medium | no | spec/intent | plugin/skills/quick/SKILL.md:60 | ac-not-met: the quick workspace rule moved to `build-workspace.md` `## Quick`, which no `## Read first` line loads before the routing (also agent instructions, build-workspace.md:18) | fix: two lenses cite the trigger |
| F-07 | Medium | high | no | test quality | test/skill-bodies.test.ts:266 | missing-ac-test: the AC-03 move check finds a moved sentence as a substring of a longer one, so words added around it pass | fixed by D-12 (pending its AC-test commit) |
| F-08 | Medium | medium | no | spec/intent | plugin/references/explore.md:59 | ac-not-met: no read grader for the new conditional sections (`explore.md` `## Proposal`, `routing.md` `## Quick spec`, `build-workspace.md` `## Quick`) | rejected: AC-06 asks for each new reference file or part; these are sections of existing files, and D-05 made three new files, each with its grader |
| F-14 | Low | low | no | spec/intent | plugin/references/setup-docs.md:33 | ac-not-met: the batch-1 no-ask wait rule left the setup body | rejected: batch 1 is no gate of AC-04 (gates 1 to 3), and `setup-docs.md` is read in every setup run |
| F-09 | Low | medium | no | agent instructions | plugin/references/setup-docs.md:37 | prompt-ambiguity: "(above)" and "the question of `setup-docs.md`" point to the setup body from inside `setup-docs.md` | fix |
| F-10 | Low | medium | no | simplicity | plugin/references/design.md:83 | duplicate-logic: the moved design-feedback line repeats the section lead and points to `design.md` from inside it (also agent instructions) | fix |
| F-11 | Low | low | no | agent instructions | plugin/references/routing.md:69 | prompt-ambiguity: the moved rigor line names `routing.md` from inside it, and the `## Quick spec` intro omits the resume rule | fix |
| F-12 | Low | medium | no | agent instructions | plugin/references/triage-commit.md:13 | prompt-ambiguity: the intro does not define `<plugin root>` | fix |
| F-13 | Low | medium | no | correctness | plugin/skills/triage/SKILL.md:23 | edge-path: the Read-first condition says "before the first write", but the re-check comes before any switch too | fix |

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-05 | The homes of the moved text. `triage`: the write and commit detail of steps 6 and 7 and the commit message form → new `references/triage-commit.md` (after the yes, before the first write); the questions, facts, and no-ask rules → new `references/triage-ask.md` (before the first question or fact lookup, and before a proposal with no way to ask); the due-row rule → `roadmap-match.md`. `review`: the intent and brief tags → `review-adhoc.md`. `setup`: the batch-1 questions → `setup-docs.md`; the brownfield file writes → `setup-facts.md`. `define`: the AC forms by type and the `strict` `plan.md` rule → new `references/define-variants.md` (a `strict` milestone or a type other than `feature`, before `spec.md`); the `design` scope lines → `design.md` `## Define`. `plan`: the explore proposal and the in-flight rule → `explore.md`. `quick`: the input, AC, bug-fix, and rigor detail → `routing.md`; the `guard` and `docs` type rule → `build-types.md`; the workspace rule → `build-workspace.md`. `release`: the version and changelog rules → `release-order.md`. `uat`: design feedback → `design.md` `## UAT`; the bigger change → `review-uat.md`; the workspace rule → `build-workspace.md` | Every-run text goes to a reference that every run of the command already reads, and conditional text to a file read only under its condition (D-03); three new files hold the conditional text that no existing reference fits | One new always-read reference per skill (D-03 rejects it) |
| D-06 | A new conditional reference is named in its own skill's `## Read first` with its condition, the form of `triage-input.md`, not in a `## Parts` section of a shared core | The user's choice at the start of the build: a part line in a shared core (`start.md`, `roadmap-match.md`) adds about 30 tokens to every command that reads it, and each load sits within 100 tokens of its cap; AC-03 allows this form | A `## Parts` line in a shared core (the strict M-037 form) |
| D-07 | The eval cap of the end-of-build run (AC-06, AC-07, D-04): $80 | The user's choice at the start of the build: the D-04 estimate ($40–70) plus a few 3-run reruns | $60; $120 |
| D-09 | The M-037.AC-03 test (`test/reference-split.test.ts`) counts a text under 3 words only as a whole sentence, the rule of the M-038 test; no other change | The user's yes at gate 3: it counted the 2-word sentence "AC tests." as a substring, so skill text moved verbatim into a reference read as copies of that rule | Reword the moved text (AC-03 forbids it) |
| D-10 | The triage due-row rule goes to `triage-merge.md`, which only triage reads in every run (replaces the `roadmap-match.md` home of D-05) | `roadmap-match.md` is read by every `quick`, `plan`, and `define` run, and the rule put `quick` 131 tokens over its cap | `roadmap-match.md` with a raised `quick` cap (AC-05 forbids a load above its 4c3c1a1 cap) |
| D-11 | The `quick` `guard` and `docs` type rule and the `uat` workspace line stay in their bodies (departures from D-05) | The type rule's Why already lives in `build-types.md`, so a move splits a rule from its Why (AC-03); the workspace line holds a `specstral set` call and a push (AC-04) | Move them and reword (AC-03 forbids a change beyond pointers) |
