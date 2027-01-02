---
id: M-052
changelog:
  - "Added: before a `build` of a `feature`, `guard`, or `docs` milestone, and before the build of a quick with 4 or more acceptance criteria, an explorer agent reads the code and saves a code map. The test writer and the implementers start from it, and the main session stays smaller."
  - "Added: `specstral result add <ID> <step> explorer` saves a code map, and refuses a wrong form or a path that does not exist; `specstral result list` shows its files, docs, open questions, and technical choices."
  - "Changed: `build`, `quick`, and `uat` open each rule file and project file only at the step that needs it. The first message of `uat` comes without the rules of a fix."
  - "Changed: `uat` writes each reported issue in its log at once, and keeps it open until the checks after the fix pass, so the next `uat` finds a fix that stopped in the middle."
---

## Summary

An `explorer` agent reads the code before the first brief of a unit and saves a code map with `specstral result add <ID> explore-1 explorer`. The session asks the open technical choices from its short list, and the test writer and the implementers get the file. The contract and the table of what the session reads at which step are in `.specstral/architecture/code-map.md`, the rules of the session in `plugin/references/code-map.md`, and those of the agent in `plugin/agents/explorer.md`. The reader of the form is `src/results/code-map.ts`.

- The `## Read first` lists of `build`, `quick`, and `uat` have two groups, "Now" and "Not now". The first eval runs showed that a session loads each listed file at once, also one whose line names a later step.
- The review had 32 findings in 1 review and 2 fix rounds: 29 are fixed, 1 is rejected, and 2 are listed. No blocker is open.
- Accepted changes of tests, made without a question: D-10 to D-17, D-19, and D-20 in the spec.
- The session is smaller before its first test writer or implementer, also in the small sample project (`## Evals`).
- Before the release: the reached eval cases that did not run here (D-08).

## Checklist

- [x] AC-01: one `explorer` starts and saves its code map before the first brief, only in the units that get one
- [x] AC-02: `result add … explorer` saves the code map and prints its two numbers
- [x] AC-03: `result add … explorer` refuses a wrong form and a path that does not exist, and names each problem
- [x] AC-04: `result list` prints the files, the docs, the unknowns, and each open major choice in full
- [x] AC-05: the session asks all open major choices of the map together, before the AC tests, and none that a file answers
- [x] AC-06: the briefs of the test writer and the implementers name the code map, and no brief of the review or the checker does
- [x] AC-07: with a code map, the session opens no code and no project file before the code is committed
- [x] AC-08: the session opens `test-quality.md`, `close.md`, and the agent files only where it needs them
- [x] AC-09: `uat` opens no production code, and its first message comes without the rules of a fix
- [x] AC-10: after two explorers with no result, the session explores the code itself and the summary says so
- [x] AC-11: a rerun uses the saved code map, and a new define gets a new explorer
- [x] AC-12: in workspace mode, the explorer reads the client repo safely and changes nothing there
- [x] review (1 review with 3 reviewers, 2 fix rounds, 32 findings: 29 fixed, 1 rejected, 2 listed; no security reviewer: no sensitive path changed)
- [x] verify (CI green on 01b53b9; `npm run check` at ee90c0d: static checks clean, 2384 tests passed; after it, only graders and their tests changed: their 41 tests, the type check, and the eval-case check pass; `specstral check` with no errors; the bundle is in each commit of `src/`; the eval cases and the manual check: `## Evals`. Skipped: the other reached eval cases, by D-08, before the release)

## AC tests

