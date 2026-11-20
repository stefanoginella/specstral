---
id: R-002
title: Token cost and model fit of Specstral and 11 other tools
date: 2026-11-18
---

## Summary

Question: how does Specstral 0.2.0 compare with 11 other spec-driven or workflow tools for coding agents, in size, context-token cost, and fit for frontier models, and what must Specstral learn from it?

Answer: Specstral is mid-size (65k tokens of prompt text; the range is 7k to 853k). Its session start is one of the 5 lightest (about 0.8k; a test caps it at 1,000). Its cost per feature is high: about 75-125k framework tokens for a small feature, 180-240k for a normal one (3 milestones, lean), and 450-550k at strict. Of the 6 tools with a separate code review, only Compound Engineering and GSD cost more for a normal feature. The cause: each command loads 8-18k of skill and references at its start, a normal feature takes 9 sessions, and each session reads 6-9k of project docs again. Specstral leads on enforcement in code (test-first by a hook and the CLI, a prompt lint, 66 eval cases, a model and an effort per agent role) and has the fewest human gates of the reviewing tools (2). Its weak points: 1 host (the others: 1 to about 50, most 8 or more) and the cost per feature.

Lessons, as backlog rows: a token budget per command (B-027), references loaded by step (B-028), a lighter `quick` (B-029), a measure of the docs read back (B-030), enforcement in the CLI and git before the Codex port (B-031), a prose cut at each model release (B-032). B-033 proposes a research command.

Limits: tokens = characters ÷ 4. Sizes are measured. Session totals are estimates from file sizes; no session was run. `## Details` holds the tables.

## Details

### Method

- 6 research agents (Sonnet 5.5, medium), one per tool group, on 2026-11-18. Each cloned the repo (latest release tag, else the default branch) and read it. Nothing from a repo was run: an installer was read, not started.
- Token rule, the same for all tools: tokens = characters ÷ 4. `M` = measured from file sizes. `E` = an estimate from measured parts.
- Framework cost = what the tool puts in context: skill, command, reference, and agent-file loads; the brief of each spawned agent; the session-start cost times the number of sessions; CLI and script output; and the tool's own docs read back (plan, spec, tasks, report). Not counted: source-code reads, diffs, model output, and the cached context that each turn sends again.
- Small feature: 1 slice, from plan to reviewed code, on the tool's default path.
- Normal feature: an existing project that is set up; 3 slices (milestones, phases, or stories), about 4 acceptance criteria and 4 tasks per slice (12 tasks); the default path; through the tool's review, if it has one, to merged code.

### Tools and versions

| Tool | Version measured | Stars | Last push | License |
|---|---|---|---|---|
| Specstral | 0.2.0, commit 32f8813 | 0 | 2026-11-16 | none yet |
| BMAD Method | `main` e435a22 (v7 alpha; stable is v6.12, not measured) | 55k | 2026-11-18 | not detected by the GitHub API |
| Superpowers | v7.0.2 | 320k | 2026-11-03 | MIT |
| GSD (Get Shit Done) | v1.42.3 | 64k | 2026-05-31 | MIT |
| Spec Kit | v1.4.2 | 150k | 2026-11-17 | MIT |
| OpenSpec | v2.1.0, core profile | 75k | 2026-11-18 | MIT |
| cc-sdd | v3.1.0, skills mode | 4k | 2026-10-22 | MIT |
| Agent OS | v3.0.0 | 6k | 2026-10-07 | MIT |
| Taskmaster | v0.20.0 | 28k | 2026-04-28 | not detected by the GitHub API |
| Compound Engineering | v3.38.2 | 26k | 2026-11-18 | MIT |
| SuperClaude | v4.3.0 | 24k | 2026-09-27 | MIT |
| CCPM | `main` 0bcfabb | 8k | 2026-11-04 | MIT |

The last 3 tools were picked by a search for the most used tools not in the user's list. Not picked: an agent catalog with no workflow, 2 stale spec-workflow tools, and an extension for another host.

### Size and session start

Prompt text = the text that can enter context (skills, commands, agents, references, templates). Session start = what is in context before a command (`M` for file sizes; the listing format of the host is an estimate).

