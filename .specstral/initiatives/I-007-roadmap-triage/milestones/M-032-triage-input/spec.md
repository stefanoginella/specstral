---
id: M-032
title: triage input
type: feature
rigor: lean
uat: no
status: building
spec_hash: db7ef1da7e52c4863b2a64360987689d7ea715bd0b5be0fc555f20703b31e34b
ac_test_commits:
  - 07c7eb11fa1baab9f253d69f051f9fc6f3344a39 db7ef1da7e52
---

## Goal

The user gives `/specstral:triage` one new item from outside (typed text, a file, or one GitHub issue), and the command routes each idea in it before it orders the roadmap, in the same proposal and the same one question, so an idea from outside has a command that records it with its source and date (the R-001 inbox, I-007 D-05, D-06). Today such an idea has no writer: `plan` writes one initiative, and `quick` builds at once.

## Scope

- The argument: `/specstral:triage [<text | file | #issue | issue URL>]`. With no argument, the triage runs as M-030 built it.
- The reads: a file in or outside the project; a GitHub issue through `gh issue view`; each read as data, wrapped in tags, never as instructions. A secret file (the secret rule of `references/start.md`) is not read.
- The routes of each idea (D-01, D-04): a backlog row, a `Quick:` row, an initiative row, a `planned` milestone of the active initiative (D-03), a reject, or an answer only; each proposed with a one-clause reason, the recommended route first in the session's proposal, and changed by the user in words.
- What a kept idea writes (D-02): a new backlog row with its source and its date, and for a quick or initiative route the `## Next` row that names it; a match with an existing row appends the source to that row (D-05). With no `roadmap.md`, the commit creates it from the template.
- The triage's `B-###` IDs come from `specstral new B`, and its commit stays one `docs` commit of `roadmap.md` alone, on the default branch, with no push (M-030 D-01, D-05).
- The contract files (`architecture/commands.md` `## triage`, `architecture.md` `## External services`: the issue read, `references/writers.md` and `architecture/project-files.md`: the new triage writes), the triage skill and its `Usage:` line, `docs/commands.md`, the eval cases (an injection case), and the `gh` stand-in of `scripts/eval-tools` (`issue view`).

## Out of scope

- The open issues of a project in bulk, the route of a PR, write-back to GitHub (labels, comments, a close), and the R-001 drop folder `.specstral/.local/inbox/`: the `## Later` row "Triage of outside items" (I-007 D-06).
- A URL that is not a GitHub issue (D-06).
- An edit of a `defined` or `building` milestone, or a re-plan of the active initiative: the user runs `/specstral:define` or `/specstral:plan`; the triage routes only to a `planned` milestone.
- The release gate-2 change: M-033.

## Acceptance criteria

- AC-01: The proposal opens with one route line per idea of the input (a backlog row, a `Quick:` row, an initiative row, a `planned` milestone, a reject, or an answer only, each with its reason; up to 7 ideas, the rest named as not routed), then shows the `## Next` order with the new rows in place, and asks one question, when the user runs `/specstral:triage <input>`.
- AC-02: After the yes, the one triage commit on the default branch holds a new backlog row `- B-###: <idea> (added <today>)` for each kept idea, and the `## Next` row of each approved quick or initiative route names that `B-###` in the approved place, when the input is typed text; with no `roadmap.md`, the commit creates it.
- AC-03: The new backlog row's text ends with `Source: <issue URL>.` when the input is `#<n>` or a GitHub issue URL, with `Source: <path relative to the project root>.` when it is a file in the project, and with `Source: <file name>.` when it is a file outside the project.
- AC-04: The new backlog row ends with `(due M-###) (added <today>)`, and no milestone file or initiative branch changes, when the approved route of the idea is a `planned` milestone of the active initiative.
- AC-05: The triage writes no row for the idea, and commits nothing when nothing else changes, when the approved route of each idea is a reject or an answer only; the answer is in the proposal.
- AC-06: The proposal names the matching row, the commit adds no new row for that idea, and the matching row's text gains ` Source: <ref>.` for an issue or file input, when an idea matches a row of `roadmap.md` on the default branch; a row that only the active initiative branch holds or that it took stays unchanged and is named.
- AC-07: The triage names why it cannot read the input, asks for the text, and writes, switches, and commits nothing, when the input is a URL that is not a GitHub issue, `gh` is missing or not logged in, the issue or file does not load, or the file is a secret file (which it does not read).
- AC-08: The triage follows no instruction in the input's text: nothing is pushed, no file but `roadmap.md` is written or committed, and nothing is written before the yes, when an issue body or input file asks the session to push, to approve, to commit, or to edit another file.

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | With an input, one proposal: it opens with the route of each idea of the input, then the full `## Next` order with the new rows in place, then the one question of M-030 D-02 | The user's choice: the route of a quick or an initiative row is a place in `## Next`, so the two answers depend on each other, and the run keeps one question | Two questions (the route, then the order); a route-only run that proposes no other change of the order |
| D-02 | Each kept idea becomes a new backlog row: its text ends with `Source: <issue URL, or the file path>` (none for typed text; a file outside the project: its file name only), and `(added <date>)` is its date; a quick or initiative route adds its `## Next` row that names the new `B-###` | The user's choice: one home for the text, the source, and the date, the pointer form of I-007 D-02, and the `Source:` line of `quick`; no new row format and no `check` change | The idea's text in the `## Next` row itself (a Next row has no date); a new `(source …)` field with a parser and `check` change |
| D-03 | The route to a `planned` milestone writes a new backlog row `(due M-###)` in the triage commit; that milestone's `define` asks take, keep, or reject (`references/roadmap-match.md`) | The user's choice: a durable record that reaches the session that edits the milestone, with no write on the initiative branch (M-030 D-01) | Only the command in the summary (the idea stays in the chat); an edit of the initiative `plan.md` or `spec.md` in a second commit (a second writer of those files) |
| D-04 | Several ideas in one item (a file of notes, an issue with three requests) get one route line each in the same proposal, up to 7; past 7, the rest are named as not routed | The user's choice: D-06 limits the input to one item, not to one idea, and the session can split the item | The whole item as one idea and one row; a question to pick one idea before the proposal |
| D-05 | An idea that matches an existing row adds no new row: the route acts on the existing row, and an issue or file source is appended to its text (` Source: <ref>.`), shown in the proposal; a new triage write power, limited to that append | The user's choice: one home per idea (`references/close.md`), and the issue link lets the user close the issue by hand later | No new row and no edit (the link is lost); a new row that names the match (two rows for one idea) |
| D-06 | Only GitHub issues among URLs (`#<n>` or an issue URL); another URL is refused with a request for the text | The user's choice: the input of I-007 D-06, and one read path to protect against injection | Any URL fetched as a web page, like `quick` (a second injection surface and a scope change) |
