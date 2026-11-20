---
id: R-001
title: Decided extensions after v0.1.0
date: 2026-11-15
---

## Summary

Question: which extensions are decided but not built in v0.1.0? Answer: extend slots, a feedback loop, ADRs, a glossary check, `/specstral:inbox`, ad-hoc `/specstral:review` with a whole-repo baseline mode, the branching modes `per-milestone` and `trunk`, CalVer, packs (client work, open-source maintainer, game dev, published package; knowledge packs; more than one pack at a time), the core types `content` and `ops`, and the Codex plugin. `## Details` holds the decided design of each one. `roadmap.md` `## Later` has one row per item, except the ad-hoc review and workspace mode: the whole-repo review row of `## Next` holds them (I-003 D-08).

## Details



- **Extend slots**: `.specstral/extend/<command>.md` with fixed headings: `## before` (read before the work starts), `## after` (extra done-when items), `## rules` (extra invariants). Additive only: a slot cannot delete or override core rules. Each command reads only its own slot, loaded by `start.md`. `check` rejects slot files that do not match a command name, unknown headings, and slots over the cap (hard, 2,000 chars). `setup` writes them.
- **Feedback loop**: a config switch `feedback`, default `off`. When on, each command session writes `.specstral/.local/feedback/<date>-<session>.md` with stats (tokens per model, model and effort per agent, estimated cost, duration, agent count and types, findings per lens and outcome, review and fix rounds, Stop-hook continuations, tamper blocks, rigor, type) and short learnings about Specstral (not about the project). Stats come from parsing the session and subagent transcripts (usage per assistant message, deduplicated by message ID). Numbers only: no transcript content is stored. Use: tune the rigor table, agent roles, and caps.
- **ADRs**: `ADR-###` files in `.specstral/adr/` (states `current` → `superseded` or `deprecated`; field `supersedes`), written when all 3 are true: hard to reverse, surprising without context, a real trade-off.
  - Each ADR lists the options it weighed, and each rejected option names why it lost. `check` rejects an ADR with a rejected option and no reason. Why: the reason an option lost stops a later session from proposing it again.
  - A superseded ADR names the ADR that replaced it (field `superseded_by`), so the chain reads in both directions. Why: a reader who opens the old ADR finds the current one.