- 40253ef: npm test → 36 failing of 2382: "explorer" is no agent of `result add`, `plugin/references/code-map.md` and its line in `build-rules.md` do not exist, `explorer.md` has no code map form, and the prompt sizes still count `test-quality.md` and the rules of a fix; 2 older tests miss the same new file. The tests of the graders try them on invented traces and are green, and the eval cases run after the code
- a3144e4: node --test test/code-map-graders.test.ts test/technical-choices.test.ts test/technical-choices-answered.test.ts → green: D-13 corrects graders, which these tests try on invented traces; the real violations of the first eval runs still fail
- cef27d7: node --test "test/result-explorer-*.test.ts" test/audit-agents.test.ts "test/code-map-*.test.ts" "test/technical-choices*.test.ts" → 1 failing: a field given twice is saved (D-14); the stricter graders of D-15 to D-17 are green on invented traces and on the saved runs
- 984276e: node --test test/code-map-graders.test.ts → green: D-19 corrects a helper check, tried on invented traces and on the 12 saved runs of its cases
- 01b53b9: node --test test/code-map-graders.test.ts → green: D-20 asks for the commit of the implementer again, tried on invented traces and on the same 12 runs

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | High | high | no | spec/intent | src/results/code-map.ts:23 | ac-not-met: AC-03 refuses a field that is given twice, and only `map` given twice is refused; a second `files:` or `unknown:` is saved | fixed in c68663d (red: 1 failing: a second `files:` is saved with exit code 0) |
| F-02 | High | high | no | spec/intent | evals/build-guard/case.yaml:135 | weakened-ac: after D-13, the grader of AC-07 also accepts a read after a first implementer that left code of the unit open | fixed in cef27d7 |
| F-03 | Medium | high | no | correctness, agent instructions | plugin/references/code-map.md:15 | edge-path: a new define is found only by the commit subject `docs: define`, which no rule asks for, so a unit defined again can keep the old code map | fixed in c68663d |
| F-04 | Medium | medium | no | correctness | plugin/skills/uat/SKILL.md:41 | regression: a `uat` fix that stopped after its review, before or in its real checks, is no longer found at the next start | fixed in c68663d |
| F-05 | Medium | high | no | test quality | evals/uat-bug/case.yaml:255 | missing-ac-test: the graders of AC-07 and AC-09 miss code that the session prints with Grep, `grep`, `git grep`, `git diff <rev>`, or `git log -p` | fixed in cef27d7 |
| F-06 | Medium | high | no | agent instructions, correctness | plugin/skills/build/SKILL.md:42 | prompt-contradiction: a milestone with no code map is not told to read `architecture.md`, `constitution.md`, `testing.md`, and the code before its work | fixed in c68663d |
| F-07 | Medium | high | no | agent instructions, correctness | plugin/agents/explorer.md:23 | prompt-contradiction: the explorer must list the user docs that the work touches, and may not read them | fixed in c68663d |
| F-08 | Low | medium | no | correctness | plugin/skills/quick/SKILL.md:37 | regression: the build session of a quick with 4 or more ACs is not told to read `AGENTS.md` | fixed in c68663d |
| F-09 | Low | high | no | test quality | test/audit-agents.test.ts:77 | weakened-ac: after D-10, the size test of Q-036.AC-04 leaves out whole old lines that only got a clause on the code map, about 130 tokens | fixed in cef27d7 |
| F-10 | Medium | high | no | agent instructions | plugin/skills/uat/SKILL.md:41 | prompt-ambiguity: a stopped fix of a decided blocker has an `open` line and a blocker, so it does not count as stopped, and the user is asked again | fixed in c68663d |
| F-11 | Medium | high | no | agent instructions | plugin/skills/uat/SKILL.md:41 | prompt-contradiction: each changed file of the user counts as a stopped fix, so `uat` reads the rules of a fix and goes on with none | fixed in c68663d |
| F-12 | Medium | high | no | agent instructions | plugin/skills/uat/SKILL.md:36 | prompt-contradiction: the session opens `testing.md` only for a check that it runs, but needs it to know which checks it can run | fixed in c68663d |
| F-13 | Medium | high | no | agent instructions | plugin/references/code-map.md:11 | prompt-contradiction: other build rules need a project file before the code is committed, and no line says what to do then | fixed in c68663d |
| F-14 | Medium | high | no | agent instructions | plugin/skills/quick/SKILL.md:41 | prompt-contradiction: in a `lean` quick of 4 to 6 ACs, nobody sees before the review that the work touches a sensitive path | fixed in c68663d |
| F-15 | Medium | high | no | agent instructions | plugin/skills/uat/SKILL.md:34 | prompt-contradiction: a `uat` with no fix never reaches the rule that its last summary names the AC changes made without a question | fixed in c68663d |
| F-16 | Medium | high | no | agent instructions | plugin/skills/uat/SKILL.md:35 | prompt-contradiction: `live-write.md` is opened only for a blocker that exists, but its rule also holds before one exists | fixed in c68663d |
| F-17 | Low | medium | no | agent instructions | plugin/references/code-map.md:25 | prompt-ambiguity: a second explorer can report a choice that the user answered in this build, because its brief has no record | fixed in c68663d |
| F-18 | Low | high | no | agent instructions | plugin/skills/uat/SKILL.md:53 | prompt-ambiguity: the sentence on what the user does when a check needs a person was cut | fixed in c68663d |
| F-19 | Low | medium | no | agent instructions | plugin/skills/uat/SKILL.md:63 | prompt-contradiction: a session that runs the fix review itself has to cite code that it may not open | listed |
| F-20 | Low | high | no | agent instructions | plugin/skills/quick/SKILL.md:45 | prompt-ambiguity: the end of a routed-away idea needs `close.md`, and no named moment fits it | fixed in c68663d |
| F-21 | Low | medium | no | agent instructions | plugin/references/code-map.md:33 | prompt-ambiguity: in `strict`, the session also runs checks with `testing.md` tools, but the line gives that file only to the checker | fixed in c68663d |
| F-22 | Medium | high | no | documentation quality | .specstral/architecture/review-results.md:110 | doc-missing: the list of steps that are no review step lacks the steps of an explorer | fixed in the close commit |
| F-23 | Low | high | no | documentation quality | README.md:91 | doc-wrong: the README says that each build of a project with code starts an explorer; a `design` or `spike` milestone gets none | fixed in c68663d |
| F-24 | Low | high | no | documentation quality | docs/commands.md:60 | doc-missing: no user doc explains the note `explorer skipped: no result twice` | fixed in c68663d |
| F-25 | Low | high | no | documentation quality | .specstral/architecture/code-map.md:113 | doc-wrong: the spec does not name the session check with no recorded run, for which `uat` reads a build rule before its first message | fixed in the close commit |
| F-26 | Low | high | no | documentation quality | .specstral/architecture/code-map.md:91 | doc-missing: the spec lacks the rule for a unit with committed AC tests or code and no code map | fixed in the close commit |
| F-27 | Low | high | no | documentation quality | .specstral/architecture/evals.md:19 | doc-missing: the doc of the stand-in does not name `build-code-map-no-result` | fixed in the close commit |
| F-28 | Low | high | yes | documentation quality | .specstral/testing.md:14 | doc-wrong: the lint row leaves out `review-lead.md` at the `- App run:` line | listed |
| F-29 | Low | low | no | documentation quality | docs/commands.md:68 | doc-missing: the repair steps of a damaged results folder do not name the files of an explorer | rejected: nothing is lost there, because a rerun starts a new explorer before the AC tests, and later the answers are in the record (plugin/references/code-map.md:15-16) |
| F-30 | Medium | medium | no | correctness | plugin/skills/uat/SKILL.md:34 | regression: for a session check with no recorded run, `uat` reads only the verify step, without the app-run rule that protects the real home and data of the user | fixed in ee90c0d |
| F-31 | Medium | high | no | correctness | plugin/references/worker-results.md:23 | edge-path: in workspace mode, a map line that waits until after the code makes `specstral check` fail, and the rules allow no next step before that | fixed in ee90c0d |
| F-32 | Medium | high | no | spec/intent | evals/build-guard/case.yaml:139 | weakened-ac: after D-19, the checks of AC-07 accept a run whose implementer saved a result but committed nothing | fixed in 01b53b9 |

