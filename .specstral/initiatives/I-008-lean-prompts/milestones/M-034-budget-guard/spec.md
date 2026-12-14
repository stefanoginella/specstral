---
id: M-034
title: budget guard
type: guard
rigor: lean
uat: no
status: building
spec_hash: 6a143bef17901796895cdcbeadc606336dfb4648e8371e4ab8798d8dcf7a4e60
---

## Goal

Each command's prompt load is measured and capped by the free checks, and the rules and the eval baseline are in place before the first cut, so each later milestone of I-008 shows its saving and its eval change. The readers are the maintainer, who sees a command or an agent file grow at each `npm run check`, and the later I-008 sessions, which compare their cuts with the baseline (I-008 D-02, D-04).

## Scope

- A token cap per command (its SKILL.md plus its always-read references, D-01) and per agent file (D-07), in `scripts/check-budget.ts`, at today's sizes (D-02, D-03; B-027). The `testing.md` row "Always-on budget" names the new caps.
- A script that measures, from the kept traces of an eval result folder, which project files each command reads (D-05; B-030), and its table for the baseline run in the milestone record.
- `architecture/prompt-rules.md` takes the R-010 points of I-008 D-06, and the prompt lint gains the three rules of D-06 that today's text already passes; the `testing.md` row "Prompt lint" names them.
- The baseline eval run (D-04; I-008 D-04): every case once on today's plugin, recorded in `report-evals.md` (the result folders are git-ignored, so the record holds the scores).

## Out of scope

- Any cut of plugin text: M-035 to M-040.
- The lower caps: M-040.
- A cap per path of one command (for example a `lean` and a `strict` build): M-037 adds those rows when its split makes the paths differ.

## Acceptance criteria

- AC-01: `npm run check` fails and names the command or agent file, its load in tokens, and its cap, when a command's SKILL.md plus its always-read references, or an agent file, pass its cap. Check: `node scripts/check-budget.ts`.
- AC-02: `node scripts/check-budget.ts` prints the load and the cap of each of the 11 commands and the 7 agent files, each cap the load of this milestone's plugin text rounded up to the next 100 tokens (characters ÷ 4), when it runs on this branch. Check: `node scripts/check-budget.ts`.
- AC-03: `npm run check` fails and names the skill, when a skill has no cap row, or a file of its row is not in its `## Read first` list. Check: `npm run check:static`.
- AC-04: The prompt lint fails and names the file and line, when a plugin `.md` file holds an "in doubt" line, a think-less line, or a tool-minimizing line, in the phrases and variants of D-06; it passes on today's plugin text. Check: `node scripts/lint-prompts.ts`.
- AC-05: `.specstral/architecture/prompt-rules.md` holds the points of I-008 D-06 (a plugin file judged by its reader, session or agent, model and effort; "never" with its scope and reason; no thinking or verify lines for Opus readers; the scope, stop, and real-check lines kept for Sonnet agents; the named early stops for unattended runs; the confirmation rules everywhere) and names the three lint rules of D-06, when a reader opens it. Check: `npm run check` passes, and the file read.
- AC-06: A script prints, per command, each project file (`.specstral/**`, `AGENTS.md`) that the session and its agents read in the kept traces of a result folder, its read count, and its size in tokens in this repo, when it runs on that folder; a folder without kept traces gets a message that names the folder. Check: the script run on the baseline result folder.
- AC-07: The milestone record holds the baseline run: the result folder name, the model IDs, the cost, each case's score at 1 run, and the project-file table of AC-06, when the run has ended. Check: `node scripts/eval-suite.ts --out <baseline folder> --summary` matches the record.

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | A command's load is a fixed list per command in the budget check: its SKILL.md plus each reference that every run reads (a timing word such as "before the review" counts; a condition such as "only for a `design` milestone" or "with a `workspace:` key" does not); a lint keeps each listed file in that skill's `## Read first` | The user's choice: the Read first lines mix timing and conditions in free prose, so a parser would guess; M-037 adds a row per new path | A parse of `## Read first` by condition words (fragile on rewording); every file the list names (M-037's split shows no saving) |
| D-02 | Tokens are characters ÷ 4 | The user's choice: free, no dependency, runs in CI, and compares with R-002 (2026-11-18: `build` 13.3k, `uat` 14.7k, `quick` 18.3k) | The API token count (needs a key: no free check, not in CI); a local tokenizer (a new dependency, still an approximation) |
| D-03 | Each cap is today's size rounded up to the next 100 tokens; a raise is an edit of the cap with its reason in the commit body | The user's choice: M-035 to M-039 cannot grow a command unseen, and a one-word fix still passes | The exact size (each small fix edits a cap); +10% (misses growth during the cuts) |
| D-04 | The baseline runs every eval case once (224 cases, about $240) | The user's choice: one plugin version for the whole baseline, and fresh traces for the project-file measure; 139 of 224 cases are reached since v0.21.0 (`eval-suite.ts --reach v0.21.0 --dry-run`, 2026-12-14), so reuse saves only about 85 | The reached cases once and the v0.21.0 results for the rest (two plugin versions, and no traces for the reused cases) |
| D-05 | The project-file reads are measured by a script from the kept traces of a result folder, sized at this repo's own files of the same name; it runs on the baseline before `--clean` | The user's choice: traces show the real re-reads, the fixture's files are small, and later milestones rerun it on their own runs | One table made once from the traces (not repeatable); a static count from each Read first list (no re-reads) |
| D-06 | Three prompt-lint rules, each one case-insensitive pattern with its variants: "in doubt" anywhere; think-less lines ("think less/briefly/quickly", "don't/do not/no need to/avoid" + "think/overthink/reason"); tool-minimizing lines ("minimize/reduce/limit (the number of) tool calls/use", "as few/fewer tool calls", "tools only when (strictly) necessary"). "never" with its scope and reason stays a prose rule | The user's choice: R-010 (best-practices, Sonnet 5.5, and Fable 5.2 pages) says these lines over-trigger or do not work; a reworded line has the same effect; every variant has 0 hits in `plugin/` (2026-12-14). "never" has 240 uses and no pattern can judge its scope | The literal phrases only (a reworded line slips through); no lint rules |
| D-07 | Each of the 7 agent files gets a cap by the same rule | The user's choice: an agent's load is its file (115,631 chars in all, `reviewer.md` 32,886), and the cap shows the M-035 and M-040 savings | Commands only, as the plan's scope sketch says (agent growth unseen until M-040) |