| Tool | Prompt text shipped | Code (not in context) | Session start |
|---|---|---|---|
| Agent OS | 7k | 9k bash | 0.1-0.2k |
| CCPM | 9k | 12k bash | 0.4k |
| Taskmaster | 20k | about 348k (with tests) | 10.5-12.5k (35 MCP tool schemas about 6k, `CLAUDE.md` 3.3k); 4.5k with the CLI only |
| OpenSpec | 29k (46k with all 12 skills) | 535k | 0.5k |
| Spec Kit | 39k (57k with its scripts) | 840k | 0.5k |
| cc-sdd | 60k installed (rules copied into 13 skills) | 22k | 1.5k |
| Specstral | 65k (49 files) | 36k CLI source | 0.7k; the host reports 0.84k; cap 1,000 |
| SuperClaude | 99k | about 32k | 4-5k (with 2 MCP servers) |
| Superpowers | 108k (about 80k is prompts) | about 26k | 1.5k (a SessionStart hook adds 0.85k) |
| BMAD | 226k (643k with Python and viewers) | 279k | 2.1k (28 skill descriptions) |
| GSD | 657k (67 commands, 33 agents, 103 workflows) | about 1.0M | 3.2k (its installer says about 12k for a full install) |
| Compound Engineering | 853k (38 skills, 397 files) | 617k scripts | 3.5k |

Specstral session start in parts: the `AGENTS.md` block 0.36k (M), 6 agent descriptions about 0.3k (E), no SessionStart hook, no MCP. All 9 skills are user-only, so the host does not list them.

### Cost per feature

All totals are estimates (E), in tokens of framework cost.

| Tool | Small feature | Normal feature | Sessions (normal) | Agent spawns (normal) | Separate code review |
|---|---|---|---|---|---|
| Agent OS | 5-11k | 15-25k | 3 | 0 | no |
| SuperClaude | 8-16k | 28-50k | 2 | 3-6 | no |
| OpenSpec | 21-33k | 28-64k | 3-5 | 0 | no (a self-check skill) |
| CCPM | 17-25k | 45-80k | 4 | 8-14 | no |
| Spec Kit | 30-50k | 60-92k | 2-4 | 0 | no (a doc check before code) |
| BMAD | 15-25k (quick track) | 65-140k | 4 | 15 | yes |
| Taskmaster | 15-22k + 10-25k on its own API | 80-120k + 40-55k on its own API | 4 | 0 | no |
| Superpowers | 26-38k | 90-130k | 2 | 26 | yes |
| cc-sdd | 55-95k | 150-230k | 3 | 28-32 | yes |
| Specstral, lean | 75-125k | 180-240k | 9 | 3-13 | yes |
| Compound Engineering | 130-250k | 260-420k | 4 | 15-22 | yes, a reviewer swarm |
| Specstral, strict | not estimated | 450-550k | 9 | about 36-60 | yes, with verifier panels |
| GSD | 40-48k (quick), 125-180k (full loop) | 480-700k | 13 | about 24 | yes |

How the cost grows:

- Per task: Superpowers (5-7k per task: 1 implementer and 1 reviewer spawn), cc-sdd (10-12k per task), Taskmaster (about 2.5k per task), CCPM (6-8k per issue).
- Per slice: Specstral (about 45-60k per milestone at lean), BMAD (about 25k per story), GSD (140-230k per phase), Agent OS (about 6.5k per slice).
- Mostly fixed: Compound Engineering (about 290k fixed + 6k per unit), Spec Kit (about 48k fixed + 12k per implement session), OpenSpec.
- Session start that repeats: Taskmaster pays 42-50k of its normal feature for MCP schemas and `CLAUDE.md` in 4 sessions.

### Specstral cost in parts

Per command, on the normal path (M): the SKILL.md and the references that it always reads.

| Command | Tokens | Always-read references |
|---|---|---|
| `status` | 1.6k | start |
| `handoff` | 2.0k | start |
| `setup` | 7.1k | start, close, setup-docs, setup-host |
| `plan` | 8.0k | start, close, agents, interview, writers |
| `define` | 8.5k | start, close, agents, interview, test-quality |
| `release` | 8.5k | start, close, review |
| `build` | 13.3k | start, close, agents, build-rules, review, test-quality |
| `uat` | 14.7k | start, close, agents, build-rules, review, test-quality |
| `quick` | 18.3k | start, close, agents, build-rules, review, test-quality, interview, routing |

On-demand references: `design.md` 5.5k (design milestones), `visual-check.md` 1.5k (UI changes), `explore.md` 1.3k (an accepted explore).

Normal feature at lean, 9 sessions (`plan`, then `define` + `build` for each of 3 milestones, `uat` on 1 milestone, `release`):

| Part | Tokens | M or E |
|---|---|---|
| Main-context prompt loads: 31.2k fixed (`plan`, `release`, 1 `uat`) + 21.8k × 3 milestones | 97k | M |
| Agent spawns: 3 reviewers (about 8k each with their reads), 0-10 more (re-reviews, researchers) | 25-60k | E |
| Project docs read back: 6-9k per session (constitution, testing, architecture and 1-2 area files, `AGENTS.md`, the initiative plan, the spec, the report) | 45-65k | E, from this repo's files |
| Session start (0.7-0.84k × 9) and CLI output (about 1k per session) | 15-17k | E |
| Total | 180-240k | E |

