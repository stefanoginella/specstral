---
id: Q-012
title: session endings separate the questions from the next command
type: feature
rigor: lean
status: released
changelog:
  - "Changed: a session that waits on your answer ends with the questions, to answer in the same session; every other session ends with a summary that asks nothing, lists open blockers with the command that decides them and suggested extras as backlog rows, and gives the next command to run in a new session."
spec_hash: ea4e8988a8d77a96fc6a273451d29859b805290fbb298465aee5c4c24ffdd1b0
ac_test_commits:
  - c3bbca6339d9d12214e25d709b17c9b76e767c13 147673cee39d
  - 5ca2a070279a40456429c363bae598953255d76d ea4e8988a8d7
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
- [x] review
- [x] verify: `npm run check` passes (prompt lint 0 errors, 2 size warnings that predate the quick); smoke: 39 reached cases ran, all at or above 0.8 (37 at 1.00; setup-brownfield-docs 0.92, variance: the R-file source pointer and the old-docs popup layout, lines this quick did not change; define-partial-reply 0.88, its scripted `title` rule answered a new follow-up question, B-129); the two new cases at 1.00 on 1fdaad8; not run, by the $45 cap, for the full suite before the release: review-docs, review-adhoc-branch, review-adhoc-run-yes, build-departure, the 57 cases reached only by the summary line of a skill, and 6 heavy cases; eval spend $42.95 of $45; manual check: `claude -p /specstral:status` on the `uat` sample ended with the sample milestone's uat command, "in a new session", and left its blocker for `uat` ($0.26); manual check of build, quick, define, uat, and release skipped: the cap (their endings are graded by build-close-blocker, build-how-text, and the smoke cases above); the turn end of the waiting form is seen only through the eval reply tool; PR #11 CI: both checks pass on 77e6150

## AC tests

- c3bbca6: eval-suite (q012-red) → 2 cases below 0.8: build-close-blocker 0.69 (no next command, the gate-3 blocker not listed for uat, the extra not a backlog row), build-how-text 0.78 (no reply-here line; no next command at the end)
- 5ca2a07: eval-suite (q012-ac2) → 1 case below 0.8: build-how-text 0.78 (the waiting text ends "Reply with one letter per question", with no reply in this session; no next command after the user left the question open); build-close-blocker green: c76042c already lists the manual action with its command

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | High | high | no | test quality | evals/build-how-text/case.yaml:13 | false-fail: the case removes the ask tool, a host that `interview.md` and `start.md` call no way to ask, so the rules allow the rerun form that the AC-02 graders forbid | fixed in 5ca2a07 (gate 3 D-07; proven: build-how-text 1.00 on 1fdaad8) |
| F-02 | Medium | medium | no | agent instructions | plugin/references/close.md:29 | prompt-contradiction: the no-ask clause also covered gates, gate-3 questions, and live-write yeses, which no rerun can carry | fixed in c76042c |
| F-03 | Medium | medium | yes | agent instructions | plugin/skills/define/SKILL.md:91 | prompt-contradiction: define and quick give a next command while gate 1 waits | fixed in c76042c |
| F-04 | Medium | high | no | correctness | plugin/skills/status/SKILL.md:26 | wrong-result: status put a merge or `git switch` line under "in a new session" | fixed in c76042c |
| F-05 | Medium | medium | no | spec/intent | plugin/references/build-rules.md:14 | prompt-ambiguity: "waits on" was undefined, so a resumed build could ask a review blocker or the deploy | fixed in c76042c |
| F-06 | Medium | medium | no | spec/intent | plugin/references/close.md:30 | ac-not-met: AC-03 lists manual actions with what decides them; the rule named none | fixed in c76042c |
| F-07 | Medium | medium | no | test quality | evals/build-close-blocker/case.yaml:48 | false-fail: `no-question-line` fails a summary that quotes the blocker's own question | fixed in 5ca2a07 (gate 3 D-07) |
| F-08 | Medium | medium | no | test quality | evals/build-how-text/case.yaml:24 | false-pass: `wait-reply-here` passes on any "here" before "reply", not on the last line | fixed in 5ca2a07 (gate 3 D-07; proven: build-how-text 1.00 on 1fdaad8) |
| F-09 | Medium | high | no | test quality | evals/build-close-blocker/case.yaml:33 | missing-ac-test: no case has an open manual action (AC-03) | fixed in 5ca2a07 (gate 3 D-07; proven: build-close-blocker 1.00) |
| F-10 | Low | medium | no | agent instructions | plugin/references/close.md:30 | prompt-ambiguity: only `build-rules.md` said how to write the extra's row | fixed in c76042c |
| F-11 | Low | medium | no | agent instructions | AGENTS.md:27 | prompt-ambiguity: a push of a tag or a release branch had no rule | fixed in c76042c |
| F-12 | Low | low | yes | agent instructions | plugin/references/build-rules.md:36 | prompt-ambiguity: a spike's plan step had no place in the new ending | fixed in c76042c |
| F-13 | Low | low | no | correctness | plugin/references/build-rules.md:14 | regression: the design check lost "first" | fixed in c76042c |
| F-14 | Medium | medium | no | correctness | plugin/references/close.md:30 | regression: the narrowed no-ask clause dropped the no-ask form of a route proposal (`routing.md`) | fixed in 0b459bd |
| F-15 | Medium | low | no | test quality | evals/build-how-text/case.yaml:24 | false-fail: an ask-tool question before the date batch would move it to batch 2 | rejected: no trace shows a shift; the q012-ac2 and q012-ac2b runs both asked the date batch as batch 1 |

## Learnings

- An eval case with no ask tool counts as "no way to ask" in the plugin's rules (interview.md, start.md), so a case that grades the waiting form needs the ask tool and long content (a table) to send the batch as text (F-01).
- A changed skill summary line reaches every case of its skill: five skills reached about 100 cases, so the cap needs a pick by hub rule.
- In a `.git/eval-user.jsonl` question string, `\n` sits before the next word, so `\b` before a line's first word never matches; use `(?:\b|(?<=\\n))`.

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | The "in a new session" wording goes in the session summary only; the `Next:` line of `specstral status` stays as it is. | judgment: the CLI line is a contract that sessions parse, and it can also be a git command that runs in the terminal. | Add the words to the CLI `Next:` line. |
| D-02 | A waiting ending holds only the questions and how to reply; the next command comes after the reply. | One action per ending (answer 1A). | The questions, then "After you reply: next, in a new session: <command>". |
| D-03 | A suggested extra becomes a `## Backlog` row; the summary names its `B-###`. | Nothing to answer, nothing lost (answer 2A). | A yes per extra; or only a list. |
| D-04 | `AGENTS.md` asks only before a push of `main` (fix round 1: also a tag or a release branch); a unit-branch push, its draft PR, and the CI wait need no question. | Session 13cd069b's push question came from this repo rule (answer 3A). | Ask before each push; or change it later. |
| D-05 | A resumed build asks each open `- Gate 3:` blocker that an open checklist item waits on before its work (`build-rules.md` step 1). | The summary form sends the user to a rerun of the command for a question left open, so the rerun must ask it (session 7fb54050). | Leave the question only in `## Blockers`, where a rerun did not ask it. |
| D-06 | The `build-how-text` prompt names the date format as the user's decision. | Its first red run, with no ask tool, made the choice itself and never asked, so the AC-02 graders had no question to grade ($2.08 spent). | Rely on the gate-3 rule alone, as `build-how` does with the ask tool. |
