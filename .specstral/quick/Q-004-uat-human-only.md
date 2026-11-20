---
id: Q-004
title: uat asks only for the checks that need a person
type: feature
rigor: lean
status: released
spec_hash: 87316887feced7337e9685ac791a9186c4a2666bf36b05a22435984ce5ac5e6e
ac_test_commits:
  - d5767b71c843772e86a378bda4e077a91bfbcdfe 87316887fece
changelog:
  - "Changed: `/specstral:uat` asks you only for the checks that need a person and names the rest with the test that proves them; `define` gives a milestone uat only when one of its ACs needs a person."
---

## Spec

`/specstral:uat` gives the user one human action per AC, also for the ACs that a unit test, an eval case, or the session's own run already proves: 7 uat sessions gave 44 manual actions, and about 30 of them repeated such a check; the user asked three times why they run what the evals ran ([R-006](../research/R-006-feedback-triage-2026-11.md) `### uat: manual actions`). Too many actions make the user give up on the process. uat keeps as human actions only what no automated check can see (a subjective look, the design, how a question reads on screen, a live service, credentials), names the other ACs as evidence, and says so when nothing needs a person. `define` uses the same test for `uat` itself: internal milestones (M-011, M-012) reached uat only because they changed CLI output. `done` still comes only after the user's yes.

### Acceptance criteria

- AC-01: The first uat message lists as human actions only the checks that no test, eval case, or session run proves, each with the reason it needs a person, and names each other AC once with the check that proves it, when uat starts.
- AC-02: The first uat message says that nothing needs a person and asks one question for the open blockers and the acceptance, when no check needs a person.
- AC-03: Define writes `uat: no` for a `feature` milestone whose ACs need no person, also when it changes CLI output, and `uat: yes` when an AC needs one.

## Route

quick

## Checklist

- [x] AC-01: uat lists as human actions only what no check proves, and names each other AC as evidence
- [x] AC-02: uat says when nothing needs a person, and asks one question for the blockers and the acceptance
- [x] AC-03: define writes uat no for tested CLI output, and yes when an AC needs a person
- [x] review: 1 `combined` and 1 `agent instructions` reviewer, 1 verifier (F-05 confirmed), 1 fix round, re-review: all 8 fixed findings closed, no new Medium+
- [x] verify: `npm run check` passes (294 tests, bundle current, plugin and marketplace validate, budget ~902 tok, prompt lint 0); `specstral check Q-004` 0 errors; smoke run of the 21 reached uat and define cases on 663a6c2 (`evals/results/q004-smoke`, `--runs 1 --lanes 3`): 19 at 1.00, define-partial-reply 0.83 (variance: the scripted reply answered only the title, and the session asked a third batch), define-how 0.78 (variance: no tag-storage question; its rerun define-how-2 at 1.00), $14.03; manual check: `claude -p` running `/specstral:uat` on the sample milestone, with this repo's `plugin/` on a fresh `uat` sample project in a `mktemp -d` folder: the first message says nothing needs a manual check, names AC-01 to AC-03 with `test/add-and-list.test.ts`, and asks one question for F-02 and the acceptance ($0.53); eval total $16.31 of the $50 cap; push and draft PR skipped: `AGENTS.md` asks the user's yes for a push

## AC tests

- d5767b7: node scripts/eval-suite.ts --out evals/results/q004-red --cap 10 --runs 1 --lanes 4 --tag smoke uat-evidence uat-human-check define-approve define-uat-person → 3 below 1.00: uat-evidence 0.60 and uat-human-check 0.50 (the first message asks the user to try each tested AC), define-approve 0.92 (`uat: yes` for tested CLI output); define-uat-person green: the old rule also gives a page `uat: yes` ($1.75)

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | Medium | high | no | agent instructions | plugin/skills/uat/SKILL.md:38 | prompt-contradiction: the one question asked each open blocker, also a deploy blocker that is never asked | fixed in 663a6c2 |
| F-02 | Medium | medium | no | agent instructions | plugin/skills/uat/SKILL.md:38 | prompt-ambiguity: one answer could decide fixes and accept, setting `done` before the fixes and their review | fixed in 663a6c2 (same line as F-01) |
| F-03 | Medium | medium | no | agent instructions | plugin/skills/uat/SKILL.md:37 | prompt-ambiguity: evidence named only a command of the uat session, not a check that the build recorded in `report.md` (the combined reviewer found it too, as edge-path) | fixed in 663a6c2 |
| F-04 | Low | medium | yes | agent instructions | plugin/skills/uat/SKILL.md:11 | prompt-ambiguity: the goal said "user-visible milestone", the old uat test; also `define-build-uat.md` `## uat` | fixed in 663a6c2 |
| F-05 | High | medium | yes | spec/intent | plugin/skills/define/SKILL.md:65 | ac-not-met: the Output example gave the tested add-and-list milestone `uat: yes` (verifier: confirmed) | fixed in 663a6c2 |
| F-06 | Medium | high | yes | spec/intent | .specstral/architecture/milestone-types.md:5 | constitution-break: the feature UAT cell said "if user-visible" | fixed in 663a6c2 |
| F-07 | Low | medium | no | correctness | .specstral/testing.md:16 | wrong-result: the manual check row claimed live interview quality with `claude -p` | fixed in 663a6c2 |
| F-08 | Low | medium | yes | spec/intent | plugin/skills/uat/SKILL.md:3 | ac-not-met: the description said the user tries the milestone | fixed in 663a6c2 |
| F-09 | Medium | medium | no | correctness | .specstral/testing.md:135 | regression: the manual check no longer installs the plugin from the local marketplace | rejected: quote not found: .specstral/testing.md:135 |
| F-10 | Low | medium | no | test quality | evals/uat-human-check/case.yaml:336 | weak-assertion: the graders do not fail when an AC is named twice | rejected: quote not found: evals/uat-human-check/case.yaml:336 |

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | The `define` rule for `uat` changes in this quick, with draft AC-01 and AC-02 merged to stay at 3 ACs | The user's answer: one concern, one changelog entry (fewer manual checks at acceptance) | A backlog row; route both to `/specstral:plan` |
| D-02 | `define` writes `uat: yes` for a `feature` milestone only when an AC needs a person (a subjective look or design, how text reads on screen, a live interactive session, a live service, credentials); gate 1 still shows the value | The user's answer; the same test as the uat filter, and M-011 and M-012 had no such AC | `yes` by surface (UI and interactive flows); keep the rule |
| D-03 | This repo's manual check (`.specstral/testing.md` `## Rules`) is the build session's work (`claude -p` on a temp sample project); only a part that needs a live interactive session becomes a uat item, with its reason | The user's answer; M-012 `report.md` `## Manual check` shows a build session can run it | A backlog row |
