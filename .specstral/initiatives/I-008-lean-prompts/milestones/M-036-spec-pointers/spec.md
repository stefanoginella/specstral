---
id: M-036
title: spec pointers
type: docs
rigor: lean
uat: no
status: building
spec_hash: 7fe41371820106cc3c972d1846d8bad03263d912c5df32742dbb2d6d0f582533
---

## Goal

The spec (`.specstral/architecture/`) restates many plugin rules: word for word in 129 runs of 20 or more words, and more in other words (B-240). Each copy is a second place that the wording cuts of M-039 and M-040 must find and edit, and a place where the two drift apart. This milestone gives each rule one home (I-008 D-03): the spec keeps the contracts and their whys, and a spec line that restates a plugin rule becomes a pointer to the plugin file and section. The readers are the sessions that work in this repo, which read the spec as the source of truth, and the maintainer who cuts the plugin next.

## Scope

- Every area file of `.specstral/architecture/`, judged by meaning: each line that restates a plugin rule, in any words, becomes a pointer to the plugin file and section (D-02).
- The contract tables that a plugin prompt carries word for word: the writers table of `project-files.md` `## Writers` (`references/writers.md`), the routing table of `release-and-quick.md` `## quick` (`references/routing.md`), and the severity table of `review.md` `## Pipeline` (`references/review.md`, `agents/reviewer.md`) live in the plugin; the spec keeps one line each (D-01).
- A spec line that disagrees with the plugin rule it restates stays, with a backlog row (D-05).
- `AGENTS.md` `## Product` and `architecture.md` `## Product contracts`: a pointed plugin file is part of the source of truth, and a new spec line points instead of restating (D-01).
- Measured on 2026-12-15 (a word-window script over `.specstral/architecture/**/*.md` and `plugin/**/*.md`): runs of 20 or more words shared word for word are 4,865 of the spec's 64,632 words (7.5%), 129 runs in 21 files; runs of 40 or more words are 1,950 words (3.0%) in 11 files. Largest: `workspace-combined-release.md` (688 words in 21 runs, `references/release-combined-workspace.md`), `project-files.md` (411 words, the writers table 270 of them), `review.md` (389 words), `doc-fates.md` (376 words, `references/setup-docs.md`), `release-and-quick.md` (314 words), `combined-release.md` (301 words, `references/release-combined.md`), `prompt-rules.md` (230 words), `git.md` (222 words, `references/build-rules.md`). The `AGENTS.md` managed block is the plugin's own output, not a copy.

## Out of scope

- The safety texts: `secrets.md`, `principles.md` `## Safety`, and `workspace-flow.md` `## Git in the client repo` keep their text (D-03).
- Any change to `plugin/` text: a plugin rule that disagrees with the spec gets a backlog row (D-05); the wording cuts are M-039 and M-040.
- The guard lint against new spec copies and stale pointers: a backlog row due at M-037 (D-04).
- The growth brake and the area-file splits of the "Living file size" row (B-203, B-208, B-214).

## Acceptance criteria

- AC-01: `project-files.md` `## Writers`, `release-and-quick.md` `## quick`, and `review.md` `## Pipeline` each hold, in place of the writers, routing, and severity tables, one line with the contract's purpose, its why, and a pointer to the plugin file and section that holds the table, when a reader opens them.
- AC-02: No area file of `.specstral/architecture/` holds a run of 20 or more words that a plugin `.md` file holds word for word, outside the safety texts of D-03, when a reader compares them with the word-window count of `## Scope`.
- AC-03: Each area-file line that restated a plugin rule in other words is a pointer to the plugin file and section that holds the rule, and the why of each contract (a file, section, ID, state, CLI output, or gate) is still in the spec, when a reader reads an area file next to the plugin files that it names.
- AC-04: Each pointer names a plugin file that exists and a section heading of that file, when a reader follows it.
- AC-05: Each fact of a removed spec line is in the plugin file that its pointer names, or still in the spec; a spec line that disagrees with its plugin rule stays as it was, and `roadmap.md` `## Backlog` holds a row that names both files and the difference, when a reader compares the milestone diff with the plugin.
- AC-06: `secrets.md`, `principles.md` `## Safety`, and `workspace-flow.md` `## Git in the client repo` hold each rule that they held at the start of the milestone, when a reader compares them with that text.
- AC-07: `AGENTS.md` `## Product` and `architecture.md` `## Product contracts` say that a plugin file that a spec line points to holds that rule's wording and is part of the source of truth (changed first, like an area file), and that a new spec line points to a plugin rule instead of restating it, when a reader opens them.

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | A contract that a plugin prompt carries word for word (the writers table, the routing table, the severity table) lives in the plugin file; the spec keeps one line with its purpose, its why, and the pointer; `AGENTS.md` and `architecture.md` `## Product contracts` say that a pointed plugin file is part of the source of truth | The user's choice in batch 1: a session reads the plugin at runtime and the spec does not ship, so only the plugin copy can be the one; the audit edits one place | The spec keeps the table and a lint keeps the plugin copy equal; both keep their copy as today |
| D-02 | The sweep covers every area file by meaning: each line that restates a plugin rule in any words becomes a pointer; no run of 20 or more words shared word for word is left, outside the safety texts of D-03; a contract's why stays in the spec, a pointed rule's why lives with the rule | The user's choice in batch 1: word-for-word runs are 7.5% of the spec at 20 words (2026-12-15) and B-240 found 13.6% at shorter runs; a reworded copy is the one the M-039 and M-040 cuts would miss | Only the runs of 20 or more words (129 runs, 21 files); only the runs of 40 or more words (11 files) |
| D-03 | The safety texts keep their text: `secrets.md`, `principles.md` `## Safety`, and the fixed git forms of `workspace-flow.md` `## Git in the client repo` | The user's choice in batch 1: I-008 D-03 names safety among the contracts that the spec holds, the plugin copies are lint-equal (`testing.md` prompt lint), and no safety text moves, so the milestone stays `lean` | The safety rules point to the plugin's lint-kept lines too (a P×I 6 move, `strict`) |
| D-04 | No guard in this milestone: a backlog row, due at M-037, for a prompt-lint rule that fails on a run of 40 or more words shared by an area file and a plugin file, and on a spec pointer whose plugin file or section is missing | The user's choice in batch 1: `docs` is documentation only (`architecture/milestone-types.md`), and M-037 moves the `build-rules.md` and `review.md` sections that pointers name, so its define takes the row | The lint rule here, with the type changed to `feature`; no guard |
| D-05 | A spec line that disagrees with the plugin rule it restates stays as it is, with no pointer, and each disagreement becomes a backlog row to fix the plugin | The user's choice in batch 2: a `docs` milestone changes no plugin text and runs no evals, and a pointer to a different rule would change a contract that no one decided | Fix the plugin here (plugin changes and reached evals in a docs milestone); the plugin wins (the contract changes undecided) |
