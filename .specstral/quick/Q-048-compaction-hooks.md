---
id: Q-048
title: continue the right work after a compaction
type: feature
rigor: strict
status: building
spec_hash: 37a9300f328545976a18c143b7f0c3f6457887e603bc1dbeaad26c02e7318911
ac_test_commits:
  - 67d2036f710a2b9059e1bcb778c9ff617a9a4efb 37a9300f3285
---

## Spec

When a session gets long, Claude Code replaces the conversation with a summary (a compaction). The host writes that summary with no knowledge of Specstral: it can lose the state that lives only in the chat (an answer that is not in a file yet, a gate that still waits for a yes), and the text of the references that the command read is gone. Today only one line in `build` and `quick` asks the session to read `build-rules.md` again. Two hooks of the plugin close this gap: one tells the host what the summary must keep, and one tells the session after the compaction where the work is and what to read again.

### Acceptance criteria

- AC-01: The host gets instructions for the summary, when a manual or automatic compaction starts in a project with `.specstral/config.yaml`: keep the running command with its unit ID, the next step, the user's answers and preferences that no file holds, each gate or question with the user's exact answer or as still open, and the agents that still run or whose results no file holds; name the unit files by path and do not copy them; write no secret value.
- AC-02: The session gets the current `specstral status` output, the paths of the files of the current unit, and what to do before its next step, when a compaction ends in such a project: read the unit files and the `Read first` files of its command again, take the files as right where the summary differs from them, ask a gate again when the summary holds no exact yes of the user, and go on with the work without a new start of the command.
- AC-03: The hooks print nothing and the compaction or the session start goes on as before, when the project has no `.specstral/config.yaml`, when the context of a spawned agent is compacted, when a session starts in another way (a new session, a resume, `/clear`), or when the hook input is bad or an error occurs.

## Route

quick

## Checklist

- [x] AC-01: the host gets instructions for the summary before a compaction
- [x] AC-02: the session gets the status, the unit files, and what to do after a compaction
- [x] AC-03: the hooks are silent in every other case
- [ ] review
- [ ] verify

## AC tests

- 67d2036: node --test test/compaction-hooks.test.ts → 17 failing: the CLI has no `pre-compact` or `session-start` hook, and `hooks.json` has no entry for them

## Blockers

