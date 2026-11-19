---
id: I-003
title: brownfield adoption
status: active
---

## Summary

Brownfield adoption: Specstral works well in a project that already exists, where most users start. Setup stops leaving copied or conflicting rules in `AGENTS.md` and `CLAUDE.md` (seen in this repo), keeps the old release history, and uses read-only agents in a big repo. The review pipeline closes 4 gaps before a review command builds on it.

Milestones: M-003 to M-005 are `lean` setup changes (B-023 with B-024, B-017, B-010), all done. M-006 is a `lean` fix of 4 review-pipeline gaps (M-003 F-01 was called closed with no eval run), with an orientation line in `AGENTS.md` (D-07). M-010 (from the M-005 uat) writes a long question batch as chat text, not in the ask tool. The ad-hoc `/specstral:review` and its whole-repo baseline (old M-007 to M-009) left this initiative: they are the whole-repo review initiative, the first `## Next` row of `roadmap.md`, after workspace mode (D-08). After the release, a setup rerun cleans this repo (D-05). The outside-work rows are the second `## Next` row (D-04).

## Problem

Most users start Specstral in a project that already exists. The brownfield `setup` of this repo left about 10 rules copied from `AGENTS.md` and `CLAUDE.md` and 3 conflicts with `.specstral/` (B-023). Setup reads the code facts in the main context, which fills it in a big repo (B-010). The old changelog and release notes have no fate (B-017). The `config.yaml` template does not say what each agent role covers (B-024). The review pipeline has gaps: a `lean` diff of prompts gets no agent-instructions reviewer, a `lean` High finding without confidence `high` is rejected with no verifier, and a re-review can call a fix closed when its proving check (an eval) did not run, as with M-003 F-01.

## Scope

- In: B-010, B-017, B-023, B-024, 4 gaps of the review pipeline (M-006), long question batches as text (M-010).
- Out: the ad-hoc `/specstral:review` command and its whole-repo baseline mode: the whole-repo review initiative (D-08). The outside-work rows B-014 to B-016 and B-018 to B-022 (another initiative). The small contract rows B-001 to B-004 and B-011: quicks, later.

## Outcome

- A brownfield `setup` (first run or rerun) leaves no rule copied from or in conflict with `.specstral/` in `AGENTS.md` and `CLAUDE.md`, keeps the project's release history, and keeps the main context small in a big repo.
- A review calls a fix closed only when the check that proves it ran.

## Approach

- The setup changes stay in the `setup` skill and its references; each change to a user's file waits for the user's yes (`architecture/setup-and-plan.md` `## setup`).
- No new runtime dependency (`architecture.md` `## Stack`).

## Milestones

| ID | Slug | Type | Rigor | Goal | Scope sketch |
|---|---|---|---|---|---|
| M-003 | setup-doc-conflicts | | | → spec.md | |
| M-004 | brownfield-changelog | | | → spec.md | |
| M-005 | setup-explore-agents | | | → spec.md | |
| M-006 | review-gaps | feature | lean | Close 4 gaps of the review pipeline before the review command builds on it: a lean diff of prompts gets its own reviewer, a fix counts as closed only when a check proves it, and a High finding is verified, not rejected. Evidence: M-003 F-01 reopened after fix round 1, and the round-2 re-review said "closed" with no eval run. | The review spec (`architecture/review.md`) first, then `plugin/references/review.md` and `plugin/agents/reviewer.md`: (1) `lean`: 1 more `reviewer` with the agent-instructions lens when the diff changes prompts, skills, agent files, `AGENTS.md`, or `CLAUDE.md`, like the security add-on. (2) A re-review names the check that proves each fix; when that check did not run (for example an eval or a manual check), the result is "closed in text, not proven", not "closed". (3) A re-review adds the `security` reviewer when the fix diff touches a sensitive path, in both rigors. (4) `lean`: 1 verifier for each High or Critical finding without confidence `high`, in place of a rejection. Also the orientation line under `## Product` in `AGENTS.md` (D-07): "In this repo, the product spec and the project are one repo. `.specstral/architecture.md` and its area files describe the plugin in all projects, and `plugin/` implements it. `constitution.md`, `testing.md`, and `config.yaml` are the rules of this repo only. Why: a change to Specstral's behavior needs the spec and `plugin/`; a rule for this repo needs neither." Out: new lenses, a change to the `strict` verifier panels, the `/specstral:review` command (the whole-repo review initiative, D-08). |
| M-010 | long-questions-text | feature | lean | A question with long content is easy to read: the whole batch is written as markdown text in the chat, not squeezed into the ask tool. Evidence: the M-005 uat, where the 19-line fact list of setup batch 1 was cramped in the `AskUserQuestion` popup. | The rule, for every command that asks (setup, the interview of `plan`, `define`, and `quick`): when one question of a batch needs more than about 5 lines of content, a table, or a code block, the whole batch goes as text (the existing no-ask-tool form), with numbered choices answered in one reply, and the turn ends; short batches keep the ask tool. The spec first (`architecture/setup-and-plan.md` `## setup`, `architecture/prompt-rules.md`), then the setup skill, `setup-docs.md`, `interview.md`; setup AC-03, AC-04, and AC-06 of M-005 change. The setup eval cases that answer batch 1 through the scripted user and go on need another way to continue (canned answers or a resumed session). Define settles the exact trigger. Out: a change to the ask tool, other hosts' ask tools. |

