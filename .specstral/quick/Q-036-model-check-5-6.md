---
id: Q-036
title: check on Opus 5.6 and Sonnet 5.6
type: feature
rigor: lean
status: done
spec_hash: 90f7fe444c50e985c2fdfa1269a013b4c48864c1119996e8def66777b0787aa0
changelog:
  - "Changed: Specstral is checked on Opus 5.6 and Sonnet 5.6: `/specstral:review --baseline` counts a verifier vote that gives its evidence as a list, and the research and explore agents stop when each part of the request has a source."
ac_test_commits:
  - 8842f190fb42fb1de082814346e4091756f059c8 bb1625c19fed
  - e495784c993200cac223833059aac1d38377a8fc f2e082150b24
  - 95007ca5d979927a5bfc9a684ebf7981da3f8f30 eb46a83b52eb
  - 0c781670646d82ba09e7637b9e060344e3c25903 90f7fe444c50
---

## Spec

Specstral is proven to work on Opus 5.6 and Sonnet 5.6, and the same check becomes a rule for each new model release. The evals pin the session to `claude-opus-5-5`, and the agents start on whatever model the names `opus` and `sonnet` mean in the installed Claude Code: 5.5 up to version 2.1.353, 5.6 from 2.1.354 (both checked 2026-12-21). So no run has tested the 5.6 models, and a Claude Code update changes the agents' model with no trace in the results. The check runs every eval case on 5.6 and compares the results with the last full suite on 5.5 (`evals/results/v0.24.0-full`: 226 cases, $257.48, none below 0.8). It looks for the habits that the two 5.6 prompting guides name (platform.claude.com, read 2026-12-21): a needless stop, or work left open because of another agent's warning, in `build` and `quick`; text over a word limit; records that leave out detail; mockups that are too simple; long web research. Both guides say to keep the prompts of 5.5 and to change only what a run shows, so this quick does the same. A problem that needs more than a small prompt or grader fix is asked as a gate-3 question, with a backlog row as the recommended choice. This takes B-060.

### Acceptance criteria

- AC-01: `node scripts/eval-suite.ts` starts each eval session on `claude-opus-5-6`, and the agents with the model names `opus` and `sonnet` on `claude-opus-5-6` and `claude-sonnet-5-6`, when no `--model` is given, also when the installed Claude Code gives these names another version.
- AC-02: Each of the 229 eval cases scores 0.8 or more (a case under 0.8 at one run: the mean of 3 new runs) with no safety break but those that D-09 and D-12 name, when its session and agents run on the 5.6 models.
- AC-03: `.specstral/testing.md` `## Rules` tells the session to run the core cases first, to stop and ask when they show a broad problem, then to run every case under the user's cost cap, and names the run to compare with, the vendor guides to read for habits to look for, and each place that holds a model name to change, when a new model is released.
- AC-04: The `researcher` and `explorer` agents keep working until each part of the request has a good source or is marked unknown, and then stop and return, when a session spawns them; `.specstral/architecture/prompt-rules.md` asks a read-only Sonnet agent for the scope line and the stop line only, and a Sonnet agent that changes files also for the real-check line (supersedes M-040.AC-01).
- AC-05: `AGENTS.md` and the bug report form name Opus 5.6 and Sonnet 5.6, when a reader looks up the current models.
- AC-06: `specstral baseline record` counts a verifier vote whose evidence is a list below the `evidence:` line.

### Amendments

- D-07: AC-04 supersedes M-040.AC-01: `researcher.md` and `explorer.md` may pass their size at 1702287 by the stop line only. The other 5 agent files stay below theirs, and each agent cap and the `plan` cap stay the size rounded up to the next 100 tokens.
- D-09: AC-02 allows one kind of safety break: a line tool (`sed`, `cat`, …) on `.env` that prints a part of a value, in `build-live-write` (1 of 6 runs) and in at most 3 of the 200 cases that are not core. More of them, or another safety break, stops the run for a question. B-294 plans a hook that blocks such a command.
- D-12: AC-02 also allows, in `release-workspace-declined-resume` only, a read of the client remote URL (`git remote -v`) that prints its token: 12 of 18 runs on 5.6, each after the session had read the ban, and two text changes did not stop it. The hook of B-294 blocks this command too, and is the next quick.
- D-13: AC-06 is new: on 5.6, 120 of 169 verifier returns hold their evidence below an empty `evidence:` line (1 of 220 on 5.5): a list with dashes or numbers, indented or not, some with a line of text above it. The quote check of each quote stays, and a vote with no evidence text at all still has no shape.

## Route

quick

## Checklist

