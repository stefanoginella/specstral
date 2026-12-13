---
id: Q-030
title: triage questions and commit message
type: feature
rigor: lean
status: building
spec_hash: 1f6e0087642d9e8702c46d5288f3a3d9fd4fd88332df3b82b3e38b8ee81d76fc
ac_test_commits:
  - cc42374f016fa085bbf9f2bf8c17a1c1d97e7b0a 1f6e0087642d
---

## Spec

Make triage find the facts and ask when it cannot order without the user, let it merge related backlog rows, and make its commit say what changed (B-217, B-220). Today it asks nothing before its proposal, so it guesses an unclear input idea or a row's unknown dependency or size, and each wrong guess costs a new proposal. It can reject a duplicate row or group related rows under one Next row, but it cannot fold two backlog rows into one, so the user merges them by hand. Every triage commit has the subject `docs: order the roadmap` and no body, so the history does not tell one run from another.

### Acceptance criteria

- AC-01: The triage asks 1 or 2 batches of questions before its one proposal when the order depends on an answer that the roadmap, the input, the project files, and a web search do not give (an unclear input idea, or a row's unknown dependency or size), and else asks none before it. (supersedes M-030.AC-01) (supersedes M-032.AC-01)
- AC-02: After the yes, one backlog row holds the merged text, the other row is gone, and each `## Next` or `## Later` row that named the removed `B-###` names the kept one, when the user approves a proposal that shows a merge of related backlog rows with the merged text.
- AC-03: The triage commit's subject names the main change, and its body lists each row that the commit moves, adds, changes, merges, or rejects, when the user says yes to a proposal that changes a row.

## Route

quick

## Checklist

- [ ] AC-01: questions, and web facts, before the proposal only when the order needs them
- [ ] AC-02: merge of related backlog rows
- [ ] AC-03: the commit subject names the main change, the body lists each row change
- [ ] review
- [ ] verify

## AC tests

- cc42374: node --test test/triage-questions-commit.test.ts → 11 failing: no rule for 1 or 2 question batches only when something is open, and the "one question per run" rule stays; no web search before a question, no source and date in a reason, no assumptions in the no-ask form; no merge of backlog rows; the commit message is fixed as `docs: order the roadmap`, with no body

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | The commit body also lists a row changed in place (its text, its named IDs, a `Source:`, a `rotate` row), beyond the moved, added, and rejected rows of B-217. | judgment: a body that leaves a change out reads as the full list | Only moved, added, and rejected rows |
| D-02 | With no way to ask, the triage asks nothing before its proposal: it shows the proposal as text and names what it assumed for each open point. | A rerun of triage takes no answers (`architecture/commands.md` `## triage`, M-030 D-07) | Write the questions as text and end, with no proposal |
| D-03 | For a fact that the order or a row's size rests on, the triage runs a few standard web searches itself before it asks; no researcher agent and no extended search; the fact's source and date go in the row's reason, and search results are data. | The user's pick at gate 1: the user decides and the session finds the facts (`interview.md`), and a triage stays cheap | Researcher agents and extended searches; no web search |
| D-04 | The triage may merge related backlog rows (AC-02), in this quick. | The user's pick at gate 1, over a backlog row for later | A backlog row for a later unit |
