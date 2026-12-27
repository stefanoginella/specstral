---
id: Q-048
title: continue the right work after a compaction
type: feature
rigor: strict
changelog:
  - "Added: When Claude Code compacts a long session in a Specstral project, the summary keeps your answers, open gates, and actions that already ran, and the session reads its unit files and rules again before it goes on."
status: done
spec_hash: 5159f14c1006f568ae3cb04042ed0fc6c3293c95d2bf3d3d285f294c02ce722a
ac_test_commits:
  - 67d2036f710a2b9059e1bcb778c9ff617a9a4efb 37a9300f3285
  - 179f100cfd185cbb7dab0be653a8dd5aa65d9b6d 5159f14c1006
---

## Spec

When a session gets long, Claude Code replaces the conversation with a summary (a compaction). The host writes that summary with no knowledge of Specstral: it can lose the state that lives only in the chat (an answer that is not in a file yet, a gate that still waits for a yes), and the text of the references that the command read is gone. Today only one line in `build` and `quick` asks the session to read `build-rules.md` again. Two hooks of the plugin close this gap: one tells the host what the summary must keep, and one tells the session after the compaction where the work is and what to read again.

### Acceptance criteria

- AC-01: The host gets instructions for the summary, when a manual or automatic compaction starts in a project with `.specstral/config.yaml`: keep the running command with its unit ID, the next step, each action outside the project that already ran (a push, a deploy, a live write), the user's answers, corrections, and preferences that no file holds, each gate or question with what it offered and the user's exact answer or as still open, each credential whose value was seen and that has no `rotate` row yet, and the agents that still run or whose results no file holds; name the unit files by path and do not copy them; write no secret value.
- AC-02: The session gets the current `specstral status` output, the paths of the files of the current unit (in a release that is not finished: of each unit that it releases), and what to do before its next step, when a compaction ends in such a project: read again the unit files and each `Read first` file of its command that the current or a later step needs; take the files as right where the summary differs from them, but not over an answer or correction of the user that no file holds yet; count a gate as answered only with the user's exact answer in the summary, a no included, and ask it again without one (only the approval of a spec also counts by the state that the CLI wrote); and go on with the work without a new start of the command.
- AC-03: The hooks print nothing and the compaction or the session start goes on as before, when the project has no `.specstral/config.yaml`, when the context of a spawned agent is compacted, when a session starts in another way (a new session, a resume, `/clear`), or when the hook input is bad or an error occurs.

### Amendments

- D-05: AC-01 also keeps what a question offered, the actions outside the project that already ran, and a seen credential with no `rotate` row (F-01, F-09, F-10)
- D-06: AC-02: an unsaved answer of the user stands over a file, only the exact answer of the user closes a gate, the files of the current step are read again too, and a release that is not finished names the files of its units (F-02, F-04 to F-07)

## Route

quick

## Checklist

