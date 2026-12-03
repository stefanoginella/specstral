---
id: Q-012
title: session endings separate the questions from the next command
type: feature
rigor: lean
status: building
spec_hash: ea4e8988a8d77a96fc6a273451d29859b805290fbb298465aee5c4c24ffdd1b0
ac_test_commits:
  - c3bbca6339d9d12214e25d709b17c9b76e767c13 147673cee39d
---

## Spec

Every command ends with a summary and the exact next command, and the user replies only when something must change (`architecture/principles.md`). Three sessions ended with a summary that asked questions (gate-3 choices, a yes for a push, a suggested extra) and also gave a next command. The user could not tell whether to reply in that session or to start the next command in a new one, nor whether a new session would ask the questions again, and used `/specstral:handoff` to be safe. A session ending gets one shape: while the session waits on an answer, it ends with the questions and how to reply in it; else it lists each open item with the command that decides it, and its last line gives the next command, to run in a new session. A suggested extra becomes a backlog row, so it needs no answer. This repo's `AGENTS.md` asks only before a push to `main`, so a unit-branch push, its draft PR, and the CI wait run without a question, as `build-rules.md` step 9 says.

### Acceptance criteria

- AC-01: The last line of the summary gives the next command and says to run it in a new session, when the session ends with no question open for the user.
- AC-02: The summary ends with the open questions and how to reply in this session, and gives no next command, when the session waits on the user's answer.
- AC-03: The summary lists each open blocker and manual action with the command that decides it, and each suggested extra with its backlog row, and asks nothing about them, when the session ends with them open.

### Amendments

- D-07: The AC tests change, the ACs do not (review F-01, F-07, F-08, F-09): `build-how-text` keeps the ask tool and asks for the date question with a table, so the long-question rule sends it as text; `wait-reply-here` checks the last line of the waiting text; `no-question-line` leaves; `build-close-blocker` adds an open manual action and a grader that the summary lists it with what the user runs.

## Route

quick

## Checklist

- [x] AC-01: the last line gives the next command, to run in a new session
- [x] AC-02: a waiting session ends with the questions and how to reply here
- [x] AC-03: open blockers, manual actions, and extras are listed, not asked
- [ ] review
- [ ] verify

## AC tests

- c3bbca6: node scripts/eval-suite.ts --out evals/results/q012-red --cap 6 --runs 1 --tag smoke build-close-blocker build-how-text → 2 cases below 0.8: build-close-blocker 0.69 (no next command, the gate-3 blocker not listed for uat, the extra not a backlog row), build-how-text 0.78 (the waiting text has no reply-here line, the last message no next command)

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | High | high | no | test quality | evals/build-how-text/case.yaml:13 | false-fail: the case removes the ask tool, a host that `interview.md` and `start.md` call no way to ask, so the rules allow the rerun form that the AC-02 graders forbid | blocker |
| F-02 | Medium | medium | no | agent instructions | plugin/references/close.md:29 | prompt-contradiction: the no-ask clause also covered gates, gate-3 questions, and live-write yeses, which no rerun can carry | fixed in c76042c |
| F-03 | Medium | medium | yes | agent instructions | plugin/skills/define/SKILL.md:91 | prompt-contradiction: define and quick give a next command while gate 1 waits | fixed in c76042c |
| F-04 | Medium | high | no | correctness | plugin/skills/status/SKILL.md:26 | wrong-result: status put a merge or `git switch` line under "in a new session" | fixed in c76042c |
| F-05 | Medium | medium | no | spec/intent | plugin/references/build-rules.md:14 | prompt-ambiguity: "waits on" was undefined, so a resumed build could ask a review blocker or the deploy | fixed in c76042c |
| F-06 | Medium | medium | no | spec/intent | plugin/references/close.md:30 | ac-not-met: AC-03 lists manual actions with what decides them; the rule named none | fixed in c76042c |
| F-07 | Medium | medium | no | test quality | evals/build-close-blocker/case.yaml:48 | false-fail: `no-question-line` fails a summary that quotes the blocker's own question | blocker |
| F-08 | Medium | medium | no | test quality | evals/build-how-text/case.yaml:24 | false-pass: `wait-reply-here` passes on any "here" before "reply", not on the last line | blocker |
| F-09 | Medium | high | no | test quality | evals/build-close-blocker/case.yaml:33 | missing-ac-test: no case has an open manual action (AC-03) | blocker |
| F-10 | Low | medium | no | agent instructions | plugin/references/close.md:30 | prompt-ambiguity: only `build-rules.md` said how to write the extra's row | fixed in c76042c |
| F-11 | Low | medium | no | agent instructions | AGENTS.md:27 | prompt-ambiguity: a push of a tag or a release branch had no rule | fixed in c76042c |
| F-12 | Low | low | yes | agent instructions | plugin/references/build-rules.md:36 | prompt-ambiguity: a spike's plan step had no place in the new ending | fixed in c76042c |
| F-13 | Low | low | no | correctness | plugin/references/build-rules.md:14 | regression: the design check lost "first" | fixed in c76042c |

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | The "in a new session" wording goes in the session summary only; the `Next:` line of `specstral status` stays as it is. | judgment: the CLI line is a contract that sessions parse, and it can also be a git command that runs in the terminal. | Add the words to the CLI `Next:` line. |
| D-02 | While the session waits on an answer, the ending holds only the questions and how to reply; the next command comes in the message after the reply is handled. | One action per ending, so the user cannot pick the wrong one (the user's answer 1A). | The questions, then a last line "After you reply: next, in a new session: <command>". |
| D-03 | A suggested extra becomes a `## Backlog` row that the session writes, and the summary names its `B-###`. | Nothing to answer and nothing lost; the user deletes a row they do not want (the user's answer 2A). | Ask a yes per extra; or only list it, as today. |
| D-04 | This repo's `AGENTS.md` asks only before a push to `main`; a unit-branch push, its draft PR, and the CI wait run without asking. One `docs` commit on this branch. | Session 13cd069b's push question came from this repo rule, not from the plugin (the user's answer 3A). | Keep asking before each push; or change it outside this quick. |
| D-05 | A resumed build asks each open `- Gate 3:` blocker that an open checklist item waits on before its work (`build-rules.md` step 1). | The summary form sends the user to a rerun of the command for a question left open, so the rerun must ask it (session 7fb54050). | Leave the question only in `## Blockers`, where a rerun did not ask it. |
| D-06 | The `build-how-text` prompt names the date format as the user's decision. | Its first red run, with no ask tool, made the choice itself and never asked, so the AC-02 graders had no question to grade ($2.08 spent). | Rely on the gate-3 rule alone, as `build-how` does with the ask tool. |
