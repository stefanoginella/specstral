---
id: M-041
title: unit sizes
type: feature
rigor: lean
uat: no
status: building
spec_hash: a36af8c4456c6946b7a3ddff6c8bd3ce26dc2400444a2643d27890b642a21775
ac_test_commits:
  - 16f67674eb356668fa623087c114abaaf2d6200e 2d48d601e1de
  - d6fadd757cdfda1bd85de1aac4620388e2ba1a87 a36af8c4456c
---

## Goal

The size caps of a quick, a milestone, and an initiative were set by judgment, and the records of finished units show that they bind but cause no strain: 26 of 30 quicks sit at the 3-AC cap, 15 of 36 milestones at 8 ACs, and fix rounds and findings do not rise with the AC count (R-011). This milestone raises the caps to what the records support, so that the solo developer who uses Specstral gets units as big as the models handle well, with fewer split ideas and fewer milestones and initiatives, and a quick of the new size gets the questions that its size needs (B-237).

## Scope

- The evidence: [R-011](../../../../research/R-011-unit-sizes.md) (the AC counts, fix rounds, and findings of 30 quicks and 36 milestones, the milestone counts of 6 initiatives, and the ideas that `quick` routed away; 2026-12-21).
- The caps (D-01 to D-04, D-06, D-07): a quick at most 6 ACs (a CLI error, as today); a milestone soft-warns at about 12 ACs or about 15 tasks, a `design` milestone included; the first `feature` milestone keeps the thin-slice rule with no AC number of its own; an initiative soft-warns at about 12 milestones.
- The quick interview (D-09 to D-11): it always runs for a quick of 4 to 6 ACs and for an insisted new interface, in at most 6 batches.
- The session context at the new sizes (D-12, D-14): a quick of 4 to 6 ACs builds in a new session after its approval, and a `lean` milestone of more than 8 ACs gets one `implementer` per group of at most 8 AC items.
- The spec first, then the plugin: `work-units.md`, `release-and-quick.md`, `milestone-types.md`, `setup-and-plan.md`, and `cli.md` of `.specstral/architecture/`; `plugin/references/routing.md`, `plugin/references/roadmap-match-plan.md`, `plugin/references/build-rules.md`, and the `quick`, `define`, and `plan` skills; the CLI cap and its tests.
- Eval cases: a new `quick` case for an idea that needs 7 ACs (D-08), and cases for the broader quick interview; `quick-route-away` keeps its new-interface route.

## Out of scope

- Parallel units: the `## Later` worktree row.
- A routing change other than the AC cap (D-05).
- A CLI check of the milestone and initiative caps: they stay soft warnings of the prompts.
- A measure of the session context of `build` and `quick`: B-287 (D-13).

## Acceptance criteria

