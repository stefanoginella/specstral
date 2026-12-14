---
id: I-008
title: lean prompts
status: active
---

## Summary

The plugin's prompts were written for earlier models: they hold rules that a current model follows unprompted, the same rule in several files and again in the spec, and each command loads more than it needs. This initiative measures and caps each command's prompt load, gives each rule one home, splits the largest references by rigor, unit type, and mode, cuts the handholding by reader (model and effort, R-010), and then sets the unit size caps from the records.

The cut is evidence-led (D-02): a rule leaves when a model follows it without the text, and stays when an eval or a record shows it was needed. A baseline eval run comes before the first cut, the reached cases run after each milestone, and the full suite runs before the release (D-04, about $1,000–1,600). The spec keeps the contracts and their whys; a spec line that restates a prompt rule points to the plugin (D-03). `build-rules.md` and `review.md` split into parts that a session reads only when its condition holds (D-05). `prompt-rules.md` takes the R-010 points first (D-06).

Milestones, in build order: M-034 budget-guard (`guard`, `lean`), M-035 one-home (`strict`: the `- Secrets:` lines, a risk of P×I 6), M-036 spec-pointers (`docs`, `lean`), M-037 reference-split (`strict`: the live-write and workspace rules move, risks of P×I 6), M-038 skill-bodies (`lean`), M-039 audit-sessions (`lean`), M-040 audit-agents (`lean`), M-041 unit-sizes (`lean`).

## Problem

The plugin's prompts were written for earlier models and hold rules that a current model follows without them, step lists, and verify lines; the same rule often lives in several plugin files and again in the spec (`.specstral/architecture/`). Each command loads more text than it needs: `quick`, the path for the smallest work, loads the most; `build-rules.md` (30 kB) and `review.md` (27 kB) are read in full by a `lean` session; four skill bodies sit at or over the 12,000-char cap. The unit size caps (3 ACs per quick, ~8 per milestone, ~8 milestones per initiative) were set by judgment, not from the unit records.

## Outcome

- Each command loads less prompt text, with a token cap per command that the free checks enforce.
- Each rule has one home in the plugin, and the spec holds the contract and its why, not the wording.
- The evals show no command got worse.
- The unit size caps rest on the unit records.

## Scope

