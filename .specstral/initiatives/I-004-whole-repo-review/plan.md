---
id: I-004
title: whole repo review
status: active
---

## Summary

The whole-repo review, for the user who reviews, cleans up, and rewrites existing apps, the target case a client's app built with AI tools (I-003 D-08). `/specstral:review` reviews a unit, PR, branch, commit, or path, and in whole-repo mode runs a budgeted, resumable baseline: coverage units, verifiers, an AI-built-app checklist, imported SARIF and free-form findings, and a local report that routes each fix group to `quick` or `plan` through a handoff file. Optional workspace mode keeps a client's repo free of Specstral files and IDs while the whole flow, release included, works in it.

Milestones, in build order: M-013 secrets-in-transcripts (`strict`, B-055: no secret value in a transcript, report, or commit), M-014 workspace-mode (`strict`), M-015 adhoc-review (`strict`), M-016 baseline-review (`strict`), M-017 ai-built-checklist (`lean`), M-018 findings-import (`lean`), M-019 workspace-flow (`strict`), M-022 record-siblings (`lean`, D-19: a record over its cap moves one section's detail to a sibling `report-<topic>.md`), M-023 workspace-flow-fixes (`strict`, D-18: the 9 open M-019 blockers), M-021 workspace-release (`strict`, D-17: the client merge after the user's yes, and the client's version, changelog, and tag when it uses them), M-020 baseline-rerun (`lean`). `strict` rows touch a `testing.md` risk of P×I 6: a secret value, a Specstral trace in the client repo, or a tracked file that publishes an unfixed hole. Reports stay in `.specstral/.local/reviews/`, and backlog rows stay neutral (I-003 D-06). No `--fix` and no PR comments (D-04).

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
| M-014 | workspace-mode | | | → spec.md | |
| M-015 | adhoc-review | | | → spec.md | |
| M-016 | baseline-review | | | → spec.md | |
| M-017 | ai-built-checklist | | | → spec.md | |
| M-018 | findings-import | | | → spec.md | |
| M-019 | workspace-flow | | | → spec.md | |
| M-022 | record-siblings | | | → spec.md | |
| M-023 | workspace-flow-fixes | | | → spec.md | |
| M-021 | workspace-release | feature | strict | `/specstral:release` merges the client branch of a workspace unit after the user's yes at gate 2, with the client's version, changelog, and tag when the client repo uses them, so the review's fixes reach the client's default branch (D-17) | Gate 2 lists the client merge: on yes, the client draft PR made ready and merged with a merge commit, or, with no GitHub remote, a local merge into the client default branch and its push; on no, a manual action; a refused merge (branch protection, a required review) stops, and `/specstral:release <ID>` resumes; no Specstral ID or trailer in a merge or release message; a version bump, a changelog entry, and a tag only when the client repo already uses them; the root release as today. Out: a deploy of the client app |
| M-020 | baseline-rerun | feature | lean | A later run checks only the gaps and the changed code, and marks each earlier finding fixed, open, or false positive (D-10) | The client commit SHA and per-file sha-256 hashes per unit in the local state; a unit reruns when a hash changed or its area has a new file; revalidation of earlier findings (B-056); `deferred` units first. Out: a scheduled run |

## Open questions

- M-021: In which order do the release steps of the two repos run (the root release commit, the client merge, the root merge), and how do `status` and `/specstral:release <ID>` find a release that stopped between them?
- M-021: A client repo whose GitHub settings allow only a squash or a rebase merge: does the release stop, or does gate 2 offer that method (the AC-test commit then leaves the client default branch)?
- M-021: How does the release tell that the client repo uses a version, a changelog, or tags (which version file, which changelog format, which tag scheme), and where does it record that in the root files?
- M-020: Are R-005 and R-007 still current? The define spawns one `researcher` on them (M-017 D-06); a new finding goes in a new R file, and a checklist change becomes a backlog row for a quick (B-079).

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
| D-12 | The work in the client repo follows its conventions: neutral branch names (M-019 D-03), no `Refs:` trailers; the unit record in the root repo holds the client commit SHAs; the release there: D-17 | The user's pick: the client owns its release, and the trace is one-way (R-001) | Specstral's full release in the client repo; no release step |
| D-13 | Three new `testing.md` risk rows: a secret value in a transcript, report, or commit (P2 I3); a Specstral file, hook, branch name, or ID in the client repo (P2 I3); client-repo or imported-report text that acts as an instruction (P2 I2) | The user's pick | None |
| D-14 | Workspace mode is optional: without a `workspace:` key, the review and every command work on the project's own repo, as today | The user's ask (2026-11-22): a whole-repo review of any Specstral project | Workspace mode only for the whole-repo review |
| D-15 | The review writes one handoff file in `.specstral/.local/handoff/` per `quick` group, and one for `plan` with the Critical and High groups; each holds the report path, the finding IDs, and the suggested fix | The user's pick: `quick` and `plan` already read a handoff path first and delete it after their commit (`references/start.md`), so no new input format | `quick` only; no handoff files, a report path and IDs as a new input |
| D-16 | Eight milestones in one initiative, `workspace-flow` before `baseline-rerun` | The user's pick: one release holds the review, the fix flow, and the rerun (D-02); a rerun matters once fixes ship | Six rows, with the flow and the rerun as a `## Next` initiative; `adhoc-review` merged into `baseline-review` |
| D-17 | The release in the client repo is its own `strict` milestone, M-021 workspace-release, right after M-019 workspace-flow (M-019 D-01): gate 2 lists the client merge; on yes, the release marks the client draft PR ready and merges it with a merge commit, or, with no GitHub remote, merges locally into the client default branch and pushes it; on no, a manual action; a refused merge stops, and `/specstral:release <ID>` resumes; no Specstral ID or trailer in a merge message; a version bump, a changelog entry, and a tag in the client repo only when it already uses them (D-12). A ninth milestone (D-16) | The user's pick (2026-11-27): the user can be the dev in charge who merges, or leave the merge to the client; the fix flow ships as one piece, and M-020 does not depend on it | No client merge, a manual action only; the client's version, changelog, and tag as a backlog row; M-021 after M-020; the release back in M-019 (about 12 ACs) |
| D-18 | The 9 open M-019 blockers (F-13, F-24, F-27, F-41, F-108, F-110 to F-113) are a new `strict` milestone, M-023 workspace-flow-fixes, before M-021: route A, fix round 3 of M-019 past the 2-round limit of `references/review.md` (the precedent: M-016 D-31) | The user's pick (2026-11-29): the client release builds on a fixed flow; M-019 is done, so the fixes need their own spec, AC tests, and eval cap ($25) | Backlog rows for the blockers, M-021 first |
| D-19 | A unit record over its cap moves one section's detail to a sibling `report-<topic>.md` (a product rule modeled on the area files, written by the close routine, checked by `specstral check`); this repo's eval triage goes to `report-evals.md` by a `testing.md` repo rule, since skill evals are not a product concept; the 6 `eval-runs.md` files and M-019 `review-findings.md` are renamed | The user's pick (2026-11-29): `eval-runs.md` (5 section layouts) and `review-findings.md` (M-019 `report.md` would reach 39,646 chars) are named by no contract file, and only area files have a named split rule | Only the generic "never drop facts: split or link" of `file-contracts.md` `## Size caps` |
| D-20 | M-022 record-siblings before M-023 workspace-flow-fixes, both before M-021; all 11 milestones stay in I-004 | The user's pick (2026-11-29): M-023's eval triage then goes straight to `report-evals.md`, and its close writes the M-019 rows in the renamed `report-findings.md`, so no file moves during the strict fixes; one release holds the fix flow and the rerun (D-02, D-16) | M-023 first; M-020 as a `## Next` initiative |

## Risks

- A whole-repo run costs more than the user expects (deepsec warns of thousands of USD on big repos): the budget question before the first spawn, `deferred` units (D-08).
- Workspace mode touches the git steps of every command: M-019 comes after the review ships, and runs without `workspace:` stay unchanged (D-14).
