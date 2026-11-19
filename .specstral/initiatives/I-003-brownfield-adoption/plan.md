---
id: I-003
title: brownfield adoption
status: active
---

## Summary

Brownfield adoption: Specstral works well in a project that already exists, where most users start. Setup stops leaving copied or conflicting rules in `AGENTS.md` and `CLAUDE.md` (seen in this repo), keeps the old release history, and uses read-only agents in a big repo. The review pipeline closes 4 gaps before a review command builds on it.

Milestones: M-003 to M-005 are `lean` setup changes (B-023 with B-024, B-017, B-010), all done. M-006 is a `lean` fix of 4 review-pipeline gaps (M-003 F-01 was called closed with no eval run), with an orientation line in `AGENTS.md` (D-07). M-010 (from the M-005 uat) writes a long question batch as chat text, not in the ask tool. Two milestones from the M-006 build come before M-010, built by explicit ID (D-09, D-10): M-011 (B-053 with B-049, `lean`): row order is build order, and a removed row retires its ID, which clears the 12 `specstral check` errors of the retired IDs; I-003 releases only after it, with its built check (D-11). Then M-012 (B-052, `strict`: `src/hooks/**`): the Stop hook lets a session wait for a background command or monitor. The ad-hoc `/specstral:review` and its whole-repo baseline (old M-007 to M-009) left this initiative: they are the whole-repo review initiative, the first `## Next` row of `roadmap.md`, after workspace mode (D-08). After the release, a setup rerun cleans this repo (D-05). The outside-work rows are the second `## Next` row (D-04).

## Problem

Most users start Specstral in a project that already exists. The brownfield `setup` of this repo left about 10 rules copied from `AGENTS.md` and `CLAUDE.md` and 3 conflicts with `.specstral/` (B-023). Setup reads the code facts in the main context, which fills it in a big repo (B-010). The old changelog and release notes have no fate (B-017). The `config.yaml` template does not say what each agent role covers (B-024). The review pipeline has gaps: a `lean` diff of prompts gets no agent-instructions reviewer, a `lean` High finding without confidence `high` is rejected with no verifier, and a re-review can call a fix closed when its proving check (an eval) did not run, as with M-003 F-01. Two CLI gaps came up in the M-006 build. Milestone order is ID order, so a re-plan renumbered `planned` rows, and the rows that D-08 removed left 12 broken references in `specstral check` (B-053, B-049). The Stop hook blocks the stop while a background command runs, so the session polled an eval run in the foreground for about 25 minutes (B-052).

## Scope

- In: B-010, B-017, B-023, B-024, 4 gaps of the review pipeline (M-006), long question batches as text (M-010), the milestone ID lifecycle (B-053 with B-049), the Stop hook during a background command (B-052).
- Out: the ad-hoc `/specstral:review` command and its whole-repo baseline mode: the whole-repo review initiative (D-08). The outside-work rows B-014 to B-016 and B-018 to B-022 (another initiative). The small contract rows B-001 to B-004 and B-011: quicks, later.

## Outcome

- A brownfield `setup` (first run or rerun) leaves no rule copied from or in conflict with `.specstral/` in `AGENTS.md` and `CLAUDE.md`, keeps the project's release history, and keeps the main context small in a big repo.
- A review calls a fix closed only when the check that proves it ran.
- A milestone ID names one milestone for good, and `specstral check` is clean with the retired IDs.
- A session waits for a background command or monitor with no polling.

## Approach

- The setup changes stay in the `setup` skill and its references; each change to a user's file waits for the user's yes (`architecture/setup-and-plan.md` `## setup`).
- No new runtime dependency (`architecture.md` `## Stack`).

## Milestones