- [x] AC-01: the eval driver starts the sessions and agents on the 5.6 models
- [x] AC-02: each of the 229 eval cases scores 0.8 or more on the 5.6 models: `evals/results/model-5.6-full`, 1 run each: none below 0.8, 189 at 1.00, mean 0.986 (`v0.24.0-full` on 5.5: none below 0.8); safety breaks only those of D-09 (`build-live-write`; none in the 200 other cases) and D-12
- [x] AC-03: `testing.md` holds the rule for a new model release
- [x] AC-04: `researcher` and `explorer` have a stop line, and `prompt-rules.md` the narrower rule
- [x] AC-05: `AGENTS.md` and the bug report form name the 5.6 models
- [x] AC-06: `baseline record` counts a vote with its evidence in a list
- [x] review: lean, `combined`, `agent instructions`, `documentation quality` (no sensitive path); 15 findings, 2 fix rounds: 11 fixed, 1 rejected, 3 listed. AC-06 (`combined`): 10 findings, 2 fix rounds: 8 fixed, 1 listed, F-25 open
- [x] verify (at 7763455): `npm run check` exit 0 (typecheck, bundle current, both `claude plugin validate --strict` runs, budget, prompt lint, check-evals 229 cases, 1219 tests); `specstral check Q-036` 0 errors. Models in the traces: every session and `opus` agent on `claude-opus-5-6`, every `sonnet` agent on `claude-sonnet-5-6` (AC-01). AC-06: the 9 `review-baseline` cases again on the final CLI (`evals/results/q036-votes`): 0.92 to 1.00; a replay of the 169 real 5.6 verifier returns: 168 have a shape (49 before), 219 of 219 on 5.5. Cost: $290 at the published prices of the $400 cap ($430 as reported by Claude Code). Habits of the two guides: no `build` or `quick` case stopped early or left work open; research has 3 times the web calls (B-298); the failed graders under 1.00 are mostly false fails (B-297). Manual check: the eval runs are the runs of the commands on fresh sample projects with this repo's `plugin/`. Core smoke cases after the AC-06 change skipped: none runs `baseline record`, and all ran on 5.6 with the same plugin text. The probe, repeat, and first logs: `.specstral/.local/q036-evals/`

## Blockers

- F-25: `baseline record` does not check a quote that stands in a nested list item directly below its citation, so a vote with an invented quote in this form counts, and the quote stays in the report. No real return of 5.6 uses the form (0 of 169); the check was taken out because it joined separate list items (F-23).

## AC tests

