---
id: I-003
title: brownfield adoption
status: active
---

## Summary

Brownfield adoption: Specstral works well in a project that already exists, where most users start. Setup stops leaving copied or conflicting rules in `AGENTS.md` and `CLAUDE.md` (seen in this repo), keeps the old release history, and uses read-only agents in a big repo. A new `/specstral:review` command reviews a unit, a PR, a branch, a commit, or a path, and its whole-repo baseline mode gives an existing project a first review, ranked by risk, within a budget. Baseline detail stays local and gitignored; backlog rows are neutral (D-06), so a public repo does not publish open holes.

Milestones: M-003 to M-005 are `lean` setup changes (B-023 with B-024, B-017, B-010). M-006 is a `lean` fix of 4 review-pipeline gaps (M-003 F-01 was called closed with no eval run), with an orientation line in `AGENTS.md` (D-07). M-007 to M-009 are `strict` review work (live-write and vulnerability-leak risks, P×I 6). After the release, a setup rerun cleans this repo (D-05). The outside-work rows are the `## Next` initiative (D-04).

## Problem

Most users start Specstral in a project that already exists. The brownfield `setup` of this repo left about 10 rules copied from `AGENTS.md` and `CLAUDE.md` and 3 conflicts with `.specstral/` (B-023). Setup reads the code facts in the main context, which fills it in a big repo (B-010). The old changelog and release notes have no fate (B-017). The `config.yaml` template does not say what each agent role covers (B-024). A brownfield project also has no way to get a first review of its existing code: the ad-hoc `/specstral:review` and its whole-repo baseline mode are decided (R-001) but not built. The review pipeline itself has gaps: a `lean` diff of prompts gets no agent-instructions reviewer, a `lean` High finding without confidence `high` is rejected with no verifier, and a re-review can call a fix closed when its proving check (an eval) did not run, as with M-003 F-01.

## Scope

- In: B-010, B-017, B-023, B-024, 4 gaps of the review pipeline (M-006), the ad-hoc `/specstral:review` command, and its whole-repo baseline mode ([R-001](../../research/R-001-decided-extensions.md)).
- Out: the outside-work rows B-014 to B-016 and B-018 to B-022 (another initiative). The small contract rows B-001 to B-004 and B-011: quicks, later.

## Outcome

- A brownfield `setup` (first run or rerun) leaves no rule copied from or in conflict with `.specstral/` in `AGENTS.md` and `CLAUDE.md`, keeps the project's release history, and keeps the main context small in a big repo.
- The user reviews a unit, a PR, a branch, a commit, or a path with `/specstral:review`, and gets a first whole-repo baseline review of an existing project, with the findings ranked by risk.
- A review calls a fix closed only when the check that proves it ran.

## Approach

- The setup changes stay in the `setup` skill and its references; each change to a user's file waits for the user's yes (`architecture/setup-and-plan.md` `## setup`).
- `/specstral:review` is a new command skill on the existing review reference (`architecture/review.md`); the baseline mode adds the coverage units of R-001 on top of it.
- No new runtime dependency (`architecture.md` `## Stack`).

## Milestones

| ID | Slug | Type | Rigor | Goal | Scope sketch |
|---|---|---|---|---|---|
| M-003 | setup-doc-conflicts | | | → spec.md | |
| M-004 | brownfield-changelog | feature | lean | Brownfield `setup` keeps the project's release history, so the first Specstral release does not start from nothing (B-017). | Setup finds the history file (any name or format) and the old release notes (tags, GitHub releases through `gh`, read only), and asks: keep, rename to `CHANGELOG.md`, or convert. With no changelog, the first `CHANGELOG.md` gets a baseline line for the older versions. An import of the real release notes only on a yes. Out: a change to the `release` changelog format. |
| M-005 | setup-explore-agents | feature | lean | Brownfield `setup` in a big repo gets the code facts through read-only agents, so the main context keeps only facts with their sources (B-010). | Above a repo size limit, setup spawns read-only explore agents for the code facts; the doc moves stay in the main session, and no fact is dropped. Below the limit, setup works as today. Out: the baseline review (M-008). |
| M-006 | review-gaps | feature | lean | Close 4 gaps of the review pipeline before the review command builds on it: a lean diff of prompts gets its own reviewer, a fix counts as closed only when a check proves it, and a High finding is verified, not rejected. Evidence: M-003 F-01 reopened after fix round 1, and the round-2 re-review said "closed" with no eval run. | The review spec (`architecture/review.md`) first, then `plugin/references/review.md` and `plugin/agents/reviewer.md`: (1) `lean`: 1 more `reviewer` with the agent-instructions lens when the diff changes prompts, skills, agent files, `AGENTS.md`, or `CLAUDE.md`, like the security add-on. (2) A re-review names the check that proves each fix; when that check did not run (for example an eval or a manual check), the result is "closed in text, not proven", not "closed". (3) A re-review adds the `security` reviewer when the fix diff touches a sensitive path, in both rigors. (4) `lean`: 1 verifier for each High or Critical finding without confidence `high`, in place of a rejection. Also the orientation line under `## Product` in `AGENTS.md` (D-07): "In this repo, the product spec and the project are one repo. `.specstral/architecture.md` and its area files describe the plugin in all projects, and `plugin/` implements it. `constitution.md`, `testing.md`, and `config.yaml` are the rules of this repo only. Why: a change to Specstral's behavior needs the spec and `plugin/`; a rule for this repo needs neither." Out: new lenses, a change to the `strict` verifier panels, the `/specstral:review` command (M-007). |
| M-007 | adhoc-review | feature | strict | The user reviews a unit, a PR, a branch, a commit, or a path with `/specstral:review`, outside `build` and `quick` (R-001). | A new command skill on the review reference: on a unit branch it uses the unit's IDs, else a report in `.specstral/.local/reviews/` with `F-##` IDs. Fixes only with `--fix`; PR comments only after the user's yes. The README names the command. Out: the whole-repo mode (M-008), an external or cross-model review layer. |
| M-008 | baseline-review | feature | strict | A brownfield project gets a first whole-repo baseline review, ranked by risk, within a budget the user sets (R-001, D-06). | Coverage units (area × trust boundary × bug class) with stable IDs; an agent budget set first, with verifier capacity reserved; a unit that does not fit is `deferred`; each agent under ~25% of its context window; a fresh coverage critic proposes missing units. Reports and coverage state in `.specstral/.local/reviews/`; each verified Medium+ finding becomes a neutral backlog row (area, severity, fingerprint). The brownfield `setup` summary offers the run. Out: later runs (M-009). |
| M-009 | baseline-rerun | feature | strict | A later baseline run checks only the gaps and the changed code, and the Critical and High findings become planned work (R-001). | A rerun reads the local coverage state and reviews the `deferred` units, the units with no run, and the code changed since the last run. Each finding has a fingerprint that does not depend on line numbers, for dedup across runs. `plan` makes a baseline initiative of the Critical and High findings. Out: a fully clean state as a goal. |