## Open questions

- M-006: Which role runs the `lean` agent-instructions reviewer and the `lean` verifier (`lean`, or `strict_deep` like the `strict` security lens), and which role comments of the `config.yaml` template change?
- M-006: Which method does the `lean` verifier use (reproduce, trace, or spec check), and what does a `plausible` vote do in `lean`?
- M-006: What does a finding that is still "closed in text, not proven" after round 2 become: a blocker, a manual action row, or a listed result, and with which `## Findings` result text?
- M-006: Do the `lean` agent-instructions add-on and the re-review security reviewer also apply to `design`, `docs`, and `guard` units (a `docs` unit today skips the security lens also on a sensitive path)?

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | Brownfield adoption is the next initiative | The user's pick: most users start in an existing project | Outside work and clones (B-014 to B-022); the feedback loop; the Codex plugin |
| D-02 | B-001 to B-004 and B-011 stay out, as later quicks | The user's pick: they are not related, and each one fits a quick | One cleanup milestone in this initiative |
| D-03 | Both review parts: the ad-hoc `/specstral:review` and its whole-repo baseline mode. Replaced by D-08 | The user's pick: the baseline needs the ad-hoc command, and without the baseline the review does not help adoption | The ad-hoc command only; no review |
| D-04 | The outside-work rows become a `## Next` initiative row in `roadmap.md` | The user's pick: the next plan finds the group in one row | A `## Later` row; backlog rows only |
| D-05 | After the release, rerun `/specstral:setup` on this repo to remove its copies and conflicts (a `## Deferred` row) | The user's pick: this repo is the only known real case of B-023, and the tool is the released plugin (`constitution.md`) | The rerun in the uat; no rerun |
| D-06 | Baseline reports and the coverage state go in the gitignored `.specstral/.local/reviews/`; a backlog row of a finding holds only its area, severity, and fingerprint. This replaces the backlog-row line of R-001 | The user's pick: a tracked file is public history, and an unfixed hole must not be published (`constitution.md` privacy rules) | Full findings in backlog rows (R-001); a tracked coverage file |
| D-07 | The review-gaps milestone also adds the orientation line under `## Product` in `AGENTS.md` (spec and project in one repo) | The user's pick: plan writes only the project files (`writers.md`), and the milestone changes the spec and `plugin/`, the case that the line explains | The line in the plan commit; a separate quick |
| D-08 | The rows M-007 (adhoc-review), M-008 (baseline-review), and M-009 (baseline-rerun) are deleted. Their scope becomes the whole-repo review initiative, the first `## Next` row of `roadmap.md`: workspace mode first (with B-026), then the review, with external findings import, a markdown report, and an AI-built-app checklist (design in R-001 `## Details`). Their IDs are not reused. D-06 still applies there | The user's pick: client work (reviewing and rewriting AI-built apps) starts now. Workspace mode decides where a client's code, the reports, and the `Refs:` trailers go, so it comes before the review command, and I-003 ships soon | Keep M-007 to M-009 in I-003 and build them on a one-repo assumption; outside work first; a deploy initiative (B-034 to B-037) ahead of outside work |