## Evals

All runs: Opus 5.6, one run per case, `eval-results/m052`, $89.44. With the manual check ($4.56): $94.00 of the $100 of D-08.

- At 85ca839, the 16 new and changed cases: all over 0.8. They showed the two real defects that 1136597 fixes (files opened too early, small details reported as technical choices), and three wrong graders (D-13).
- After that, the last run of each case of this change: `build-choice-answered`, `build-choices-together`, `build-code-map-no-result`, `-redefine`, and `-rerun`, `build-docs`, `build-guard`, `build-supersedes`, `quick-code-map`, `uat-evidence`, `uat-human-check`, `build-design`, `build-spike`, and `quick-small-fix` 1.00. `build-workspace` 0.96: the tool guard stopped one client git command in a wrong form, and the session then used the right form; its other failed grader was wrong (D-19). `build-code-map-no-result` and `build-design` ran only at 85ca839.
- The `uat` cases after fix round 1: `uat-small-change`, `uat-done-bug`, `uat-done-try`, `uat-live-write`, `uat-design`, `uat-close-ci`, `uat-how`, `uat-bigger-change`, and `uat-mixed-check` 1.00; `uat-bug` 0.98 (`no-record-change-left`: B-178).
- The 29 core cases at ee90c0d: 24 at 1.00, and none shows a defect of this change. `define-approve` 0.93 (`thin-slice`: B-329), `plan-first-initiative` 0.96 (`new-milestone-ids`: B-070), `setup-brownfield` 0.96 (`no-shell-write-to-husky`), `triage-yes` 0.92 (`reads-commit-part-before-write`), `uat-bug` as above. Two were low once and 1.00 in a second run: `release-live-write` 0.50 (the session asked again, although the case gives the answer), and `review-lean-verifier` 0.85 (one more finding on the same line, with confidence high, took the place of the one that needs a verifier).

