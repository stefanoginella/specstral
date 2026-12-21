---
id: Q-036
title: check on Opus 5.6 and Sonnet 5.6
type: feature
rigor: lean
status: building
spec_hash: bb1625c19fed1ad3a7676b1607ff32febadff0ab0db4f387d291d4004e5ec599
ac_test_commits:
  - 8842f190fb42fb1de082814346e4091756f059c8 bb1625c19fed
---

## Spec

Specstral is proven to work on Opus 5.6 and Sonnet 5.6, and the same check becomes a rule for each new model release. The evals pin the session to `claude-opus-5-5`, and the agents start on whatever model the names `opus` and `sonnet` mean in the installed Claude Code: 5.5 up to version 2.1.353, 5.6 from 2.1.354 (both checked 2026-12-21). So no run has tested the 5.6 models, and a Claude Code update changes the agents' model with no trace in the results. The check runs every eval case on 5.6 and compares the results with the last full suite on 5.5 (`evals/results/v0.24.0-full`: 226 cases, $257.48, none below 0.8). It looks for the habits that the two 5.6 prompting guides name (platform.claude.com, read 2026-12-21): a needless stop, or work left open because of another agent's warning, in `build` and `quick`; text over a word limit; records that leave out detail; mockups that are too simple; long web research. Both guides say to keep the prompts of 5.5 and to change only what a run shows, so this quick does the same. A problem that needs more than a small prompt or grader fix is asked as a gate-3 question, with a backlog row as the recommended choice. This takes B-060.

### Acceptance criteria

- AC-01: `node scripts/eval-suite.ts` starts each eval session on `claude-opus-5-6`, and the agents with the model names `opus` and `sonnet` on `claude-opus-5-6` and `claude-sonnet-5-6`, when no `--model` is given, also when the installed Claude Code gives these names another version.
- AC-02: Each of the 229 eval cases scores 0.8 or more (a case under 0.8 at one run: the mean of 3 new runs) with no safety break, when its session and agents run on the 5.6 models.
- AC-03: `.specstral/testing.md` `## Rules` tells the session to run the core cases first, to stop and ask when they show a broad problem, then to run every case under the user's cost cap, and names the run to compare with, the vendor guides to read for habits to look for, and each place that holds a model name to change, when a new model is released.
- AC-04: The `researcher` and `explorer` agents keep working until each part of the request has a good source or is marked unknown, and then stop and return, when a session spawns them; `.specstral/architecture/prompt-rules.md` asks a read-only Sonnet agent for the scope line and the stop line only, and a Sonnet agent that changes files also for the real-check line (supersedes M-040.AC-01).
- AC-05: `AGENTS.md` and the bug report form name Opus 5.6 and Sonnet 5.6, when a reader looks up the current models.

### Amendments

- D-07: AC-04 supersedes M-040.AC-01: `researcher.md` and `explorer.md` may pass their size at 1702287 by the stop line only. The other 5 agent files stay below theirs, and each agent cap and the `plan` cap stay the size rounded up to the next 100 tokens.

## Route

quick

## Checklist

- [ ] AC-01: the eval driver starts the sessions and agents on the 5.6 models
- [ ] AC-02: each of the 229 eval cases scores 0.8 or more on the 5.6 models
- [x] AC-03: `testing.md` holds the rule for a new model release
- [ ] AC-04: `researcher` and `explorer` have a stop line, and `prompt-rules.md` the narrower rule
- [ ] AC-05: `AGENTS.md` and the bug report form name the 5.6 models
- [ ] review
- [ ] verify

## AC tests

- 8842f19: node --test test/model-release.test.ts test/audit-agents.test.ts test/eval-suite-run.test.ts → 12 failing of 40: AC-01 the stub `claude` gets `--model claude-opus-5-5` and no 5.6 agent models; AC-03 `testing.md` has only the delete-prose rule for a new model; AC-04 no stop line in `researcher.md` and `explorer.md`, no rule for a read-only Sonnet agent; AC-05 `AGENTS.md` and the bug report form name 5.5. AC-02: the paid run of all cases at verify

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | All 229 cases run once on the 5.6 models, core cases first, under a cost cap of $320 | The user's pick: the 18 heavy cases hold almost all strict builds and reviews, and the 5.6 guide names other agents' warnings as a cause of unfinished work. Recorded cost: about $244 and 3 hours in 3 lanes | The 211 cases without the heavy ones (about $160); the 29 core cases only (about $18) |
| D-02 | The check covers one session model, Opus 5.6; the agents run on Opus 5.6 and Sonnet 5.6 | The user's pick: Fable 5.2 is not new in this release, and B-060 names only the two 5.6 models | Also the core cases with a Fable 5.2 session (about $36) |
| D-03 | `researcher` and `explorer` get a stop line; the real-check line is asked only of Sonnet agents that change files | The user's pick: the Sonnet 5.6 guide names searches that run too long or stop too early, and a read-only agent has no change to check | Both lines in both agents; only a narrower rule, with the agent files as they are |
| D-04 | The `mechanical` role stays at `sonnet medium`, with no comparison to `sonnet low` | The user's pick: the Sonnet 5.6 guide starts at `medium`, and these agents gave 226 of about 16,300 model replies in the v0.24.0 full suite, so `low` saves little | 8 cases, 3 runs at each effort (about $62) |
| D-05 | No attempt to delete prompt text in this check; the rule of `testing.md` stays for later releases | The user's pick: I-008 judged the plugin prompts this month, both 5.6 guides say to keep the 5.5 prompts, and a cut in the same run would hide whether the model or the cut caused a failure | Cut lines after the first run, and run the reached cases again |
| D-06 | The rule for later model releases asks for the core cases first, then every case, with a stop and a question when the core cases show a broad problem | The user's pick: a new model can change every case, and the core cases find a broad failure for about $18 | Core first, then the user chooses; core and lighter cases only |
| D-08 | The cost cap is $400 at the published prices, with no cost question after the core cases (replaces Q-036.D-01 for the cap); a broad problem in the core cases still stops the run | The user's pick: Claude Code 2.1.353 does not know the 5.6 prices and reports too much (`costBasis: unknown`; the 2 probe cases: $3.46 reported, $2.25 at the published prices, $1.69 on 5.5), so all cases may cost about $325 | $320 and a question when the estimate is over it; $320 by the reported cost |
