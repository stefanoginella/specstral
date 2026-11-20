---
id: R-006
title: Feedback triage, November 2026
date: 2026-11-20
---

## Summary

Question: the user's feedback after the v0.3.0 release, in 14 points (setup, build review, uat, handoff, research files, design milestones, prompts, models): what is true today, and where does each point go? Answer:

- Quicks: `uat` lists only the checks that need a person (7 uat sessions had 44 manual actions, about 68% already covered by tests, evals, or files the session could read); `setup` takes a settings text on a rerun and shows its defaulted settings (no separate deep mode); a committed `R-###` file is a record and is never edited.
- Backlog: B-059 model roles and the `fable` alias (the user allows Fable in Specstral, 2026-11-20), B-060 a model matrix and a host-prompt conflict audit, B-061 `handoff` outside a Specstral project and a focus that scopes the file, B-062 the combined lens yield per lens, B-063 a validity date for research files.
- Later: interface design for projects without a UI (command and API shape), likely a new milestone type.
- Answers only: `handoff` runs any time in a Specstral project and already takes a focus; Later rows are initiatives for `plan`, backlog rows are small items that `release` triages.

## Details

### uat: manual actions

Seven sessions ran `/specstral:uat` (M-003 to M-006, M-010 to M-012). Read from the session transcripts on 2026-11-20.

| Session | Unit | Manual actions | Automatable | Signal |
|---|---|---|---|---|
| eedaad39 | M-012 | 4 | 4 | "can't figure out how to test ACs"; the session then scripted all 15 checks |
| 0058330b | M-010 | 6 | 0 | live runs: does the turn end after a text batch; found a real defect |
| 2611569b | M-011 | 7 | 4 (the other 3 had eval cases) | "these UAT tests what eval/smoke already tested? … How useful is it that I run them manually?" |
| b68d03a4 | M-006 | 8 | 7 | the same question; one real build run kept |
| 076a5457 | M-005 | 6 | 5 | the same question; the session answered "Mostly, yes"; the popup readability became M-010 |
| e3352acd | M-004 | 8 | 6 | the GitHub release path and the popup readability found 3 real issues |
| b017ef9e | M-003 | 5 | 4 | batch-2 wording was the one human item |

- 44 actions in total, about 6 per session; about 30 were covered by unit tests, eval cases, or output the session could read itself.
- The human value was in live, interactive checks: how a question looks on screen, whether a turn ends where it should, a live service (GitHub), and design.
- Cause: `plugin/skills/uat/SKILL.md:36` asks for "one item per AC, in the user's words", with no filter for ACs that a check already proves. Also: `plugin/skills/define/SKILL.md:44` sets `uat: yes` for any change to CLI output, which pulled internal milestones (M-011, M-012) into uat; and this repo's manual check (`.specstral/testing.md` `## Rules`, the manual check) moved from `build` into uat.
- Keep: `done` only after the user accepts (`plugin/skills/uat/SKILL.md:13`). When no item needs a person, acceptance is one question with the evidence.

### setup: deep and quick modes

- Today setup is already the quick mode: one interview batch with defaults, "Do not ask for other values" (`plugin/skills/setup/SKILL.md`, the batch rule). A rerun shows the current values, asks what to change, and changes only that (the rerun rule).
- Gaps: setup takes no argument, so `/specstral:setup set default_rigor to strict` has no rule (`plugin/references/start.md` defines the argument only for unit commands); `default_rigor` and `agents` are never shown to the user; a rerun also runs the doc fates, the line fixes, and the hook copy (cheap, and they ask only when they find something).
- A deep mode that asks each setting on its own goes against the one-batch rule, for about 6 settings. The need is met by the settings text on a rerun and one optional line in batch 1 that shows the defaulted settings.
- A settings argument is a new option, so the quick has rigor `strict` (`plugin/references/routing.md`).

### build: the combined lens

- `lean` units run 1 reviewer with the lens set `combined` (spec/intent, correctness, security, simplicity, test quality; `plugin/references/review.md` `## Invariants`). The reviewer prompt is about 16,600 chars; the brief's data (spec, diff) is the larger part.
- Yield in I-003 (`report.md` of M-003 to M-006, M-010 to M-012): 4 to 17 findings per milestone, most in spec/intent, correctness, and test quality; no security finding from the combined lens, and 4 simplicity findings in total.
- On the big diff of M-010 the reviewer only grep-checked some case files; the rule "a file that no reviewer read gets one more reviewer" caught it. The failure seen is coverage on a big diff, not a confused lens.
- In M-006 a separate `agent instructions` reviewer found 7 of the 10 findings, which says a focused lens on the main risk of a diff pays.
- Verdict: keep the combined lens. Decide a change only on the findings per lens from the feedback loop (R-001).

### handoff