- Gate 3: change AC-01 and AC-02 so that the summary also keeps what a question offered, actions that already ran, and a seen credential, and so that the file does not beat an unsaved answer of the user, a gate counts only with the exact answer of the user, and a release has its unit files (F-01, F-02, F-04 to F-07, F-09, F-10)?

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | Medium | high | no | agent instructions | src/hooks/compaction.ts:16 | prompt-ambiguity: the summary keeps the words of an answer (`yes, 1.2B`), not what the question offered, so the letters lose their meaning (3 votes: plausible, lowered from High) | open: fix round 1 |
| F-02 | Medium | high | no | correctness | src/hooks/compaction.ts:31 | wrong-result: in a release after its merge or on a `release-q-…` branch, the text says that no unit is in work (also spec/intent and agent instructions) | open: fix round 1 |
| F-03 | Low | high | no | correctness | src/hooks/compaction.ts:24 | wrong-result: the list comes from the project state, but the text calls it the unit that the session works on (`uat` of a `done` milestone, `define` of a later one) | open: fix round 1 |
| F-04 | Medium | medium | no | agent instructions | src/hooks/compaction.ts:26 | prompt-contradiction: "the file is right" also beats a correction of the user that no file holds yet (also spec/intent and security) | open: fix round 1 |
| F-05 | Medium | high | no | agent instructions | src/hooks/compaction.ts:25 | prompt-ambiguity: "whose condition holds now" skips a file with the condition "before the review" while the review runs | open: fix round 1 |
| F-06 | Medium | high | no | agent instructions | src/hooks/compaction.ts:27 | prompt-contradiction: a gate that the user answered with a no or a choice is asked again | open: fix round 1 |
| F-07 | Medium | medium | no | security | src/hooks/compaction.ts:27 | broken-access: any file text that says "approved" counts as the yes of the user, also for a merge or a live write | open: fix round 1 |
| F-08 | Medium | high | no | agent instructions | src/hooks/compaction.ts:29 | prompt-contradiction: the ban to end the turn with the `Next:` line has no end point | rejected: quote not found: src/hooks/compaction.ts:29 (the source escapes the backticks); the new wording limits the ban to unfinished work |
| F-09 | Medium | medium | no | agent instructions | src/hooks/compaction.ts:14 | prompt-ambiguity: the summary is not asked for a deploy or live write that already ran, so it can run twice | open: fix round 1 |
| F-10 | Medium | medium | no | agent instructions | src/hooks/compaction.ts:20 | prompt-ambiguity: the summary is not asked for a seen credential that still needs its `rotate` row | open: fix round 1 |
| F-11 | Low | high | no | documentation quality | SECURITY.md:20 | doc-missing: the list of moments when the plugin hooks run lacks the compaction | open: fix round 1 |
| F-12 | Medium | high | no | security | src/hooks/compaction.ts:56 | injection: the file name of a record sibling is free text in the instruction part | open: fix round 1 |
| F-13 | Medium | high | no | security | src/hooks/compaction.ts:54 | sensitive-data-exposure: a unit file that links to a secret file is listed as a file to read | open: fix round 1 |
| F-14 | Medium | high | no | security | src/hooks/compaction.ts:87 | wrong-result: in a nested project with no git repo of its own, the list and the status come from two projects | open: fix round 1 |
| F-15 | Medium | high | no | test quality | test/compaction-hooks.test.ts:61 | missing-ac-test: six checks of the texts also pass on the opposite instruction (lines 60, 61, 67, 68, 69, 72) | open: fix round 1 |
| F-16 | Medium | high | no | test quality | test/compaction-hooks.test.ts:178 | missing-ac-test: no test has a unit in work on the branch of another unit | open: fix round 1 |
| F-17 | Low | high | no | simplicity | src/hooks/compaction.ts:40 | duplicate-logic: the escape helper is a copy of the one in `src/baseline/report.ts` | open: fix round 1 |
| F-18 | Low | high | no | simplicity | src/hooks/compaction.ts:44 | naming: `compacted` does not check that a compaction happened | open: fix round 1 |
| F-19 | Low | high | no | correctness | src/hooks/compaction.ts:59 | edge-path: with more than 20 files, the milestone in work is cut before the quicks | open: fix round 1 |
| F-20 | Low | high | no | documentation quality | .specstral/architecture/eval-reach.md:13 | doc-wrong: "run in every session" is not true for the two new hooks | open: fix round 1 |
| F-21 | Low | high | no | documentation quality | README.md:109 | doc-missing: where the hooks act, and that a gate can be asked again | open: fix round 1 |
| F-22 | Low | high | no | security | src/hooks/compaction.ts:88 | insecure-default: `config.yaml` and the unit files are read with no check of type or size | open: fix round 1 |
| F-23 | Low | high | no | test quality | test/compaction-limits.test.ts:32 | missing-ac-test: the test of long names does not reach its limit, and no test holds the order of the parts | open: fix round 1 |
| F-24 | Low | high | yes | simplicity | plugin/skills/build/SKILL.md:31 | duplicate-logic: `build` and `quick` also say to read `build-rules.md` again after a compaction | listed: kept, because the hook can print nothing |
| F-25 | Low | high | yes | security | src/workspace.ts:140 | insecure-default: in workspace mode, `status` runs the `core.fsmonitor` program of the root repo, now also after a compaction | listed: any `git status` there runs it too (+3 more Low) |

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | The two hooks are in `plugin/hooks/hooks.json`, so they act in every session of a Specstral project; the text says which part holds only for a session that runs a Specstral command | One place for all commands, and a plain session in the project also works on unit files | An entry in the frontmatter of each command file: silent in plain sessions, but 11 copies |
| D-02 | The hooks write no file and never block a compaction | A hook cannot make the session write a handoff file, and a blocked compaction can end in a context-limit error (code.claude.com/docs/en/hooks `### PreCompact`, read 2026-12-27) | Block an automatic compaction and ask for `/specstral:handoff` |
| D-03 | The hooks are silent for spawned agents | An agent works from its brief, and the state of the unit is the job of the main session | The same text for agents |
| D-04 | Eval runs under a total cap of $30: the 29 core cases once, then repeats of low scores; and one real compaction in a sample project | The choice of the user: a change of the plugin hooks reaches the core cases, whose last recorded runs cost $17.44 | $20 (almost no repeats); no eval runs |