| ID | Slug | Type | Rigor | Goal | Scope sketch |
|---|---|---|---|---|---|
| M-003 | setup-doc-conflicts | | | → spec.md | |
| M-004 | brownfield-changelog | | | → spec.md | |
| M-005 | setup-explore-agents | | | → spec.md | |
| M-006 | review-gaps | | | → spec.md | |
| M-010 | long-questions-text | feature | lean | A question with long content is easy to read: the whole batch is written as markdown text in the chat, not squeezed into the ask tool. Evidence: the M-005 uat, where the 19-line fact list of setup batch 1 was cramped in the `AskUserQuestion` popup. | The rule, for every command that asks (setup, the interview of `plan`, `define`, and `quick`): when one question of a batch needs more than about 5 lines of content, a table, or a code block, the whole batch goes as text (the existing no-ask-tool form), with numbered choices answered in one reply, and the turn ends; short batches keep the ask tool. The spec first (`architecture/setup-and-plan.md` `## setup`, `architecture/prompt-rules.md`), then the setup skill, `setup-docs.md`, `interview.md`; setup AC-03, AC-04, and AC-06 of M-005 change. The setup eval cases that answer batch 1 through the scripted user and go on need another way to continue (canned answers or a resumed session). Define settles the exact trigger. Out: a change to the ask tool, other hosts' ask tools. |
| M-011 | milestone-id-lifecycle | feature | lean | A milestone ID names one milestone for good: build order is the row order, and a removed row retires its ID, so later IDs never shift and old references stay valid. Evidence: the plan of M-006 moved the 3 `planned` review rows one ID down (M-006 meant adhoc-review, then review-gaps), and the rows that D-08 removed left 12 broken references in `specstral check`. | The spec first (`cli.md` `## CLI` `status` and `check`, `setup-and-plan.md` `## plan`), then `src/`, its tests, the plan skill, and the rebuilt bundle. `status` orders milestones by the row order of `## Milestones`; `plan` gives a new milestone the next free ID, places its row, and never renumbers; a re-plan removes a `planned` full row of any type with an initiative `D-##`, and never reuses its ID (B-049); `check` counts an ID that was a milestone folder or row in the history as known (retired), not broken. The I-003 release checks with this bundle (D-11). Out: `specstral renumber` (B-019), the ID scan speed (B-020), the ID scan false positives (B-025). |
| M-012 | stop-hook-background | feature | strict | A session that waits for a background command or monitor ends its turn and its end restarts the session, as with a spawned agent, so the session never polls in the foreground. Evidence: the M-006 build, where the Stop hook blocked the stop twice during the 60-case eval run, and the session then polled for about 25 minutes. | The spec first (`cli.md` `## Hooks`, `prompt-rules.md`), then `src/hooks/stop.ts` with its unit tests, `plugin/references/agents.md`, and the rebuilt bundle: the Stop hook allows the stop, and does not count it, while a background command or monitor of the session runs; the prompts tell the session to end the turn to wait for it. Out: the hooks of other hosts (B-046). |

## Open questions

- M-011: Can a new row go above a milestone that already has a folder (`defined` or later), or only among the `planned` full rows?
- M-012: Which `background_tasks` `type` values does Claude Code give a background shell command and a monitor, and does the end of each one restart the session?
- M-012: Does a background process that runs for the whole session (a dev server for the visual check) also allow the stop, or only a command that the session waits for?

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
| D-09 | B-052 and B-053 (with B-049) join I-003 as two milestones, built before M-010 | The user's pick: a release needs a clean `specstral check`, and B-053 clears its 12 errors | Later quicks, after the I-003 release |
| D-10 | Build order by explicit ID: the new rows follow M-010 in the table (today's plan contract), and their define, build, and uat run by ID (`/specstral:define <ID>`); `status` names M-010 as next until then | The user's pick: the 0.2.0 CLI orders milestones by ID (`cli.md` `## CLI`), does not refuse an out-of-order define or build, and the Stop hook acts on any `building` unit; no ID is retired | Retire M-010 and add it again after the new rows; rows above M-010, against today's plan contract |
| D-11 | The I-003 release runs `specstral check` with the bundle that M-011 builds (`plugin/bin/specstral check`), not the installed 0.2.0 CLI; the retired IDs M-007 to M-009 stay in the text | The user's pick: the release session runs the installed CLI, which still reports the 12 errors after the fix is built; the text is the record of the retired IDs | Remove the IDs from the text (M-005 `spec.md` belongs to `define`); install the built plugin before the release, against `constitution.md` |
| D-12 | B-049 joins M-011 | The user's pick: both change `setup-and-plan.md` `## plan` and the plan skill, so one spec settles the ID lifecycle | B-049 as a later quick |