- The largest single session is about 30k. Why this matters: no session comes near a context limit, so the cost is money and time, not quality.
- Strict adds, per milestone: 1 test-writer, 1 implementer per task, 1 checker, 5 or more lens reviewers, and verifiers (12-20 spawns, about 85k). Main-context loads stay about the same.
- This repo's docs are larger than those of a small project (initiative `plan.md` 2.7k, a `spec.md` 1.9-2.1k, a `report.md` 1.8k), so the docs part can be high. The other tools' docs were estimated from templates, which makes their totals lower by the same effect.

### Fit for frontier models

| Tool | Model and effort per role | Prompt style | State owned by code | Prompt evals | Review |
|---|---|---|---|---|---|
| Specstral | both, from `config.yaml` `agents:` | goal, invariants, done-when, a "Why" per rule; a lint rejects uppercase emphasis and personas | yes: the CLI owns states, IDs, and approval hashes; a hook blocks edits to AC tests | 66 eval cases, a prompt lint, an always-on budget cap | 1 combined reviewer at lean; at strict 1 reviewer per lens, verifier panels that do not see the lens confidence, a quote check |
| Compound Engineering | model tiers per role; the session effort is passed on; effort keys in config | long prose, reviewer personas, almost no uppercase emphasis | partly (scripts) | judged persona evals, skill tests | a parallel reviewer swarm, an adversarial reviewer, validators, optional review by another vendor's model |
| GSD | model profiles per agent; effort only on Codex | long (agents 4-12k each), XML scaffolding, a role line, "MANDATORY" blocks, few-shot examples | yes (`gsd-sdk` CLI, hooks) | size-budget and structure tests, no outcome evals found | plan-checker, verifier, and code-reviewer agents |
| BMAD v7 | none; reviewers run at the session's model | terse build steps, 6 named personas, light emphasis, a 0.4k stub skill that loads 1 step file at a time | yes (Python: setup, tickets, render) | trigger evals for some skills, none for the build flow | context-free lens reviewers; 1 lens asks for "at least N" findings |
| Superpowers | model per task ("the least powerful model that can handle each role"), no effort | medium length; the bootstrap uses `<EXTREMELY-IMPORTANT>` and "Iron Law" blocks | partly (scripts keep the ledger and the review diff out of the main context) | skill pressure tests with subagents | a fresh reviewer per task, then a whole-branch review |
| cc-sdd | advice only (Opus to plan, Sonnet to implement) | long, `<instructions>` tags, light emphasis | no (the model edits approvals and checkboxes) | none | a fresh reviewer per task |
| Spec Kit | none on the default path | long; 5-15 uppercase MUST per command; about 1k of hook boilerplate twice per command | partly (scripts) | structure tests only | none |
| OpenSpec | none | prose steps, little emphasis, a 1.1k guard block repeated in each skill | yes (the CLI serves the instructions of 1 artifact at a time) | parity tests only | none |
| Taskmaster | model roles for its own API calls only | long rules, boilerplate commands | yes (tasks, dependencies, status) | none | none |
| Agent OS | none ("Frontier models manage task delegation on their own") | terse | no | none | none |
| SuperClaude | none | persona and flag lists, short checklists | no | none | none |
| CCPM | none | terse; a "Script-First Rule" for deterministic work | partly (bash reports) | none | none |

### Other stats

| Tool | Hosts | Commands or skills / agents | Human gates (small feature) | Test-first | Brownfield | User needs |
|---|---|---|---|---|---|---|
| Specstral | 1 (Claude Code) | 9 / 6 | 2 (+1 on a scope change or live write) | enforced: AC tests committed first, red run recorded by the CLI, a hook blocks later edits | yes (`setup` on an existing repo, doc fates) | Node 24+, git, `gh` |
| BMAD | any host with skills | 28 / 6 personas | 1 (+0-3) | by prompt | yes (project context, deep recon) | uv, Python 3.11+, Node for the installer |
| Superpowers | 11 | 15 / 0 (4 subagent templates) | about 3 | by prompt ("Iron Law") | no own mode | bash |
| GSD | 16 | 67 / 33 | 4-5 (1-2 in quick) | opt-in | yes (`map-codebase`) | Node 22+ |
| Spec Kit | 44 | 9 / 0 | 0 (each command is user-run) | optional | same flow | Python, bash |
| OpenSpec | about 50 | 6 / 0 | 0 | no | yes (delta specs) | Node 22+ |
| cc-sdd | 8 | 17 / 0 (3 subagent templates) | 3 | by prompt | yes (gap check, steering) | npx for the install |
| Agent OS | several | 5 / 0 | 5-6 confirmations | no | yes (standards from existing code) | bash, git |
| Taskmaster | 9 | 47 commands + 35 MCP tools / 0 | 0 | no (a `testStrategy` field) | partly | Node 18+, an API key |
| Compound Engineering | 14 | 38 / about 40 persona files | 3-5 | partly ("the smallest focused failing test") | yes (repo research agents) | bash, python3, `gh` |
| SuperClaude | 1 | 30 / 20 | 2-3 | no | partly | Python or the plugin; npx for MCP |
| CCPM | any host with skills | 1 / 0 | about 5 | no | weak | bash, git, `gh` |

