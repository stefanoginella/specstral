---
id: I-004
title: whole repo review
status: active
---

## Summary

The whole-repo review, for the user who reviews, cleans up, and rewrites existing apps, the target case a client's app built with AI tools (I-003 D-08). `/specstral:review` reviews a unit, PR, branch, commit, or path, and in whole-repo mode runs a budgeted, resumable baseline: coverage units, verifiers, an AI-built-app checklist, imported SARIF and free-form findings, and a local report that routes each fix group to `quick` or `plan` through a handoff file. Optional workspace mode keeps a client's repo free of Specstral files and IDs while the whole flow, release included, works in it.

Milestones, in build order: M-013 secrets-in-transcripts (`strict`, B-055: no secret value in a transcript, report, or commit), M-014 workspace-mode (`strict`), M-015 adhoc-review (`strict`), M-016 baseline-review (`strict`), M-017 ai-built-checklist (`lean`), M-018 findings-import (`lean`), M-019 workspace-flow (`strict`), M-020 baseline-rerun (`lean`). `strict` rows touch a `testing.md` risk of P×I 6: a secret value, a Specstral trace in the client repo, or a tracked file that publishes an unfixed hole. Reports stay in `.specstral/.local/reviews/`, and backlog rows stay neutral (I-003 D-06). No `--fix` and no PR comments (D-04).

## Problem

The user reviews existing apps, the target case a client's app built with AI tools, and Specstral has no review outside a unit diff: the review reference runs only in `build`, `uat` fixes, and `quick` (`architecture/review.md`). A host audit tool's report goes to `plan` as data, with no coverage, dedup, or verifiers. A client's repo must stay free of Specstral files (R-001 `## Details`, client work pack).

## Scope

- In (the first `## Next` row of `roadmap.md`, I-003 D-08): workspace mode (with B-026), the ad-hoc `/specstral:review`, the baseline whole-repo review with the external findings import and its markdown report, the baseline rerun, the AI-built-app checklist (R-001 `## Details`, R-005, B-056).
- In, added: B-055, secrets in transcripts (D-03); the full flow in the client repo (D-02); a review in any Specstral project, workspace or not (D-14).
- Out: `--fix` and PR comments (D-04); several client repos (D-06); a deploy of the client app; characterization tests before a rewrite (B-048, I-003 D-08).

## Approach

- Design: R-001 `## Details`, "Ad-hoc review".
- Prior art (researched 2026-11-22): deepsec (Vercel, 2026-05-04 launch) cuts by file after a free regex candidate scan, keeps one JSON record per file (`status`, a sha-256 `fileHash`) so a rerun skips analyzed files, caps a run by `--max-cost-usd` and `--max-duration` (no default), and merges findings by slug and title. Cloudflare's harness (blog, 2026-06-18) cuts area × attack class cells after a recon map, caps tasks per repo, keeps each agent under 25% of its context, and resumes by stage. No surveyed tool has a line-independent fingerprint: Specstral computes its own.
- SARIF import (researched 2026-11-22, from tool source): path and line in `results[].locations[0].physicalLocation` (ESLint: a `file://` URI); bug class from `ruleId` and the rule's `properties.tags` (CWE tags, not a typed field); severity from `level` or the rule's `defaultConfiguration.level`, numeric `security-severity` only in some tools; snippets missing in Snyk Code, CodeQL, and Trivy, and gitleaks puts the secret in the snippet, so the quote comes from a file read. Plain JSON: `JSON.parse`, no dependency. deepsec has no documented JSONL findings schema; `deepsec export` writes a JSON array.
- Claude Code with a second repo (docs, read 2026-11-22): a nested folder's `CLAUDE.md` loads on demand when a file there is read; Grep skips gitignored files unless given the path, Glob does not. A sibling folder through `--add-dir` gets file access but not its `CLAUDE.md` (unless `CLAUDE_CODE_ADDITIONAL_DIRECTORIES_CLAUDE_MD=1`) nor its `AGENTS.md`, and hooks come only from the primary folder.
- Reports and coverage state in the gitignored `.specstral/.local/reviews/`; a backlog row of a finding holds only its area, severity, and fingerprint (I-003 D-06).

## Milestones