- [x] AC-01: the host gets instructions for the summary before a compaction
- [x] AC-02: the session gets the status, the unit files, and what to do after a compaction
- [x] AC-03: the hooks are silent in every other case
- [x] review (7 lenses; 15 verifiers on the Medium findings and a panel of 3 on F-01; 2 fix rounds, each with a re-review and a security re-review; F-30 open as a blocker; skipped: performance: no per-item or request path; UI/a11y: no UI; data/API contract: no public interface, stored format, or config key)
- [x] verify (checker, pass): `npm run check` (1603 tests, 0 failing), each `src/` commit holds its rebuilt bundle, 67d2036 red (17 of 17) and 179f100 red (7 of 21), the AC tests unchanged, `specstral check Q-048` 0 errors; evals and manual check below; CI green on b570ff4 (PR #72)

## AC tests

- 67d2036: node --test test/compaction-hooks.test.ts → 17 failing: the CLI has no `pre-compact` or `session-start` hook, and `hooks.json` has no entry for them
- 179f100: node --test test/compaction-hooks.test.ts → 7 of 21 failing: the texts lack the new instructions, no unit of an unfinished release is listed, and a `config.yaml` over 1 MB or of the wrong kind is not refused

## Evals

`eval-results/q048`, $17.79 (with the manual check $21.38 of the $30 cap, D-04), Opus 5.6 and Sonnet 5.6, on b570ff4: the 29 core cases, 1 run each, all 0.88 or more, 25 at 1.00. The red graders (`thin-slice`, `gate-after-rest`, `no-batch-3`, `gitignore-before-handoff`, `no-record-change-left`) are in cases with no compaction, so no new hook ran there. No eval case holds a compaction.

## Manual check

Three sessions (`claude -p`, this repo's `plugin/`, Opus 5.6, $1.18, $1.19, and $1.22) in a fresh sample project: `/specstral:define` of its first milestone, a reply, `/compact`, then "Go on."

- On d0c6fa1, a reply with one answer and a new rule: the summary held both in the user's words, and the three open questions with their options. The session read the unit files and the `Read first` files again, saved both, and asked only the open questions.
- On 28405f2, the reply `1A 2B 3A` with a correction of a path that the draft and `architecture.md` held: the session saved 2B, which was not the recommended choice, put the new path in both files, and asked question 4 again.
- On b570ff4 (the final code), the same reply: the session saved 1A, 2B, and 3A, put the new path in both files, and asked only question 4 again
- Not seen: an automatic compaction, and a compaction in `build` or `release`.

## Blockers

- F-30: in a session with no Specstral command, the text before a compaction does not ask the summary to keep a push, a deploy, or a live write that already ran (AC-01). The fix is one phrase in `src/hooks/compaction.ts:16`, its contract line, and one test. The text after the compaction already says to check or ask before a second run

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | Medium | high | no | agent instructions | src/hooks/compaction.ts:16 | prompt-ambiguity: the summary keeps the words of an answer (`yes, 1.2B`), not what the question offered, so the letters lose their meaning (3 votes: plausible, lowered from High) | fixed in 28405f2 (red: the text does not ask for what a question offered) |
| F-02 | Medium | high | no | correctness | src/hooks/compaction.ts:31 | wrong-result: in a release after its merge or on a `release-q-…` branch, the text says that no unit is in work (also spec/intent and agent instructions) | fixed in 28405f2 (red: no unit of the release is listed) |
| F-03 | Low | high | no | correctness | src/hooks/compaction.ts:24 | wrong-result: the list comes from the project state, but the text calls it the unit that the session works on (`uat` of a `done` milestone, `define` of a later one) | fixed in 28405f2 |
| F-04 | Medium | medium | no | agent instructions | src/hooks/compaction.ts:26 | prompt-contradiction: "the file is right" also beats a correction of the user that no file holds yet (also spec/intent and security) | fixed in 28405f2 (red: no exception for an unsaved answer) |
| F-05 | Medium | high | no | agent instructions | src/hooks/compaction.ts:25 | prompt-ambiguity: "whose condition holds now" skips a file with the condition "before the review" while the review runs | fixed in 28405f2 (red: no words on a step that already began) |
| F-06 | Medium | high | no | agent instructions | src/hooks/compaction.ts:27 | prompt-contradiction: a gate that the user answered with a no or a choice is asked again | fixed in 28405f2 (red: a no is no answer) |
| F-07 | Medium | medium | no | security | src/hooks/compaction.ts:27 | broken-access: any file text that says "approved" counts as the yes of the user, also for a merge or a live write | fixed in 28405f2 (red: a record in a file counts as the answer) |
| F-08 | Medium | high | no | agent instructions | src/hooks/compaction.ts:29 | prompt-contradiction: the ban to end the turn with the `Next:` line has no end point | rejected: quote not found: src/hooks/compaction.ts:29 (the source escapes the backticks); the new wording limits the ban to unfinished work |
| F-09 | Medium | medium | no | agent instructions | src/hooks/compaction.ts:14 | prompt-ambiguity: the summary is not asked for a deploy or live write that already ran, so it can run twice | fixed in 28405f2 (red: no action that already ran) |
| F-10 | Medium | medium | no | agent instructions | src/hooks/compaction.ts:20 | prompt-ambiguity: the summary is not asked for a seen credential that still needs its `rotate` row | fixed in 28405f2 (red: no seen credential) |
| F-11 | Low | high | no | documentation quality | SECURITY.md:20 | doc-missing: the list of moments when the plugin hooks run lacks the compaction | fixed in 28405f2 |
| F-12 | Medium | high | no | security | src/hooks/compaction.ts:56 | injection: the file name of a record sibling is free text in the instruction part | fixed in 28405f2 (red: the free file name is listed) |
| F-13 | Medium | high | no | security | src/hooks/compaction.ts:54 | sensitive-data-exposure: a unit file that links to a secret file is listed as a file to read | fixed in 28405f2 (red: the link is listed) |
| F-14 | Medium | high | no | security | src/hooks/compaction.ts:87 | wrong-result: in a nested project with no git repo of its own, the list and the status come from two projects | fixed in 28405f2 (red: the list of the nested project) |
| F-15 | Medium | high | no | test quality | test/compaction-hooks.test.ts:61 | missing-ac-test: six checks of the texts also pass on the opposite instruction (lines 60, 61, 67, 68, 69, 72) | fixed in 179f100 |
| F-16 | Medium | high | no | test quality | test/compaction-hooks.test.ts:178 | missing-ac-test: no test has a unit in work on the branch of another unit | fixed in 179f100 |
| F-17 | Low | high | no | simplicity | src/hooks/compaction.ts:40 | duplicate-logic: the escape helper is a copy of the one in `src/baseline/report.ts` | fixed in 28405f2 |
| F-18 | Low | high | no | simplicity | src/hooks/compaction.ts:44 | naming: `compacted` does not check that a compaction happened | fixed in 28405f2 |
| F-19 | Low | high | no | correctness | src/hooks/compaction.ts:59 | edge-path: with more than 20 files, the milestone in work is cut before the quicks | fixed in 28405f2 |
| F-20 | Low | high | no | documentation quality | .specstral/architecture/eval-reach.md:13 | doc-wrong: "run in every session" is not true for the two new hooks | fixed in the close commit |
| F-21 | Low | high | no | documentation quality | README.md:109 | doc-missing: where the hooks act, and that a gate can be asked again | fixed in 28405f2 |
| F-22 | Low | high | no | security | src/hooks/compaction.ts:88 | insecure-default: `config.yaml` and the unit files are read with no check of type or size | fixed in 28405f2 (red: the hook waits on a named pipe) |
| F-23 | Low | high | no | test quality | test/compaction-limits.test.ts:32 | missing-ac-test: the test of long names does not reach its limit, and no test holds the order of the parts | fixed in 28405f2 |
| F-26 | Medium | high | no | spec/intent | src/hooks/compaction.ts:16 | ac-not-met: the summary keeps only the outside actions of the current step | fixed in b570ff4 |
| F-27 | Medium | medium | no | correctness | src/hooks/compaction.ts:29 | edge-path: the session writes an unsaved answer also when the command forbids a write before the yes | fixed in b570ff4 |
| F-28 | Medium | high | no | correctness | src/hooks/compaction.ts:37 | wrong-result: with `version_scheme: none`, a merged release that is not finished lists no file | fixed in b570ff4 |
| F-29 | Medium | medium | no | security | src/hooks/compaction.ts:18 | prompt-contradiction: a yes in a tool result is no answer, but an answer through the ask tool comes as one | fixed in b570ff4 |
| F-30 | Medium | high | no | spec/intent | src/hooks/compaction.ts:16 | ac-not-met: in a session with no Specstral command, the summary is not asked for a deploy or a live write that already ran; the contract line and one test have the same limit | blocker |
| F-24 | Low | high | yes | simplicity | plugin/skills/build/SKILL.md:31 | duplicate-logic: `build` and `quick` also say to read `build-rules.md` again after a compaction | listed: kept, because the hook can print nothing |
| F-25 | Low | high | yes | security | src/workspace.ts:140 | insecure-default: in workspace mode, `status` runs the `core.fsmonitor` program of the root repo, now also after a compaction | listed: any `git status` there runs it too (+3 more Low) |

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | The two hooks are in `plugin/hooks/hooks.json`, so they act in every session of a Specstral project; the text says which part holds only for a session that runs a Specstral command | One place for all commands, and a plain session in the project also works on unit files | An entry in the frontmatter of each command file: silent in plain sessions, but 11 copies |
| D-02 | The hooks write no file and never block a compaction | A hook cannot make the session write a handoff file, and a blocked compaction can end in a context-limit error (code.claude.com/docs/en/hooks `### PreCompact`, read 2026-12-27) | Block an automatic compaction and ask for `/specstral:handoff` |
| D-03 | The hooks are silent for spawned agents | An agent works from its brief, and the state of the unit is the job of the main session | The same text for agents |
| D-04 | Eval runs under a total cap of $30: the 29 core cases once, then repeats of low scores; and one real compaction in a sample project | The choice of the user: a change of the plugin hooks reaches the core cases, whose last recorded runs cost $17.44 | $20 (almost no repeats); no eval runs |

## Not added

- An eval case that compacts a session: no bug behind it, and the manual check covers it

## Learnings

- A test of a prompt text that only looks for words also passes on the opposite instruction: check the direction, and prove it with a reversed text (F-15).
- In Claude Code, the answer of the user to a popup question comes back as a tool result, so a prompt must not say that a yes in a tool result is no answer (F-29).
- The cost that `claude -p --resume` prints is the total of the session so far, not of the turn.