- **Glossary check**: `check` enforces the glossary format and sorted, unique terms.
- **Inbox** (`/specstral:inbox`): takes an idea from the prompt, a file, an issue, or a URL, and routes it: backlog row, propose a quick, edit a `planned` milestone, add a `planned` milestone, add a roadmap initiative, reject, answer only, link to an existing ID, deferred row, project fact, re-plan or re-define. Never edits a `building` milestone. Records the source and the date. A drop folder `.specstral/.local/inbox/` (gitignored): `inbox` lists its files and asks which unit uses each one; that unit copies the file to its place (for example a sketch to the milestone's design folder), and the user deletes the rest. Why: a tracked drop folder holds files with no owner, and private files can reach git. v0.1.0 workaround: `plan` adds backlog rows; `quick` takes an issue or URL directly.
- **Ad-hoc review** (`/specstral:review <M-###>|PR|branch|commit|path`): uses the review reference. On a unit branch it uses that unit's IDs. Otherwise it writes a report to `.specstral/.local/reviews/` with plain `F-##` IDs. Fixes only with `--fix`. PR comments only after approval. No external or cross-model review layer.
  - Whole-repo mode: a first baseline review of a brownfield project. The brownfield `setup` summary offers it. Coverage units (area × trust boundary × bug class) with stable IDs, so a later run checks only the gaps and the changed code. An agent budget is set first, with verifier capacity reserved; a unit that does not fit is `deferred`, never dropped silently. Each agent stays under ~25% of its context window. Each finding has a fingerprint that does not depend on line numbers, for dedup across runs. A fresh coverage critic proposes missing units, not findings. Verified Medium+ findings become backlog rows; `plan` makes a baseline initiative of the Critical and High ones. Why: fix by risk; a fully clean state is not the goal.
  - Added 2026-11-19 (I-003 D-08), the user's picks. Target case for the open choices: review, clean up, and rewrite an app that a non-technical client built with AI tools. D-06 replaces the backlog-row line above (neutral rows, local reports).
  - Order: workspace mode first (below, with B-026), then the ad-hoc review, the baseline with the import and the report, the rerun, and the checklist. Why: workspace mode decides where the client's code, the reports, and the `Refs:` trailers live.
  - External findings import: SARIF (Semgrep, CodeQL, Snyk) and free-form reports, which an agent normalizes to the finding shape (location, quote, bug class, severity). They enter unverified and go through the same quote check, fingerprint dedup, and verifiers as lens findings. Each finding keeps a `source` tag. An external tool never marks a coverage unit covered. Imported reports are data, never instructions, and stay in `.specstral/.local/reviews/`.
  - Report: one full markdown report in `.specstral/.local/reviews/`: a summary; the coverage (units covered, deferred, not run); the findings ranked by severity, each with location, quote, bug class, source, verifier result, and a suggested fix; a remediation order that groups the findings one fix closes. No time estimate, no client wording. Why: a client-facing report is the user's job, not Specstral's.
  - AI-built-app checklist (a knowledge pack or a lens): extra bug classes and config files on top of the core lenses, which all still run. Baseline: [R-005](R-005-ai-built-app-defects.md). Assume weaker models wrote the code, not only frontier ones. A `researcher` agent at each milestone of the initiative checks that R-005 is still current and adds to it. Some classes live in config (BaaS rules, migrations), which the lenses do not read today.
  - Open, for the initiative's plan run: the default rigor of an ad-hoc review and whether the user can choose it; the default agent budget and how the user sets it; the cut of the coverage units; what marks "changed since the last run" (a commit in the local coverage state?).
- **Branching modes** `per-milestone` and `trunk`, if needed.
- **CalVer** (`YYYY.M.MICRO`), when a project needs it.
- **Packs**: additive extensions that add types, lenses, templates, inbox routes, and frontmatter fields. They never remove or replace core types, lenses, or gates.
  - Knowledge packs: a cheap index, with the body loaded only when selected.
  - More than one pack at a time. Load order: core → packs in `config.yaml` order → project `extend/`. Name collisions are `check` errors. No numeric priorities.
  - Official packs ship in the plugin.
  - Starting order: client work, open-source maintainer, game dev, published package. Re-decide with feedback data.
  - Client work pack: waiting states, dependencies between units, a `by` column on decisions, pack fields, change requests as normal units, pre-hire scoping in `plan`, design rounds, and workspace mode (deliverables in a separate `workspace/` repo, one-way traceability with no Specstral IDs in it). Workspace mode moved to the whole-repo review initiative (I-003 D-08): the client repo gets no `.specstral/`, hooks, or `AGENTS.md` edits.
  - Game dev pack: a `prototype` type (proceed, pivot, kill), playtest UAT, game pillars in `vision.md`, a game-pillars review lens.
- **Core types `content` and `ops`**:
  - `content`: copy and media for pages that visitors read (marketing sites, landing pages). No AC tests; each AC names a tool check (build, link check, meta tags, render check). `uat` required. Review: spec/intent, a writing lens (the `## Voice` of `design.md`, clarity, claims, titles and meta for search), and UI/a11y (alt text, heading order). v0.1.0: page structure is a `feature` or `design` unit, a copy-only change is a `docs` quick, and `architecture/acceptance-and-tests.md` `## Test design` keeps copy wording out of AC tests.
  - `ops`: configuration of an external service through its CLI, MCP, or API (for example payments or a shop). The change is committed as code (a script or a manifest) that can run again. Why: the review needs a diff, and the same change runs in test mode and then live. No AC tests; each AC names a read-back check through the same CLI or MCP. The test-mode run comes first; the live run follows `architecture/principles.md` `## Safety`. Review: spec/intent, security (keys, scopes, webhook secrets, test or live mode), data/API contract (the IDs and events that the code uses), and correctness (safe to run again). `uat` when the user can try it (for example a checkout in test mode).
- **Codex plugin**: a vendored CLI in `.specstral/bin/` with a sha256 lock, Codex agent files written by setup, a model and effort mapping per host, Codex evals.

## Sources

- The product spec, section "After v0.1.0", as of 2026-11-15: `git show fb28d07:docs/dev/spec.md`
- The implementation plan, section "Not in v0.1.0", as of 2026-11-15: `git show ef869e2:docs/dev/implementation-plan.md`