| ID | Slug | Type | Rigor | Goal | Scope sketch |
|---|---|---|---|---|---|
| M-013 | secrets-in-transcripts | | | → spec.md | |
| M-014 | workspace-mode | feature | strict | The user's repo holds `.specstral/`, and one client repo sits in a nested folder with no Specstral file, hook, or ID (D-02, D-06, D-14) | `config.yaml` `workspace:` path (default `workspace/`), set by `setup`, which checks the root `.gitignore` covers it and installs no hook there; the doc-conflict check of the client's `AGENTS.md` and `CLAUDE.md`, report only (B-026); `status` and the git verbs of the CLI read the client repo's state; agent briefs carry the workspace path. Without `workspace:` nothing changes. Out: branches and commits in the client repo (M-019); several client repos |
| M-015 | adhoc-review | feature | strict | The user reviews any unit, PR, branch, commit, or path outside `build` and `quick`, and gets a local report (R-001, D-04, D-09) | `/specstral:review <M-###>\|PR\|branch\|commit\|path`: the review pipeline of `review.md` on that target, rigor by D-09; on a unit branch the unit's IDs, else a report in `.specstral/.local/reviews/` with plain `F-##` IDs; works in workspace mode. Out: `--fix` and PR comments (D-04); the whole-repo mode (M-016) |
| M-016 | baseline-review | feature | strict | A first whole-repo review of a project or client app finds its holes by risk, within a budget the user sets, and routes each fix (D-07, D-08, D-11, D-15) | `/specstral:review` whole-repo mode: a free regex candidate scan (B-056), the recon map, coverage units with stable IDs, the agent budget asked before the first spawn, `deferred` units, a coverage critic, line-independent fingerprints, resumable local state; the markdown report (summary, coverage, findings by severity, remediation groups with routes) and a handoff file per route; neutral backlog rows; the brownfield `setup` summary offers it. Out: the import, the rerun, the checklist |
| M-017 | ai-built-checklist | feature | lean | Each whole-repo run also checks the defect classes of AI-built apps, config files included (D-05, R-005) | A reference file of extra bug classes and the config files they read (BaaS access rules such as Supabase RLS, migrations, client env prefixes, the client bundle, LLM spend caps, hallucinated packages), as extra coverage units on top of the core lenses; a `researcher` checks that R-005 is current. Out: live checks of a deployed service (a dashboard's RLS, env vars) |
| M-018 | findings-import | feature | lean | The user feeds Semgrep, CodeQL, Snyk, or a free-form report into a baseline, and its findings get the same checks as the lens findings (R-001) | Import of SARIF 2.1.0 (plain `JSON.parse`) and of free-form reports, normalized by an agent; the quote from a file read; a `source` tag; entry unverified, then quote check, fingerprint dedup, and verifiers; an external tool never marks a unit covered; imports stay in `.specstral/.local/reviews/`. Out: running the external tools |
| M-019 | workspace-flow | feature | strict | `define`, `build`, `quick`, `uat`, and `release` work in the client repo without a Specstral trace there, so the review's fixes ship (D-02, D-12) | Unit branches with neutral names (`fix/<slug>`), commits with no `Refs:` trailer and no hook in the client repo, PRs in the client repo, a release by the client repo's conventions (a changelog entry or tag only when it uses them); the unit record holds the client commit SHAs. Out: a deploy of the client app |
| M-020 | baseline-rerun | feature | lean | A later run checks only the gaps and the changed code, and marks each earlier finding fixed, open, or false positive (D-10) | The client commit SHA and per-file sha-256 hashes per unit in the local state; a unit reruns when a hash changed or its area has a new file; revalidation of earlier findings (B-056); `deferred` units first. Out: a scheduled run |

## Open questions

- M-014: Does a gitignored nested repo's `CLAUDE.md` load on demand, and does Grep from the root skip the folder (the docs leave both open; a quick test settles them)?
- M-014: How does `setup` check the client's `AGENTS.md` and `CLAUDE.md` for conflicts when it may not edit them (B-026)?
- M-015: Which remote does a PR target use in workspace mode, and what happens when the client remote is not on GitHub?
- M-016: The fingerprint recipe (no surveyed tool has a line-independent one), and what the free regex candidate scan looks for (B-056).
- M-017: Which config files each class reads, and how a `researcher` keeps R-005 current at each milestone (R-001).
- M-018: Does the import also read `deepsec export` JSON (no documented JSONL findings schema), and which role normalizes a free-form report?
- M-019: Does `uat` run in the client repo, and what does a release do when the client repo has no PR flow?

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | This initiative is the whole-repo review, the first `## Next` row | The user's pick (2026-11-22): client review work starts now (I-003 D-08) | Outside work and clones; deploy environments (B-034 to B-037) |
| D-02 | Workspace mode covers the full flow: define, build, quick, and release work in the client repo, with no Specstral files or IDs there | The user's pick: the review-then-fix loop of a client app in one release | Review only, with the flow as the next `## Next` row; no workspace mode |
| D-03 | B-055 (secrets in transcripts) joins as the first milestone, in full: the prompt rule for all commands, the canary `.env` eval, README `## Sandbox` | The user's pick: the whole-repo review is the first command that reads a whole client repo, `.env` files included | The review's part only; backlog |
| D-04 | The review writes a report only; no `--fix`, no PR comments. Each finding goes to a workflow: `quick` or `plan` | The user's pick: fixes go test-first through a spec (R-001: `plan` makes a baseline initiative of the Critical and High ones) | `--fix`; `--fix` and PR comments |
| D-05 | The AI-built-app checklist runs in every whole-repo run: a reference file of extra bug classes and config files (R-005), on top of the core lenses | The user's pick: R-005's classes occur in human code too, and a flag can be forgotten | A flag; a knowledge pack (needs the pack loader) |
| D-06 | Workspace layout: one client repo in a nested folder, its path in `config.yaml` (default `workspace/`), ignored by the root repo's `.gitignore`; agents get the workspace path in each brief | The user's pick: only there do the client's `CLAUDE.md` and the root's hooks both load; Grep skips a gitignored folder unless given its path (docs, 2026-11-22) | Several repos; a sibling folder through `--add-dir`; a git submodule |
| D-07 | Coverage units: a recon agent maps the areas (modules, packages) and trust boundaries; a unit is an area × a bug-class group, sized for ~25% of an agent's context, with an ID from its area path and class, stable across runs | The user's pick: R-001's design, and it sees flows across files | One unit per file (deepsec); one lens over the whole repo |
| D-08 | No size cap: the recon proposes an agent budget from the files and lines per area, with about a third for verifiers; the user confirms or sets it (`--budget N`) before the first spawn; units that do not fit are `deferred` in the report, and a rerun resumes from the local state; in a monorepo each package is an area, and `/specstral:review <path>` scopes a run | The user's pick (the user's question on big repos and monorepos): a session cannot read its spend in USD, only count agents; deepsec warns of runs that cost thousands of USD | A `config.yaml` default budget; a hard size cap that refuses |
| D-09 | Rigor: a whole-repo run is always `strict`; a diff review takes the unit's rigor, else `default_rigor`; `--strict` and `--lean` override | The user's pick: only `strict` sends a High or Critical finding to a panel of 3 verifiers (`architecture/review.md`) | Always `default_rigor`; always `strict` |
| D-10 | Changed since the last run: each run stores the client commit SHA and a sha-256 of each file of each unit in the local state; a unit reruns when a hash changed or its area has a new file, and its earlier findings are revalidated (fixed, open, or false positive; B-056) | The user's pick: deepsec's per-file hash; a commit SHA alone misses uncommitted edits | Commit SHA and `git diff` only; a full rerun each time |
| D-11 | Finding routes: the report's remediation order gives each fix group a proposed route, Critical and High groups to `plan` (a baseline initiative), a small group to `quick`; backlog rows stay neutral (I-003 D-06) | The user's pick: the user picks the route with the full finding in view, and no tracked file holds it | Neutral backlog rows only; the review starts the route itself |
| D-12 | Release in the client repo follows its conventions: neutral branch names (`fix/<slug>`), no `Refs:` trailers, a merge through its PR flow, a changelog entry or tag only when the client repo already uses them; the unit record in the root repo holds the client commit SHAs | The user's pick: the client owns its release, and the trace is one-way (R-001) | Specstral's full release in the client repo; no release step |
| D-13 | Three new `testing.md` risk rows: a secret value in a transcript, report, or commit (P2 I3); a Specstral file, hook, branch name, or ID in the client repo (P2 I3); client-repo or imported-report text that acts as an instruction (P2 I2) | The user's pick | None |
| D-14 | Workspace mode is optional: without a `workspace:` key, the review and every command work on the project's own repo, as today | The user's ask (2026-11-22): a whole-repo review of any Specstral project | Workspace mode only for the whole-repo review |
| D-15 | The review writes one handoff file in `.specstral/.local/handoff/` per `quick` group, and one for `plan` with the Critical and High groups; each holds the report path, the finding IDs, and the suggested fix | The user's pick: `quick` and `plan` already read a handoff path first and delete it after their commit (`references/start.md`), so no new input format | `quick` only; no handoff files, a report path and IDs as a new input |
| D-16 | Eight milestones in one initiative, `workspace-flow` before `baseline-rerun` | The user's pick: one release holds the review, the fix flow, and the rerun (D-02); a rerun matters once fixes ship | Six rows, with the flow and the rerun as a `## Next` initiative; `adhoc-review` merged into `baseline-review` |

## Risks

- A whole-repo run costs more than the user expects (deepsec warns of thousands of USD on big repos): the budget question before the first spawn, `deferred` units (D-08).
- Workspace mode touches the git steps of every command: M-019 comes after the review ships, and runs without `workspace:` stay unchanged (D-14).