## Open questions

- M-005: Which repo size starts the explore agents (files, lines, or tokens), and which agent does the work: the existing `researcher`, or a new read-only agent (`agents.md` names each agent that a command spawns)?
- M-004: Which history files and formats does setup detect, and what does "convert" write?
- M-007: Which rigor does an ad-hoc review use by default, and can the user choose it?
- M-006: Which role runs the `lean` agent-instructions reviewer and the `lean` verifier (`lean`, or `strict_deep` like the `strict` security lens), and which role comments of the `config.yaml` template change?
- M-006: Which method does the `lean` verifier use (reproduce, trace, or spec check), and what does a `plausible` vote do in `lean`?
- M-006: What does a finding that is still "closed in text, not proven" after round 2 become: a blocker, a manual action row, or a listed result, and with which `## Findings` result text?
- M-006: Do the `lean` agent-instructions add-on and the re-review security reviewer also apply to `design`, `docs`, and `guard` units (a `docs` unit today skips the security lens also on a sensitive path)?
- M-008: What is the default agent budget, and how does the user set it?
- M-009: What marks "changed since the last run": a commit recorded in the local coverage state?

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | Brownfield adoption is the next initiative | The user's pick: most users start in an existing project | Outside work and clones (B-014 to B-022); the feedback loop; the Codex plugin |
| D-02 | B-001 to B-004 and B-011 stay out, as later quicks | The user's pick: they are not related, and each one fits a quick | One cleanup milestone in this initiative |
| D-03 | Both review parts: the ad-hoc `/specstral:review` and its whole-repo baseline mode | The user's pick: the baseline needs the ad-hoc command, and without the baseline the review does not help adoption | The ad-hoc command only; no review |
| D-04 | The outside-work rows become a `## Next` initiative row in `roadmap.md` | The user's pick: the next plan finds the group in one row | A `## Later` row; backlog rows only |
| D-05 | After the release, rerun `/specstral:setup` on this repo to remove its copies and conflicts (a `## Deferred` row) | The user's pick: this repo is the only known real case of B-023, and the tool is the released plugin (`constitution.md`) | The rerun in the uat; no rerun |
| D-06 | Baseline reports and the coverage state go in the gitignored `.specstral/.local/reviews/`; a backlog row of a finding holds only its area, severity, and fingerprint. This replaces the backlog-row line of R-001 | The user's pick: a tracked file is public history, and an unfixed hole must not be published (`constitution.md` privacy rules) | Full findings in backlog rows (R-001); a tracked coverage file |
| D-07 | The review-gaps milestone also adds the orientation line under `## Product` in `AGENTS.md` (spec and project in one repo) | The user's pick: plan writes only the project files (`writers.md`), and the milestone changes the spec and `plugin/`, the case that the line explains | The line in the plan commit; a separate quick |

## Risks

- A tracked file publishes an unfixed vulnerability (`testing.md` `## Risks`, P×I 6): D-06, and M-008 and M-009 are `strict`.
- PR comments or `--fix` commits without the user's yes (`testing.md`, P×I 6): M-007 is `strict`.
- A new command skill grows the always-loaded context (`testing.md`, the budget check): M-007 keeps its description short.
- The baseline costs more than the user expects: the budget comes before the first spawn (M-008).