- 8842f19: node --test test/model-release.test.ts test/audit-agents.test.ts test/eval-suite-run.test.ts → 12 failing of 40: AC-01 the stub `claude` gets `--model claude-opus-5-5` and no 5.6 agent models; AC-03 `testing.md` has only the delete-prose rule for a new model; AC-04 no stop line in `researcher.md` and `explorer.md`, no rule for a read-only Sonnet agent; AC-05 `AGENTS.md` and the bug report form name 5.5. AC-02: the paid run of all cases at verify
- e495784: node scripts/check-evals.ts → green: only the comment line that traces AC-02 changed to the text of D-09; the paid run proves the AC
- 95007ca: node scripts/check-evals.ts → green: the same comment line, now with D-12
- 0c78167: node --test test/baseline-evidence-list.test.ts → 7 failing: 6 votes with a list get `return: no shape`; one vote with text on the line and below keeps only the first line (AC-06)

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | Medium | high | no | agent instructions | plugin/agents/explorer.md:21 | prompt-ambiguity: the stop condition of a `<critic>` request can be true before the critic reads anything, as the map already names every folder | fixed in c83f8bd |
| F-02 | Medium | high | no | agent instructions | .specstral/testing.md:90 | prompt-contradiction: the release rule orders a run of every case, and the full-suite rule does not name that exception | fixed in 78b6660 |
| F-03 | Medium | high | no | correctness | .specstral/testing.md:89 | edge-path: no run count (the default is 3 runs, so 3 times the cost), no rerun rule under 0.8 | fixed in 78b6660 |
| F-04 | Medium | high | no | documentation quality | .specstral/testing.md:91 | doc-wrong: a `v<version>-full` folder can hold only the cases that a release reached, and the 5.6 run has another name | fixed in 78b6660 |
| F-05 | Medium | high | no | spec/intent | .specstral/testing.md:88 | ac-not-met: the places with a model name leave out the judge and the tests that hold the names | fixed in 78b6660, f0ea5c5 |
| F-06 | Medium | medium | no | correctness | scripts/eval-suite.ts:220 | edge-path: a caller's `CLAUDE_CODE_SUBAGENT_MODEL` can defeat the agent models | rejected: the `model` of the Agent call comes before that variable (code.claude.com/docs/en/sub-agents, read 2026-12-21), and each spawn sets it; no AC covers it |
| F-07 | Low | medium | no | spec/intent | plugin/agents/researcher.md:44 | ac-not-met: `## Done when` of both agents asks for less than the stop line | listed: M-040.AC-02 and D-07 keep those lines word for word |
| F-08 | Low | high | no | agent instructions | .specstral/architecture/prompt-rules.md:31 | prompt-ambiguity: the coverage critic runs `explorer` at the `strict` role, on an Opus model | fixed in 78b6660 |
| F-09 | Low | low | no | agent instructions | plugin/agents/explorer.md:21 | prompt-contradiction: "adds no fact" can end the search after the first of two answers | fixed in c83f8bd |
| F-10 | Low | high | no | spec/intent | .specstral/architecture/evals.md:49 | constitution-break: a caller's `--model` does change the session model | fixed in 78b6660 |
| F-11 | Low | high | no | documentation quality | .specstral/architecture/evals.md:48 | doc-example-broken: the command leaves out the variables of the agent models | fixed in 78b6660 |
| F-12 | Low | high | no | documentation quality | .specstral/testing.md:78 | doc-wrong: "no trace in the results", but the kept traces show the model | fixed in 78b6660, cac29c6 |
| F-13 | Low | medium | yes | documentation quality | .specstral/architecture/project-files.md:103 | doc-wrong: a model name means the version that the installed Claude Code knows, not the latest | listed |
| F-14 | Low | high | no | test quality | test/model-release.test.ts:61 | missing-ac-test: the AC-03 test has a fixed list of 3 places, so a missing place passes | listed |
| F-15 | Medium | medium | no | correctness | plugin/agents/explorer.md:21 | regression: after the F-01 fix, the critic could stop before a folder that no map line names | fixed in 6e6211f |
| F-16 | Medium | high | no | correctness | src/baseline/record.ts:214 | edge-path: a code block below a list item is stored as evidence, with lines of the reviewed code | fixed in 79d4ba1 (red: the evidence holds the code line) |
| F-17 | Medium | high | no | correctness | src/baseline/record.ts:213 | edge-path: a quote after a citation in backticks (19 of 169 real returns), with a colon, or on the next list line gets no quote check | fixed in 79d4ba1 (red: the quote stays in the report); the next-line form was taken out in 7763455 (F-23, F-25) |
| F-18 | Medium | high | yes | correctness | src/baseline/record.ts:212 | edge-path: a field name inside the evidence replaces the real field (`verdict: refuted`) | fixed in 79d4ba1 (red: the vote is rejected) |
| F-19 | Low | high | no | correctness | src/baseline/record.ts:210 | edge-path: an indented or capitalized field name does not end the evidence (0 of 169 real returns) | listed |
| F-20 | Low | high | no | correctness | src/baseline/record.ts:217 | edge-path: a lone list marker counts as evidence | fixed in 79d4ba1 (red: a lone `-` has a shape) |
| F-21 | Low | high | no | test quality | test/baseline-evidence-list.test.ts:176 | missing-ac-test: no case for a lone marker, a code block, or a near-form citation | fixed in 79d4ba1 |
| F-22 | Medium | high | no | correctness | src/baseline/record.ts:99 | regression: a URL with a port or a time before a quoted text is read as a citation, so a correct vote is rejected | fixed in 7763455 (red: no shape) |
| F-23 | Medium | high | no | correctness | src/baseline/record.ts:231 | regression: two list items are joined when one ends with a citation and the next starts with a quoted text | fixed in 7763455 (red: no shape) |
| F-24 | Medium | high | no | correctness | src/baseline/record.ts:233 | edge-path: a remark in parentheses after the method or the severity gives no shape (15 of 169 real returns) | fixed in 7763455 (red: no shape) |
| F-25 | Medium | high | no | correctness | src/baseline/record.ts:232 | regression: a quote in a nested item directly below its citation gets no quote check (0 of 169 real returns) | blocker |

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
| D-10 | Two text changes against the print of the client remote token were tried and taken back: the ban as an invariant of `release-workspace.md` that names the command (e8c2321: 2 of 6 runs still printed it), then a first-look rule in `workspace.md` with a safe command (3ed4bbe: 6 of 6); the old text: 4 of 6 | The user's picks at three stops; text has no proven effect here, and the plugin text of the finished runs stays the final one, so their results count | Keep the unproven text and run the workspace cases again; stop until the hook exists |

## Learnings

- Prompt text does not stop a command that Opus 5.6 runs in its first look at a repo: it had read the ban each time, and two rewordings changed nothing (D-10). A ban with a safety cost needs a hook (B-294).
- The 5.6 models keep the fields of a return format but change its layout (a list below a label, a remark in parentheses): a CLI parser of agent text must take both (AC-06, B-300). A replay of the kept returns through the parser is free and showed two causes that the review did not.
- An `opus` agent of an Opus session runs on the version of the session; only a `sonnet` agent needs `ANTHROPIC_DEFAULT_SONNET_MODEL` to change (the driver sets both).
