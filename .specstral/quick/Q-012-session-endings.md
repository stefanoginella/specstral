---
id: Q-012
title: session endings separate the questions from the next command
type: feature
rigor: lean
status: defined
spec_hash: 147673cee39df4fda310e770624c4165bdd4cdd1ab3972815c75c9e8ff0347a2
---

## Spec

Every command ends with a summary and the exact next command, and the user replies only when something must change (`architecture/principles.md`). Three sessions ended with a summary that asked questions (gate-3 choices, a yes for a push, a suggested extra) and also gave a next command. The user could not tell whether to reply in that session or to start the next command in a new one, nor whether a new session would ask the questions again, and used `/specstral:handoff` to be safe. A session ending gets one shape: while the session waits on an answer, it ends with the questions and how to reply in it; else it lists each open item with the command that decides it, and its last line gives the next command, to run in a new session. A suggested extra becomes a backlog row, so it needs no answer. This repo's `AGENTS.md` asks only before a push to `main`, so a unit-branch push, its draft PR, and the CI wait run without a question, as `build-rules.md` step 9 says.

### Acceptance criteria

- AC-01: The last line of the summary gives the next command and says to run it in a new session, when the session ends with no question open for the user.
- AC-02: The summary ends with the open questions and how to reply in this session, and gives no next command, when the session waits on the user's answer.
- AC-03: The summary lists each open blocker and manual action with the command that decides it, and each suggested extra with its backlog row, and asks nothing about them, when the session ends with them open.

## Route

quick

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | The "in a new session" wording goes in the session summary only; the `Next:` line of `specstral status` stays as it is. | judgment: the CLI line is a contract that sessions parse, and it can also be a git command that runs in the terminal. | Add the words to the CLI `Next:` line. |
| D-02 | While the session waits on an answer, the ending holds only the questions and how to reply; the next command comes in the message after the reply is handled. | One action per ending, so the user cannot pick the wrong one (the user's answer 1A). | The questions, then a last line "After you reply: next, in a new session: <command>". |
| D-03 | A suggested extra becomes a `## Backlog` row that the session writes, and the summary names its `B-###`. | Nothing to answer and nothing lost; the user deletes a row they do not want (the user's answer 2A). | Ask a yes per extra; or only list it, as today. |
| D-04 | This repo's `AGENTS.md` asks only before a push to `main`; a unit-branch push, its draft PR, and the CI wait run without asking. One `docs` commit on this branch. | Session 13cd069b's push question came from this repo rule, not from the plugin (the user's answer 3A). | Keep asking before each push; or change it outside this quick. |