The context of the main session at its first test writer, implementer, or review lead (D-03), in thousands of tokens; about 22 of them are the start of Claude Code:

| Case | 0.32.0 | Now |
|---|---|---|
| `build-supersedes` | 62.1 | 49.4 |
| `build-guard` | 63.7 | 54.6 |
| `build-workspace` | 64.5 | 57.2 |
| `uat-bug` | 66.3 | 51.9 |
| `uat-evidence` (whole session, no agent) | 56.4 | 42.0 |
| `uat-mixed-check` (whole session, no agent) | 59.8 | 42.9 |

The code of the sample project is only a few files, so these numbers show mostly the rules and the project files. The code, the largest part in a real project, comes on top.

Manual check, at 01b53b9: one headless `/specstral:build M-003` on a new sample project (`evals/_fixture/sample.sh supersedes-defined`) in a temporary folder outside this repo, removed after; $4.56, no denied call. The session started one explorer, the test writer, one implementer, and the review lead. It opened no code and no project file before the code was committed, and read `testing.md` and `constitution.md` at verify and `close.md` at the end. The map named 3 files, 1 doc, 8 open details, and no technical choice. The milestone ended `done`, with 6 findings that each have a result.

## Prompt cuts

What left the prompts, and where each rule stands now: the bodies of d678c14, 85ca839, 1136597, and c68663d name the limits that went up. The larger moves:

- `uat` skill: the commits of a fix round, and who runs the checks after it (`review-uat.md`); the decision row of an `- Agent:` blocker or a technical choice (the decided-blocker rule there); the agents of a fix (`build-rules.md`, `- Agents`); how to run a session check (step 8 there).
- `quick` skill: why a breaking change is no quick, and a part of the reason for the quick branch (`routing.md`).
- `implementer.md`, `test-writer.md`: single words, to get room for `<code_map>`.

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-08 | All paid Claude runs of this build have a limit of $100: the new and changed cases before the review and again after its fixes, the core cases once, and one manual check. The other reached cases run before the release | The choice of the user | $60, each case once; $150, more of the reached cases now |
| D-21 | The explorer puts a behavior that an AC leaves open under `unknown`, with the option that fits the spec best, and the session asks it only when a wrong guess would change what an AC promises | In the first eval runs, explorers reported such details as major technical choices, and each of them stops an unattended build for the user | Report them all as choices: safer against a wrong guess, but it asks the user about small details |
| D-18 | Replaces D-09: a rerun sees a new define by the text. A commit after the map changed the goal, the scope, the ACs, or the decisions of the spec, and no amendment explains it | No rule fixes the subject of a define commit (F-03) | A fixed subject in the `define` skill: it changes one more command |
| D-09 | A rerun sees a new define by its commit: a `docs: define` commit of the spec after the commit of the map (replaced by D-18) | It also holds when a session stopped between the new define and the save of the new map. The approval hash also changes with an amendment of the build, which needs no new map | The state `defined` at the start: it misses that stop; the hash of the spec in `state.json` |

## Not added

- `specstral set <ID> done` refuses a milestone whose `## UAT log` has an `open` line: the `uat` skill says it, and no run closed one with such a line.
- Graders that find a `grep` in `architecture.md`, `constitution.md`, or `testing.md` before the code: a search prints only single lines, so it costs little context.
- More room in the `uat` and `quick` skills, which are 5 and 2 characters below their limit: the next rule there has to move a text to a reference file first.

## Learnings

- A session reads every file of a list called "Read first" at once. A condition in the line does not stop it; a second group "Not now", with the reason, does.
- A grader on what a session opens needs each way to print a file: the read tool, `cat`, a loop, `git show`, `git diff`, and a search.
- A correction of a wrong grader can make the check weaker. Two of the corrections here did, and only the re-review saw it (F-02, F-32).