- In: the roadmap row "Lean prompts and unit sizes" with B-027, B-028, B-029, B-111, B-156, B-204, B-231, B-236, B-237, B-238, B-239, B-240; also B-030 (docs read back), B-153 and B-100 (copies that drift), B-102 (the `start.md` wording that broke two cases) (D-01). Each row's facts are in the scope sketch of its milestone row.
- Out: the `## Next` row "Living file size" (the growth of `.specstral/` files in all projects, and the cleanup of this repo's spec), which stays the next row (D-01).

## Approach

- Evidence-led cut (D-02): a rule leaves when the audit shows a current model follows it without the text; a rule stays when an eval case or a unit record shows it was needed (B-102). Each command's token cap is set at the result.
- Vendor guidance: [R-010](../../research/R-010-model-prompt-guidance.md) (the Opus 5.5, Sonnet 5.5, Fable 5.2, and best-practices pages that the user named, and the skill and subagent pages). A cut depends on who reads the file: its model and effort.
- Spec and plugin (D-03): the spec holds the contracts and their whys (files, sections, IDs, states, CLI, gates, safety); the plugin holds the wording of behavior. A spec line that restates a prompt rule becomes a pointer to the plugin file.
- Facts of the taken backlog rows (their rows leave `roadmap.md` with this plan):
  - B-027 (R-002): `scripts/check-budget.ts` caps only the always-on cost; on 2026-11-18 a command's SKILL.md plus always-read references were `build` 13.3k, `uat` 14.7k, `quick` 18.3k tokens; measure again.
  - B-028 (R-002): `build` reads `review.md` and `test-quality.md` before code exists; keep the invariants near the top of a skill (compaction). Met by the split of D-05.
  - B-029 (R-002): `quick` loads the most prompt (18.3k on 2026-11-18), on the path for the smallest work; find what a quick of 3 ACs or fewer needs.
  - B-030 (R-002): a normal feature (3 milestones, `lean`) takes 9 sessions and about 180-240k framework tokens, 45-65k of it project docs read again; measure which files each command needs.
  - B-100 (M-013 F-47): a secret file that a diff starts to track gets a `rotate` row by `plugin/references/review.md`, while `close.md` and M-013 spec D-03 give one only for a seen value. Decide: a row per variable name of a tracked secret file (the commit publishes the value), or only for a line the lens read; align `review.md`, `agents/reviewer.md`, `architecture/principles.md`.
  - B-102 (M-014 `report-evals.md`): `define-approve` (0.64) and `quick-insist-interface` (0.50) end the turn at a gate written as text since the tightened wording of `start.md` lines 15 to 23 (da133f5, M-014; seen again in M-019). Restore that wording and raise the cap, or move the `- Workspace:` text out of `start.md`; then rerun the reached cases (every case reads `start.md`; about $120 for one run each). Near B-067.
  - B-111: in 6 kept m020-era traces, eval cost is the top-level calls (22-40 per case) times the context they re-read (mean 53-64k tokens); `review.md` and `build-rules.md` are the largest loads (about 7.3k and 7.2k tokens); a prose trim of the review path alone saves 2-3% per case. Workspace text: about 30% of `build-rules.md`'s words, plus `review.md`, `routing.md`, `close.md`, `start.md` (about 3.3k tokens in a non-workspace `lean` quick), into workspace-only files read only when `config.yaml` has `workspace:`, as `setup-workspace.md` and `release-workspace.md` already are; the agent files keep their `- Workspace:` line; the workspace pack of `## Later` reuses this load path.
  - B-153: keep the `- Line numbers:` line of `agents/reviewer.md` and `agents/verifier.md` equal by a lint rule, as `dry-run` and `search-scope` do; today only the Q-023.AC-01 test checks it.
  - B-156: the `review` and `setup` skill bodies are over the 12,000-char cap (12,365 and 12,270 chars); Q-025 did the same move for `release` with `release-order.md`.
  - B-204: the triage skill body is 15,606 chars since M-032; its input rules (the read, the routes, the match) move to a reference, so an input run gets its own Output example.
  - B-231: after Q-031 the `uat` and `define` bodies are 11,999 and 11,997 chars; Q-031 trimmed wording three times to fit.
  - B-236: audit against `prompt-rules.md` ("no step-by-step procedures", "strict on interfaces, free on method") and the vendor guidance; the contracts stay (sections, frontmatter, IDs, CLI calls, safety rules). Sizes on 2026-12-14: `build-rules.md` 30 kB, `review.md` 27 kB, the triage skill 18 kB, 93 guidance comments in the 17 templates.
  - B-237: whether a quick can hold more than 3 ACs (`routing.md`), a milestone more than about 8 ACs (the first `feature` one about 5), an initiative more than about 8 milestones (`work-units.md`); 24 of the 28 quick records with AC lines sit at the 3-AC cap (2026-12-14). A contract change, with the eval cases at the caps (`quick-route-away`).
  - B-238: copies that no lint rule keeps equal: `agents/reviewer.md` and `agents/verifier.md` (a 301-word run on ad-hoc reads), `implementer.md` and `test-writer.md` (the history rule), `review.md` and `reviewer.md` (the confidence scale), `close.md` and `start.md` (the `rotate` rule, in other words). 6.5% of the plugin's words sit in a shared 12-word run, lint-equal lines left out.
  - B-239: the lines each agent file repeats (`- Secrets:`, `- Workspace:`, and 7 more) are about 12% of the plugin's prompt text, and 54% to 68% of `implementer.md`, `test-writer.md`, and `checker.md`; an agent's copy holds cases only a session meets (a pasted value, a `roadmap.md` row outside a command).
  - B-240: `.specstral/architecture/` (370 kB) and the plugin prompts (562 kB) share 13.6% of their words word for word (for example `writers.md` and `project-files.md`, 269 words in one run); 26 test files read plugin prompt text.
- Eval cost facts (2026-12-14): the v0.21.0 full suite ran 186 cases, 1 run each, for $200.16 (`evals/results/v0.21.0-full`); 29 cases are `core`.

## Milestones

| ID | Slug | Type | Rigor | Goal | Scope sketch |
|---|---|---|---|---|---|
| M-034 | budget-guard | guard | lean | Each command's prompt load is measured and capped by the free checks, and the rules and the eval baseline are in place before the first cut, so each later milestone shows its saving and its eval change | A token cap per command (SKILL.md plus its always-read references) in the free checks, at today's sizes (B-027); a measure of which project files each command reads (B-030); `architecture/prompt-rules.md` takes the R-010 points (D-06), with the lint rules that today's text already passes; the baseline eval run recorded (D-04). Out: any cut of plugin text; the lower caps (M-040) |
| M-035 | one-home | feature | strict | Each shared plugin text has one home, so a later cut is one edit and no copy drifts | One copy with a pointer, or a lint rule where an agent needs its own copy (B-238, B-153); the safety lines as a short core equal in each agent file and a session part in `start.md` and the `AGENTS.md` block (B-239); the `rotate` rule for a tracked secret file decided and aligned in `review.md`, `agents/reviewer.md`, and `architecture/principles.md` (B-100). Out: wording cuts (M-039, M-040) |
| M-036 | spec-pointers | docs | lean | The spec holds the contracts and their whys, and a spec line that restates a prompt rule points to the plugin file, so the audit edits each rule once (D-03) | `.specstral/architecture/` area files that restate plugin wording; `AGENTS.md` text on the source of truth, when it changes. Out: the growth brake and the area-file splits of the "Living file size" row (B-203, B-208, B-214) |
| M-037 | reference-split | feature | strict | A session reads only the parts of `build-rules.md` and `review.md` that its rigor, unit type, and mode need, so a `lean` build, a small quick, and a non-workspace session load less (D-05) | A core part and parts by rigor and unit type (strict lenses and panels, design, spike, live write, uat fix); the workspace text of the core references in workspace-only files (B-111, B-028); a quick of 3 ACs or fewer reads only its parts (B-029); the `start.md` wording that broke `define-approve` and `quick-insist-interface` (B-102). Out: a CLI pointer to the current step (D-05) |
| M-038 | skill-bodies | feature | lean | Each skill body fits its 12,000-char cap with room to grow, and keeps its invariants near the top for compaction | Step detail of the `review`, `setup`, `triage`, `uat`, and `define` skills moves to reference files (B-156, B-204, B-231); the triage input rules get their own reference. Out: wording cuts (M-039) |
| M-039 | audit-sessions | feature | lean | The skills and references hold only what a session needs from them, by the new prompt rules, with no eval case worse than the baseline (B-236, D-02) | Each skill and reference judged by its reader; cut rules the model follows unprompted, step lists, verify and thinking lines; the contracts (sections, frontmatter, IDs, CLI calls, gates) and the lint-equal safety lines stay. Out: agent files and template comments (M-040) |
| M-040 | audit-agents | feature | lean | The agent files and template comments hold only what their reader needs, and each command's token cap drops to its new size (B-236, D-02) | Each agent file judged by its model and effort (scope, stop, and real-check lines stay for Sonnet agents); the 93 guidance comments of the 17 templates; the caps of M-034 lowered to the result. Out: the model roles (B-059, B-242) |
| M-041 | unit-sizes | feature | lean | The caps of a quick, a milestone, and an initiative rest on the records of finished units, so a unit is as big as the models handle well (B-237) | Measure the AC counts, fix rounds, and findings of the finished units and the ideas that `quick` routed away; decide each cap; change `routing.md`, `work-units.md`, and the eval cases at the caps (`quick-route-away`). Out: parallel units (the `## Later` worktree row) |

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | The initiative takes B-030, B-153, B-100, and B-102 with its roadmap row | The user's choice in batch 1: B-030 is the project-file half of the B-027 budget, B-238 names B-100 as a drift of the kind it removes, and B-111 moves the `start.md` text of B-102 | The `## Next` row "Living file size": it is about project files in all projects, and stays the next row |
| D-02 | Evidence-led cut: a rule leaves when the audit shows a model follows it without the text, and stays when an eval or a record shows it was needed; each command's token cap is set at the result | The user's choice: B-102 shows that one wording trim broke two cases, and the vendor guidance measures each cut against a baseline | A size target first (for example 30% less per command); structure only (one home and the rigor split, no wording audit) |
| D-03 | The spec holds the contracts and their whys; the plugin holds the wording of behavior; a spec line that restates a prompt rule becomes a pointer to the plugin file (B-240) | The user's choice: the spec stays the source of truth for the contracts (`AGENTS.md`), and a wording cut is one edit | The spec keeps every rule with a lint that the plugin agrees; the plugin is the source of behavior rules and the spec keeps only the CLI and file contracts |
| D-04 | A baseline eval run before the first cut (every case once, or the v0.21.0 runs reused for the cases unchanged since), the reached cases after each milestone with 3 runs for a case that drops, and the full suite before the release; estimate about $1,000–1,600 in all, about $200–350 over smoke runs only | The user's choice in batch 2: without a before, a drop after a cut cannot be told from one that was there; `testing.md` compares several runs, never one | B-241 end-state graders first (a large first milestone, about $200–400 more); smoke runs per milestone only |
| D-05 | Split `build-rules.md` and `review.md` into a core part and parts by rigor and unit type, and the workspace text into workspace-only files; a skill reads a part only when its condition holds (B-111); B-028 is met this way, with no CLI pointer | The user's choice in batch 2: no CLI change, and the two files are the largest loads (about 7k tokens each, B-111) | The CLI names the reference of the current step (a new output contract); both, the CLI pointer later |
| D-06 | `architecture/prompt-rules.md` takes the R-010 points before the audit: a plugin file is judged by its reader (session or agent, model and effort); "never" gets its scope and reason; no thinking or verify lines for Opus readers; the scope, stop, and real-check lines stay for Sonnet agents, the named early stops for unattended runs, and the confirmation rules everywhere | The user's choice in batch 3: the four pages that the user named say this, and the prompt lint can check part of it | Audit against today's rules, with R-010 as a guide only |
| D-07 | A new `testing.md` risk, "a prompt cut removes a rule that a session or agent needs", at P 2 × I 2 = 4 | The user's choice in batch 3: the baseline evals (D-04) catch a drop, which costs a fix, not harm; a milestone that touches the safety lines is `strict` through the existing rows of 6 | P 3 × I 2 = 6, which makes every cut milestone `strict` |
| D-08 | Eight milestones, M-034 to M-041: the guard and baseline first, then the copies (plugin, then spec), the splits, the two audits, and the unit caps last | The user's choice at the split: the copies go first so the audit edits each rule once, and the two safety-heavy moves each get a `strict` milestone of their own | Six milestones (skill bodies folded into the reference split, one audit); six milestones with unit sizes and the spec pointers in a new `## Next` row |

## Risks

- A cut removes a rule that a session or agent needs (`testing.md`, P×I 4): the baseline run and the reached cases after each milestone (D-04); a rule that an eval or a record shows was needed stays (D-02).
- A move drops a safety rule (secrets, live write, workspace; `testing.md` risks of P×I 6): M-035 and M-037 are `strict`, and the lint-equal safety lines stay out of the audits.
- Eval spend runs over the estimate (about $1,000–1,600): each session asks for its cost cap before its first eval run (`testing.md` `## Rules`).
- Trace-pattern graders false-fail on changed wording (B-241 class): a drop gets 3 runs, and a grader fault becomes a backlog row, not a prompt change.
