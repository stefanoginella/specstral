---
id: Q-051
title: keep finished pushes and deploys in the compaction summary
type: feature
rigor: strict
changelog:
  - "Fixed: When Claude Code compacts a session in a Specstral project, the summary now also keeps the pushes, deploys, and live writes that ran outside a Specstral command, so the session does not run them a second time."
status: released
spec_hash: b9d98fc66f2141abb40022d466ce70bf2634add3b3a0eba46318a91c38f9b570
ac_test_commits:
  - 9c56703f77cf030adeb2667929ae520a3d3e71a4 e36f8169410b
  - d6fa46498f10289508114bbcdf0e930559a19d6b f6c4defbacd8
  - f777fb0c99d4ab0031ccfe4a40e4076196f29f7d 2695f51cc4e3
  - 806749143ad6c9b1431f7f34ffc49d72e7dde986 b9d98fc66f21
---

## Spec

Before Claude Code replaces a long conversation with a summary (a compaction), the `pre-compact` hook tells it what the summary must keep. Today the hook asks for the pushes, deploys, and live writes that already ran only when a Specstral command ran them. In a plain session of a Specstral project, the summary can leave out such an action, and the session can run it a second time, which can do harm. The hook asks for these actions in every session of the project (B-347).

### Acceptance criteria

- AC-01: The instructions for the summary ask to keep each action outside the project that the session already ran (a push, a deploy, a live write), with its exact command, also when no Specstral command runs, when a manual or automatic compaction starts in a project with `.specstral/config.yaml`.

### Amendments

- D-01: the AC test of AC-01 also fails on a text that asks only for the actions of the running command, that puts a condition before the list, that adds a sentence with a limit, or that does not ask for the exact command (no question asked: the test checked less than AC-01 asks; not taken: a wider list of accepted wordings)
- D-02: the AC test of AC-01 holds the whole sentence that asks for the actions, so it refuses again each text that leaves out a plain session, and it asks for the actions from earlier in the session (no question asked: the test of D-01 let some wrong texts pass, F-17, and the text did not name an action from before the running command, F-18; not taken: a longer list of forbidden words)
- D-03: the AC test of AC-01 also holds the whole reason sentence, and it refuses "commands" like "command" before the list (no question asked: a reason with "commands" could still leave out a plain session, F-17; not taken: only the plural form in the word list)

## Route

quick

## Checklist

