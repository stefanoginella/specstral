---
id: M-038
title: skill bodies
type: feature
rigor: lean
uat: no
status: done
spec_hash: 0f7d39fb396205748e805e70b6ecb45e9f91347075f2aeefff7da1695605ef20
ac_test_commits:
  - 125702b5551456e11db295cbe360fb955b98231a c37d0cc399fb
  - 7ba2bea42c998bc002bb11750a7bd641caa7d64f 859689ef3547
  - f581ebecaf4f083a96389ccd3dc5088a23952334 d8bdff3a6cda
  - 5cf9ffeb1b2664e2ac362d762b8de2a75dc007d9 0f7d39fb3962
---

## Goal

A command's skill body is the only prompt text that comes back whole after compaction (about 5k tokens, `architecture/prompt-rules.md` `Skill outline`), so its 12,000-char cap (`architecture/file-contracts.md` `## Size caps`) keeps the gates, states, and safety rules of a long session in context. On 2026-12-16, `node scripts/lint-prompts.ts` warns that five bodies are over the cap (`define` 12,008, `quick` 12,182, `review` 12,386, `setup` 12,460, `triage` 17,335 chars), and three sit at it (`plan` 11,999, `uat` 11,999, `release` 11,990), so the next rule in any of them needs a wording trim or a move under pressure (B-231: Q-031 trimmed three times to fit). The lint only warns until 1.5× the cap (`src/caps.ts` `capLevel`), so `npm run check` passes an over-cap body. This milestone moves step detail out of these skill bodies into reference files, so each fits its cap with room to grow, keeps in the body the rules that must survive compaction, and makes the lint fail on an over-cap body (B-156, B-204, B-231, B-028). It serves the user of every command, through a session that keeps its rules after compaction, and the maintainers, who can add a rule without a trim.

## Scope

- The skill bodies of `define`, `plan`, `quick`, `release`, `review`, `setup`, `triage`, and `uat`: step detail moves to reference files, until each body is at most 11,000 chars (D-01; B-156, B-204, B-231).
- Text that only some runs need goes to a part read only when its condition holds (the M-037 parts form, `architecture/prompt-rules.md` `Parts`); text that every run needs goes to an existing reference (D-03).
- The triage input rules already have their own reference (`references/triage-input.md`, M-032), and the merge rules too (`references/triage-merge.md`); the triage body still needs about 6,400 chars moved.
- The prompt lint: an error for a skill body over 12,000 chars (D-02); `architecture/file-contracts.md` `## Size caps` and the `testing.md` prompt-lint row change first, in the same branch.
- The budget check: each command cap whose load drops goes to its new load (D-03). Loads and caps on 2026-12-16 (`node scripts/check-budget.ts`): `define` 11,757 of 11,800, `plan` 15,531 of 15,600, `quick` 23,247 of 23,300, `release` 9,658 of 10,100, `review` 12,742 of 12,800, `setup` 13,275 of 13,700, `triage` 10,244 of 10,300, `uat` 19,083 of 19,100 tokens.
- The spec pointers into moved skill text (`spec-pointer` lint rule, M-037 D-01).

## Out of scope

- Wording cuts by the prompt rules: M-039 (skills and references), M-040 (agent files and template comments).
- The `build`, `handoff`, and `status` bodies (5,730, 6,003, and 4,239 chars): far below the cap.
- The cap levels of `specstral check` for project files.

## Acceptance criteria

- AC-01: `node scripts/lint-prompts.ts` reports no `cap` issue for a skill body, and each skill body of `define`, `plan`, `quick`, `release`, `review`, `setup`, `triage`, and `uat` is at most 11,000 chars, when it runs on the plugin of this milestone.
- AC-02: `node scripts/lint-prompts.ts` fails with an error that names the skill file and its size, when a skill body is over 12,000 chars, also below 18,000; `specstral check` still only warns on a project file between its cap and 1.5× its cap.
- AC-03: Each rule that leaves the eight skill bodies of AC-01 after commit 4c3c1a1 is in exactly one plugin reference file with its Why, changed only in its pointers to other rules, and the skill's `## Read first` names that file, or a core file that it lists names it as a part with its condition.
- AC-04: Each of the eight skill bodies still holds, in its `## Invariants`, each gate with the answer it waits for, each `specstral set` call, each confirmation rule (an `--approve`, a push, a merge, a live write), each lint-equal line, and one line per step of each order that is a contract; and its `## Stop and ask when` list, when compared with commit 4c3c1a1.
- AC-05: `node scripts/check-budget.ts` passes, no command load is above its cap at commit 4c3c1a1, and each cap whose load dropped equals its new load rounded up to the next 100 tokens, when it runs on the plugin of this milestone.
- AC-06: A session reads each new reference file or part before the step that needs it, in at least one eval case of a command that uses it, when those cases run at the end of the build.
- AC-07: Each eval case of AC-06 and each core case scores at least its M-034 baseline score (`evals/results/m034-baseline`) at one run, or a mean of at least that score minus 0.10 at 3 runs, when they run at the end of the build on the plugin of this milestone.

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | Each of the eight skill bodies ends at most 11,000 chars | The user's choice in batch 1: about 1,000 chars of room fits 2 or 3 new rules without another move, and M-039 cuts add more | At most 10,000 (more moves, more eval risk); only under 12,000 (no room, B-231) |
| D-02 | The prompt lint fails on a skill body over its 12,000-char cap, for skill bodies only | The user's choice in batch 1: `capLevel` errors only past 1.5×, so five bodies pass `npm run check` today; `prompt-rules.md` says enforce in code | Also fail at the 11,000 target (every new rule forces a move); keep the warning |
| D-03 | Text that only some runs need moves to a part read under its condition; text every run needs moves to an existing reference; no command load passes its cap at 4c3c1a1, and a cap whose load drops goes to the new load (M-037 D-05) | The user's choice in batch 1: every load sits within 100 tokens of its cap, and a new always-read file adds its own frame text | One new always-read reference per skill, each cap raised with its reason |
| D-04 | The end-of-build eval run: the core cases plus the cases that read each new reference or part (about 40–60 cases at one run, about $40–70), 3 runs for a case below its baseline | The user's choice in batch 1: M-037 used this shape for $57 and caught its regressions; the full suite before the release covers the rest (I-008 D-04) | Every reached case with the smoke tag (about 150–190 cases, $150–200) |

## Amendments

- D-08: AC-07 is traced by an `M-038.AC-07` comment on the five AC-06 read graders, in a second AC-test commit; the goal, scope, and ACs are unchanged (the user's yes at gate 3: `specstral check` refused AC-07 with no test that names it).
- D-12: The AC-03 test requires a moved sentence to equal a whole sentence of its new home after the pointer normalization, not a substring of a longer one, in a new AC-test commit; the ACs are unchanged (the user's yes at gate 3 on review finding F-07).
- D-13: The AC-05 test checks the command loads and caps through the exports of `scripts/check-budget.ts`, not by a run of the whole script, whose always-on step needs `claude`, which the CI test shards lack; a new AC-test commit, and the ACs are unchanged (the user's yes at gate 3 on red CI).
