---
id: M-038
---

## Checklist

- [ ] AC-01: no `cap` issue for a skill body, and the eight bodies at most 11,000 chars each
- [ ] AC-02: the prompt lint fails on a skill body over 12,000 chars; `specstral check` still warns on a project file
- [ ] AC-03: each moved rule in exactly one reference with its Why, named by the skill's `## Read first`
- [ ] AC-04: the gates, `specstral set` calls, confirmation rules, lint-equal lines, order steps, and stops stay in each body
- [ ] AC-05: the budget check passes, and each dropped cap equals its new load rounded up
- [ ] AC-06: an eval case reads each new reference before the step that needs it
- [ ] AC-07: the AC-06 cases and the core cases at their M-034 baseline
- [ ] review
- [ ] verify

## AC tests

- 125702b: node --test test/skill-bodies.test.ts test/skill-bodies-budget.test.ts test/skill-bodies-graders.test.ts test/lint-prompts.test.ts && node scripts/check-evals.ts → 7 failing of 57: the lint warns on 5 skill bodies and 3 more are over 11,000 (AC-01); a 12,001-char body gets `warn`, not `error` (AC-02); the three D-05 files do not exist (AC-03, AC-06); the define and triage loads do not drop (AC-05). Green by design: the AC-04 kept lines and the AC-03 rule check, as nothing has moved yet
- 7ba2bea: node scripts/check-evals.ts && node --test test/skill-bodies-graders.test.ts → 1 failing of 2: the D-05 files do not exist; the AC-07 trace comments (D-08) change no grader

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-05 | The homes of the moved text. `triage`: the write and commit detail of steps 6 and 7 and the commit message form → new `references/triage-commit.md` (after the yes, before the first write); the questions, facts, and no-ask rules → new `references/triage-ask.md` (before the first question or fact lookup, and before a proposal with no way to ask); the due-row rule → `roadmap-match.md`. `review`: the intent and brief tags → `review-adhoc.md`. `setup`: the batch-1 questions → `setup-docs.md`; the brownfield file writes → `setup-facts.md`. `define`: the AC forms by type and the `strict` `plan.md` rule → new `references/define-variants.md` (a `strict` milestone or a type other than `feature`, before `spec.md`); the `design` scope lines → `design.md` `## Define`. `plan`: the explore proposal and the in-flight rule → `explore.md`. `quick`: the input, AC, bug-fix, and rigor detail → `routing.md`; the `guard` and `docs` type rule → `build-types.md`; the workspace rule → `build-workspace.md`. `release`: the version and changelog rules → `release-order.md`. `uat`: design feedback → `design.md` `## UAT`; the bigger change → `review-uat.md`; the workspace rule → `build-workspace.md` | Every-run text goes to a reference that every run of the command already reads, and conditional text to a file read only under its condition (D-03); three new files hold the conditional text that no existing reference fits | One new always-read reference per skill (D-03 rejects it) |
| D-06 | A new conditional reference is named in its own skill's `## Read first` with its condition, the form of `triage-input.md`, not in a `## Parts` section of a shared core | The user's choice at the start of the build: a part line in a shared core (`start.md`, `roadmap-match.md`) adds about 30 tokens to every command that reads it, and each load sits within 100 tokens of its cap; AC-03 allows this form | A `## Parts` line in a shared core (the strict M-037 form) |
| D-07 | The eval cap of the end-of-build run (AC-06, AC-07, D-04): $80 | The user's choice at the start of the build: the D-04 estimate ($40–70) plus a few 3-run reruns | $60; $120 |
| D-09 | The M-037.AC-03 test (`test/reference-split.test.ts`) counts a text under 3 words only as a whole sentence, the rule of the M-038 test; no other change | The user's yes at gate 3: it counted the 2-word sentence "AC tests." as a substring, so skill text moved verbatim into a reference read as copies of that rule | Reword the moved text (AC-03 forbids it) |
| D-10 | The triage due-row rule goes to `triage-merge.md`, which only triage reads in every run (replaces the `roadmap-match.md` home of D-05) | `roadmap-match.md` is read by every `quick`, `plan`, and `define` run, and the rule put `quick` 131 tokens over its cap | `roadmap-match.md` with a raised `quick` cap (AC-05 forbids a load above its 4c3c1a1 cap) |
| D-11 | The `quick` `guard` and `docs` type rule and the `uat` workspace line stay in their bodies (departures from D-05) | The type rule's Why already lives in `build-types.md`, so a move splits a rule from its Why (AC-03); the workspace line holds a `specstral set` call and a push (AC-04) | Move them and reword (AC-03 forbids a change beyond pointers) |