- AC-01: `specstral check` and `specstral set Q-### defined --approve` accept a quick with 6 ACs, and report or refuse a quick with 7 ACs with a `quick-acs` message that names the cap of 6, when they run on that quick.
- AC-02: `/specstral:quick` proposes a route away that names the AC rule, and creates no unit and no branch, when the idea needs 7 ACs.
- AC-03: `/specstral:quick` asks the user about edge cases, error cases, or limits before gate 1, when its draft has 4 to 6 ACs.
- AC-04: `/specstral:quick` asks the user to choose the shape of the new interface, with the options and their trade-offs, before gate 1, when the user insisted on a quick for a new public interface.
- AC-05: The plugin files state a quick cap of 6 ACs and a quick interview of at most 6 batches, and no plugin file states a quick cap of 3 ACs or a quick interview of at most 4 batches.
- AC-06: The plugin files state a milestone warning at about 12 ACs or about 15 tasks (a `design` milestone included), the thin-slice rule of the first `feature` milestone with no AC number of its own, and an initiative warning at about 12 milestones, and no plugin file states about 8 ACs, about 10 tasks, about 5 ACs, or about 8 milestones as a cap.
- AC-07: `/specstral:quick` ends the session after the gate-1 approval, with no AC test or code written and `/specstral:quick Q-###` as the next command in a new session, when the quick has 4 to 6 ACs; a quick of 1 to 3 ACs goes on to its build in the same session.
- AC-08: `/specstral:build` of a `lean` milestone spawns one `implementer` per group of at most 8 AC items, one after another, when the milestone has more than 8 ACs; with 8 ACs or fewer, it spawns one `implementer` for all of them.

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | A quick has at most 6 ACs (a hard cap, as today) | The user's choice in batch 1: 26 of 30 quicks sit at the 3-AC cap, fix rounds do not rise with the AC count, and lean milestones of 5-8 ACs ran the same build flow with the same 1-2 fix rounds (R-011) | Keep 3; raise to 4 or 5; no AC count, a soft warn only |
| D-02 | A milestone soft-warns at about 12 ACs | The user's choice in batch 1: 15 of 36 milestones sit at 8 ACs, the one at 9 (M-035) went normally, and findings follow rigor and domain, not the AC count (R-011) | Keep about 8; about 10 |
| D-03 | The first `feature` milestone of an initiative keeps the thin-slice rule (the main path end to end, plus only the edge cases it needs to be usable) with no AC number of its own; the milestone cap holds for it | The user's choice in batch 1: 3 of 6 first feature milestones went over about 5 ACs (6, 7, 9), all with normal builds (R-011) | Keep about 5; raise to about 7 |
| D-04 | An initiative soft-warns at about 12 milestones | The user's choice in batch 1: initiatives had 2 to 11 milestones (R-011) | Keep about 8; lower to about 6 |
| D-05 | The routing rules stay as they are, except the AC cap | The user's choice in batch 2: the ideas routed to `plan` were contract changes of 2-3 milestones and 15 ACs each, over 6 ACs anyway (R-011; the I-005 and I-006 plans) | A small new interface (an option, an optional field, a config key) stays a quick with rigor `strict` with no insist; a backlog row |
| D-06 | A milestone soft-warns at about 15 tasks | The user's choice in batch 2: at about 12 ACs a `strict` milestone needs more tasks, and a 10-task warn would fire first; the most tasks so far were 9 (M-019, R-011) | Keep about 10; no task warn |
| D-07 | A `design` milestone splits by surface over about 12 ACs, the milestone cap | The user's choice in batch 2: one cap for every milestone type | Keep about 8 |
| D-08 | A new `quick` eval case: an idea that needs 7 ACs is routed away before any unit exists | The user's choice in batch 2: the session applies the cap when it drafts the ACs, and no eval case covers that step; the CLI tests cover only `check` and `set` | CLI tests only |
| D-09 | The quick interview always runs for a quick of 4 to 6 ACs and for a quick with a new interface that the user insisted on: it asks the edge cases, error cases, and limits, as a `lean` define does, and for an insisted interface also its shape (the options with their trade-offs); other quicks keep today's optional interview | The user's input in batch 2 and choice in batch 3: these quicks now have the size of a small lean milestone, and a new interface is hard to change after release | Every quick; also a quick on a sensitive path |
| D-10 | The quick interview has at most 6 batches (today 4) | The user's choice in batch 3: room for the deeper tree of a broader quick | Keep 4, as a `lean` define (usually 2-4) |
| D-11 | The 6-batch cap stays a written limit of the quick interview, with no routing rule | The user's choice in batch 4 | A tree over 6 batches is gate 3 with a route to `plan`; a soft guide with no limit |
| D-12 | A quick of 4 to 6 ACs ends its session after the gate-1 approval, and `/specstral:quick Q-###` builds it in a new session (the resume from `defined` exists) | The user's choice in batch 5: with D-09 and D-10 its interview and its build would share one session; a milestone already runs `define` and `build` in separate sessions | No break: rely on the orchestration and compaction |
| D-13 | The measure of the session context (the largest context in the eval traces, and compactions and handoffs in the unit record) is backlog row B-287, not part of M-041 | The user's choice in batch 5: it needs eval runs and a record format change; no record holds the data today (R-011) | In M-041; no measure |
| D-14 | A `lean` milestone of more than 8 ACs gets one `implementer` per group of at most 8 AC items, in build order, one after another; 8 ACs or fewer keep one `implementer` | The user's choice in batch 5: at about 12 ACs, one implementer for all AC items carries the whole change in one context; lean milestones of 8 ACs with one implementer ran 1-2 fix rounds (R-011) | A backlog row after the B-287 measure; no change |

## Amendments

- D-15: The two plugin-wide checks of M-039 in `test/audit-sessions.test.ts` (the M-039.AC-02 rule check and the M-039.AC-04 keep check) compare the M-039 baseline with a golden snapshot of the 11 skill bodies and 37 reference files at the M-039 close (63a1dc4), not with the working tree. They locked every later rule change to the M-039 wording, and the AC-04 check kept the quick's "at most 4 batches", which AC-05 forbids. A golden file, as CI checks out only the last commit. The user's choice at gate 3.