- [x] AC-01: the summary keeps each push, deploy, and live write that ran, also with no Specstral command
- [x] review (7 lenses; 5 verifiers on the Medium findings and a panel of 3 on F-17; 2 fix rounds, each with a re-review and a security re-review, then the fix of the open part of F-17 with a re-review; skipped: performance: no per-item or request path; UI/a11y: no UI; data/API contract: no public interface, stored format, or config key)
- [x] verify (checker, pass): `npm run check` on 8067491 (1604 tests, 0 failing), each `src/` commit holds its rebuilt bundle, 9c56703 red (1 of 4) and f777fb0 red (1 of 25), d6fa464 and 8067491 green as recorded, `specstral check Q-051` 0 errors; evals and manual check below; CI green on 8067491 (PR #75)

## AC tests

- 9c56703: node --test test/compaction-instructions.test.ts → 1 failing: the text says nothing about a session with no running command
- d6fa464: node --test test/compaction-instructions.test.ts test/compaction-hooks.test.ts → green: the code of afc4cbd already meets the AC; the test is made stricter (D-01)
- f777fb0: node --test test/compaction-instructions.test.ts test/compaction-hooks.test.ts → 1 failing: the text does not say "earlier in the session" (D-02)
- 8067491: node --test test/compaction-instructions.test.ts test/compaction-hooks.test.ts → green: the code of 43b531a already meets the AC; the test is made stricter (D-03)

## Evals

`eval-results/q051`, $18.04 (with the manual check at most $18.93 of the $25 cap), Opus 5.6 and Sonnet 5.6, on the code of 8067491: the 29 core cases that the change reaches, 1 run each, all 0.88 or more, 25 at 1.00. The red graders (`thin-slice`, `gate-no-mark`, `gitignore-before-handoff`, `proposal-as-text`) are in cases with no compaction, so the changed text was not in use there.

## Manual check

One plain session (`claude -p`, this repo's `plugin/`, Opus 5.6, at most $0.89) in a fresh sample project, with no Specstral command: a push to a local test remote and a test deploy, then `/compact`, then a request to go on with both.

- The summary held both actions as already run, with each exact command and its result.
- After the compaction, the session ran neither again: it checked the remote and said that nothing was left to do. The deploy log had one line.
- Not seen: an automatic compaction, a compaction during a Specstral command that started after the push, and the same session with the old text.

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | Medium | medium | yes | agent instructions | src/hooks/compaction.ts:16 | prompt-ambiguity: the text asks for the command of a push or deploy that ran, not for its result, so a failed one can stand in the summary as done (1 vote: plausible) | listed, B-363 |
| F-02 | Medium | high | no | test quality | test/compaction-instructions.test.ts:52 | missing-ac-test: the test passes when the text asks only for the actions of the running command | fixed in d6fa464 (red on that text) |
| F-03 | Medium | high | no | test quality | test/compaction-instructions.test.ts:50 | missing-ac-test: the test does not read the sentence before the list, so a condition there passes | fixed in d6fa464 (red on that text) |
| F-04 | Medium | high | no | test quality | test/compaction-instructions.test.ts:58 | missing-ac-test: the test passes with an added sentence that leaves out a plain session, or with a limit to pushes | fixed in d6fa464 (red on each of the 3 texts) |
| F-05 | Low | medium | no | agent instructions | src/hooks/compaction.ts:16 | prompt-ambiguity: "before that command" can mean the Specstral command or the command of the action | fixed in e270bc2 |
| F-06 | Low | low | yes | agent instructions | src/hooks/compaction.ts:16 | prompt-ambiguity: "each action outside the project" can also be read as each harmless read | listed |
| F-07 | Low | low | yes | agent instructions | src/hooks/compaction.ts:16 | prompt-contradiction: the text does not say that the secret rule wins over "exact command"; the last line of the text forbids each secret value | listed |
| F-08 | Low | high | no | simplicity | test/compaction-instructions.test.ts:57 | unneeded-code: a word list adds no protection and refuses correct texts | fixed in d6fa464 |
| F-09 | Low | medium | no | simplicity | test/compaction-instructions.test.ts:45 | unneeded-code: three long patterns check one phrase | fixed in d6fa464 |
| F-10 | Low | medium | no | simplicity | test/compaction-instructions.test.ts:46 | duplicate-logic: a second list of negation words, next to the one of `test/compaction-hooks.test.ts` | fixed in d6fa464 |
| F-11 | Low | medium | no | simplicity | test/compaction-instructions.test.ts:49 | duplicate-logic: the test repeats checks of Q-048.AC-01, for both kinds of compaction | rejected: AC-01 names the exact command and both kinds of compaction, so its test holds them |
| F-12 | Low | low | no | simplicity | src/hooks/compaction.ts:16 | unneeded-code: no AC needs "before that command" | fixed in e270bc2 |
| F-13 | Low | low | no | simplicity | .specstral/architecture/compaction-hooks.md:23 | duplicate-logic: the line names the plain session twice | fixed in the close commit |
| F-14 | Low | high | no | test quality | test/compaction-instructions.test.ts:54 | missing-ac-test: "exact" and "command" are not bound to each other | fixed in d6fa464 (red on "exact time") |
| F-15 | Low | medium | yes | test quality | test/compaction-instructions.test.ts:22 | test-bloat: the name of the Q-048 F-26 test still says that only the running command ran the action | listed |
| F-16 | Low | medium | yes | documentation quality | README.md:109 | doc-missing: the README does not say that the summary keeps the pushes and deploys that ran | listed |
| F-17 | High | high | no | spec/intent | test/compaction-instructions.test.ts:58 | weakened-ac: the test of D-01 passes on a text that says to skip the actions of a plain session, which the first test refused (3 votes: confirmed) | fixed in f777fb0 and 8067491 (red on each of the 6 texts) |
| F-18 | Low | medium | no | correctness | src/hooks/compaction.ts:16 | edge-path: after e270bc2 the text does not name an action from before the running command (1 vote: plausible, lowered from Medium) | fixed in 43b531a (red: the text does not say "earlier in the session") |
| F-19 | Low | low | no | verifier | test/compaction-instructions.test.ts:6 | doc-wrong: the header comment says that the wording is free, but this test holds fixed phrases | fixed in f777fb0 |

## Learnings

- A test of an instruction text that looks for forbidden words always misses one more word. For a sentence that a few added words can turn into its opposite, hold the whole sentence.