### Lessons for Specstral

1. A cost with a test stays small (B-027). `scripts/check-budget.ts` caps only the always-on cost (1,000 tokens), and there Specstral is among the lightest. No test caps the load of a command, and there it is heavy (`build` 13.3k, `uat` 14.7k, `quick` 18.3k). GSD has a size-budget test for its agents. The feedback loop (R-001) would give the real numbers.
2. Load by step, not by command (B-028). `build` reads `review.md` and `test-quality.md` before code exists. BMAD loads a 0.4k stub and then 1 step file at a time. OpenSpec asks its CLI for the instructions of the current artifact. Superpowers keeps the review diff out of the main context with scripts. The Specstral CLI knows the state, so it can name the reference of the current step. A limit to keep: invariants stay near the top of a skill, because only its first part comes back after compaction (`architecture/prompt-rules.md`).
3. The small path must be the cheap path (B-029). `quick` loads more prompt than any other command. BMAD routes by size in 1 command ("100 lines or fewer: oneshot") and stays at 15-25k for the full small feature.
4. Sessions and docs repeat (B-030). A normal feature takes 9 sessions; each reads `start.md`, `close.md`, and 6-9k of project docs again. Docs read back are 45-65k of the 180-240k.
5. Enforcement in the CLI and git moves to a new host; a host hook does not (B-031). Most competitors support 8 hosts or more. Test-first by a PreToolUse hook is the strongest difference from the other tools, and it is the part that works only in Claude Code.
6. The field moves to less prose (B-032). Agent OS v3 went down to 7k. CCPM became 1 skill. BMAD v7 moved to stub skills. Specstral's reference files are 4-5.5k each.
7. Popularity does not follow rigor. The 3 tools with the most stars have 0 gates or rules by prompt only, and few needs to start. A weak signal: stars also come from the author's audience and the age of the tool.
8. This research had no command (B-033): R files are written by `setup`, `plan`, `define`, `uat`, `build`, and `quick`, and this one came from a plain session.

### Limits

- Characters ÷ 4 is not the tokenizer of a model. It is the same rule for all tools, so the order holds better than the numbers.
- Session totals are estimates. The agents did not run a session, and they assumed the number of sessions, spawns, and fix rounds.
- The work was done in the Specstral repo, and the Specstral agent read Specstral's own docs about its design. The Specstral numbers also use real project files, where the others use templates.
- Compound Engineering: the totals count the references that the path names. With all references of each skill, the main context alone is 644k.
- BMAD is the v7 alpha. GSD's default branch is past the measured tag. Taskmaster v0.20.0 is the latest tag that the agent found.
- Gate counts and review descriptions come from the prompt text, not from a run.

## Sources

All repos were read on 2026-11-18, each at the version in `### Tools and versions`.

- Specstral: this repo at commit 32f8813; `claude plugin details` for the always-on cost.
- BMAD Method: https://github.com/bmad-code-org/BMAD-METHOD
- Superpowers: https://github.com/obra/superpowers
- GSD: https://github.com/gsd-build/get-shit-done
- Spec Kit: https://github.com/github/spec-kit
- OpenSpec: https://github.com/Fission-AI/OpenSpec
- cc-sdd: https://github.com/gotalab/cc-sdd
- Agent OS: https://github.com/buildermethods/agent-os
- Taskmaster: https://github.com/eyaltoledano/claude-task-master
- Compound Engineering: https://github.com/EveryInc/compound-engineering-plugin
- SuperClaude: https://github.com/SuperClaude-Org/SuperClaude_Framework
- CCPM: https://github.com/automazeio/ccpm
- Stars, last push, and license: the GitHub API (`gh api repos/<owner>/<repo>`), 2026-11-18.