- Any time and in any session of a Specstral project (`.specstral/architecture/commands.md` `## Flow`: "Any time: quick (on released work), status, handoff"). Outside a command, line 1 holds no command, and the user points the new session to the file.
- The focus argument exists: `/specstral:handoff [focus]`. Today it is the focus of the new session (`plugin/skills/handoff/SKILL.md`), not a filter on what goes into the file.
- Outside a Specstral project: `specstral status` prints `Next: /specstral:setup` and exits 0 (tried in an empty repo on 2026-11-20), so `handoff` runs and writes `.specstral/.local/handoff/`, which no `.gitignore` entry covers there. The file can reach a commit.

### Research files

- R files changed after their first commit: R-001 in 3 later commits (ADR rejection reasons, the whole-repo review move), R-003 in 1 (the devbox answers). R-001 works as a list of decided designs that keeps changing; a decided design is not a research result.
- Proposed rule: a committed R file is a record, and no command edits it; an update or a correction is a new R file whose `## Summary` names the file it replaces and why. Why: a later session must be able to trust the date of a finding.
- Validity: facts age at different speeds (model and tool facts in weeks, domain facts in years). A validity date per file, and a `check` or reader warning past it, is a new frontmatter field, so it waits for the research command (B-033).

### Design for projects without a UI

- Today `design` makes mockups, a token file, and `design.md`, and `plan` proposes it only before UI work (`.specstral/architecture/milestone-types.md`).
- A CLI or an API also has a shape that users meet: command verbs and nouns, flags, output and error formats, exit codes, help text; for an API, resource names, errors, pagination, versioning. A pick between directions and a review in uat fit it as well as a look.
- The artifacts differ: interface rules and sample transcripts (or request and response samples), no token file, no visual check, and another review lens (spec/intent plus interface consistency). A project with a web UI and an API needs both kinds.
- Leaning: a new milestone type (working name `interface`), with its own reference file, so a visual design session does not load the interface method and the other way round. Decide in `plan`.

### Prompts and the host system prompt

- No static check can prove that no Specstral prompt conflicts with the host's system prompt: the Claude Code system prompt holds model-specific parts, depends on the mode and the tools, and changes with each Claude Code release.
- Conflicts already handled: the host scratchpad (`plugin/references/start.md`: temporary files never go in "a session scratchpad of the host"); background waits and polls (M-012).
- To watch: host guidance to publish reports as web pages, while Specstral writes files; "commit only when the user asks" and "branch first" against setup's commit on the default branch; Fable 5.2 reads "never" as absolute (source 1), and Specstral's prompts use it often.
- Gap: the session runs on the user's model, but the evals pin one `--model` (`.specstral/architecture/evals.md`). A model matrix run of the smoke suite at each model or Claude Code release finds what a static audit cannot.

### Models and effort

- The `lean` role covers the implementer and the reviewers at one value (`opus medium` in the template and in this repo). Reviews gain most from medium to high effort (source 1; this repo's `AGENTS.md` asks `high` to review). Split the review roles from the implement roles.
- The `checker` runs at the `strict` role (opus high here), and its work is mostly to run commands and compare results; Sonnet may be enough. Measure first.
- This repo's `strict_deep: opus xhigh` has no measured gain; source 1 keeps `xhigh` for the work where a gain was measured.
- The user allows Fable in Specstral (2026-11-20). Today `.specstral/architecture/project-files.md` `## config.yaml` allows only the aliases `opus`, `sonnet`, and `haiku`.
- Where Fable 5.2 gives the most, two options:
  - A: the session of `/specstral:build` on a `strict` milestone, at effort `high`. Source 1 recommends it for long unattended runs "where nobody needs frequent updates", and as a planner and orchestrator of other models. The session runs on the user's model, so this needs only a recommendation, no new role.
  - B: the `strict_deep` verifiers of High and Critical findings: few short calls where a wrong verdict costs the most. Not the security lens: source 1 says cyber work can end with a refusal.

### Later and backlog

- `## Next` and `## Later` hold initiatives, which go through `plan`; Later has no date or order. `## Backlog` holds `B-###` rows: small items, leftover findings, `Rule:` proposals; `release` keeps, rejects, or promotes each (`plugin/templates/roadmap.md`, `.specstral/architecture/release-and-quick.md` `## release`).
- Rule of thumb: work that needs `plan` (more than one milestone, or a new concept) is a Later row; work that fits a quick or one milestone is a backlog row. By it, B-035 and B-043 to B-046 are initiatives.

## Sources

1. Prompting Claude Fable 5.2, Anthropic docs, https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-fable-5-2 (read 2026-11-20).
2. Claude Code session transcripts of this repo: the uat sessions eedaad39, 0058330b, 2611569b, b68d03a4, 076a5457, e3352acd, b017ef9e (read 2026-11-20).
3. I-003 milestone reports: `.specstral/initiatives/I-003-brownfield-adoption/milestones/*/report.md` `## Findings`.
4. `git log -- .specstral/research/` (2026-11-20).
