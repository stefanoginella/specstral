---
id: M-010
title: long questions text
type: feature
rigor: lean
uat: yes
status: building
spec_hash: eaa8b6e21225b35c1fcdac5748f51899535f3bf3933da764aa3da8ae09b6fcfe
ac_test_commits:
  - a28c6c98c7eab31d7dd6fd3518d72acedb1ac99c e2c7f6e22019
  - c2978322778d0a02038a2d46b39229961ef08295 eaa8b6e21225
---

## Goal

A question with long content is easy to read. When a question needs a long list, a table, or a code block, the session writes the whole batch as markdown text in the chat, and the user answers in one reply in the same session. Short batches keep the ask tool. This holds for every command that asks: the `setup` batches, the interview of `plan`, `define`, and `quick`, and the gate questions. Evidence: in the M-005 uat, the 19-line fact list of setup batch 1 was cramped in the ask-tool popup.

## Scope

- The rule lives in `start.md` (D-02), because every command reads it. It also applies to the gate questions (D-02): gate 1 shows the whole spec.
- The trigger (D-01): any question in the batch has more than 5 lines of content (facts, list items, or rows), a table, or a code block. Then the whole batch goes as text, short questions included, and the turn ends. Otherwise the batch goes through the ask tool.
- The text form: numbered questions, and lettered choices on each question. The recommended choice comes first, marked, with its why clause. Each item of content is on its own line, and a table or a code block stays markdown. The last line says how to reply: a letter per question (for example `1A 2B`), free text for a question, or "use your recommendations for the rest".
- With an ask tool, the user's reply comes in the same session, and the session goes on. With no ask tool, the existing form stays: the text batch, then a rerun with the answers in its focus text. M-005.AC-06 still holds.
- Spec first: `architecture/commands.md` `## Start, interview, and close routines`, `architecture/principles.md` `## Human gates`, `architecture/setup-and-plan.md` `## setup`, and `architecture/evals.md` `## Scripted user and answers`. Then `references/start.md`, `references/interview.md`, the setup skill, and `references/setup-docs.md`.
- Evals: a `reply` tool on the scripted user (D-03), with the setup cases moved to it, plus cases for the long interview batch, the short batch, the partial reply, and a text gate. Eval runs follow the Definition of Done as written (D-04).
- No hook change: a pending gate-3 question is a blocker, so the Stop hook already allows the stop while the session waits for the reply (`architecture/cli.md` `## Hooks`).

## Out of scope

- A change to the ask tool, including its option previews, or to the ask tools of other hosts.
- The no-ask-tool form (`claude -p`), which stays as it is.

## Acceptance criteria

- AC-01: Brownfield setup writes batch 1 as markdown text in the chat and ends the turn, with each found fact on its own line with its source, numbered questions, and lettered choices with the recommended one first and marked. It makes no ask-tool call for batch 1. Condition: the host has an ask tool (supersedes M-005.AC-03).
- AC-02: Setup writes batch 2 as text when it lists more than 5 lines (docs, history files or sections, and agent-file lines), and asks it in one ask-tool call when it lists 5 or fewer, with one line per item in both forms (supersedes M-005.AC-04).
- AC-03: The interview of `plan`, `define`, or `quick` writes the whole batch as text, short questions included, and ends the turn, when one question of the batch has more than 5 lines of content, a table, or a code block. It asks a batch without one through the ask tool.
- AC-04: The session records each answer of the reply to a text batch and goes on in the same session with no rerun, when the host has an ask tool. An answer can be a letter per question, free text for a question, or "use your recommendations for the rest".
- AC-05: The session asks again only the questions that the reply leaves unanswered or unclear, when the reply to a text batch does not answer each question.
- AC-06: A gate question (gate 1 of `define` and `quick`, gate 2 of `setup` and `release`, gate 3) goes as text with its full content when that content has more than 5 lines, a table, or a code block. The session acts on it only after a yes in the user's reply.

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | The trigger: any question in the batch has more than 5 lines of content (facts, list items, rows), a table, or a code block. Then the whole batch goes as text. One rule for every command | The user's pick: it matches what reads as cramped. Brownfield setup batch 1 always meets it (`setup/SKILL.md` lists 7+ fact kinds) | Setup batches always as text, with the content rule only elsewhere; a limit of about 500 characters per question |
| D-02 | The rule also covers the gate questions, so it lives in `start.md`, which every command reads | The user's pick: gate 1 shows the whole spec and its D-rows | Interview and setup batches only (the M-010 plan row), with the gates unchanged |
| D-03 | Evals: the scripted-user MCP server gets a `reply` tool. The case prompt tells the session to pass the text batch that it wrote. The tool logs the text to `.git/eval-user.jsonl` and returns the reply from the case's answer rules | The user's pick: graders keep reading the batch from one file. The manual check proves that the turn really ends | Canned replies in `append_system_prompt`, as gates do today; a `history_file` resume of a recorded session |
| D-04 | Eval runs: the Definition of Done as written. Each smoke case that M-010 reaches (nearly all, since `start.md` changes) runs at its end, under the user's cost cap. There is no full suite at the end of M-010; the full suite runs before the I-003 release (`testing.md` `## Rules`) | The user's pick: no waiver of `constitution.md` `## Definition of Done` | Only the new and changed cases now, with the full suite before the release for the rest; a permanent DoD change to that effect |

## Amendments

- D-05: The AC tests read a text batch as one string, so each grader and answer script that read one ask question at a time checks a text batch by its question line or gives one reply for the whole batch: `release-after-yes` checks only the release writes; the uat answer scripts get one reply entry; the batch-1 entry comes before the gate entry; `approve-after-yes` needs `AC-01` in the gate text; `deploy-not-asked-text` skips only gate 1; the define-how judge accepts lettered choices; the quick-how, define-how, and plan-architecture word graders match one question line (F-01 to F-10). The user's yes at gate 3.
