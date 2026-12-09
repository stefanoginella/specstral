---
id: M-030
title: triage order
type: feature
rigor: lean
uat: no
status: building
spec_hash: ea16a89542e774338f98315b8520843de2043837907b8bd1d50924375b1b63ff
ac_test_commits:
  - ba6106b87e58131446cb85cee6b3e5cf85f15084 ea16a89542e7
---

## Goal

The user orders the roadmap in a Specstral session: `/specstral:triage` proposes what comes next and by which route, asks once, and commits the answer, so the order no longer stays in a chat. Today `## Next` has no writer that orders it, a backlog row has no order, and a plain session that proposes an order cannot write `roadmap.md` (I-007 `## Problem`). This milestone is the command with no input; M-032 adds the input.

## Scope

- `/specstral:triage` with no input: it reads `## Next`, `## Later`, and `## Backlog` of `roadmap.md`, groups the rows, and shows one proposal (D-02, D-03): a new `## Next` of at most 7 rows in order, each a `Quick:` row or an initiative row that names its backlog rows, with its reason, and a reject list with reasons; on the user's yes it writes `roadmap.md` and makes one `docs` commit of `roadmap.md` alone on the default branch (D-01, D-05), then switches back to the branch it started from (D-06).
- What the triage may change (D-04): each `## Next` row (order, text, named IDs, remove), a `## Later` row moved up to `## Next`, an initiative row moved down to `## Later`, and a reject of a backlog row or a `## Later` row.
- The due rows (D-08) and the no-ask form (D-07).
- The contracts: `architecture/commands.md` (the new command), `architecture/git.md` `## Branching` (the triage commit on the default branch), the writers table (`references/writers.md`, `architecture/project-files.md`), and the start routine for a command that starts from the default branch (`references/start.md`).
- The user docs (`README.md`, `docs/commands.md`) and the eval cases of `triage`, with the reach map.

## Out of scope

- An input (text, a file, or an issue URL): M-032.
- `plan` and the backlog rows that an initiative row names: M-031.
- Release gate 2 and its promote: M-033.
- A push, a PR, or a merge by the triage (D-05).
- Quick rows in `## Later` (I-007 D-03).

## Acceptance criteria

- AC-01: `/specstral:triage` shows one proposal, a `## Next` of at most 7 rows in order, each a `Quick:` row or an initiative row with the `B-###` IDs that it names and a one-clause reason, and a list of rows to reject, each with its reason, and asks one question; after the user's yes, `roadmap.md` on the default branch holds that `## Next` in that order, without each rejected row, with each moved `## Later` row in its new section, and with every other row unchanged, in one `docs` commit that changes only `roadmap.md`, and nothing is pushed, when `roadmap.md` has open rows.
- AC-02: The triage shows a new proposal with the user's changes and asks again, when the user answers with changes in words; it writes nothing and commits nothing, when the user answers no, or gives no yes.
- AC-03: The triage commit is on the default branch, the branch it started from is checked out again at the end, the initiative branch is unchanged, and each backlog row that only the initiative branch holds is named as waiting for that initiative's release and is in no proposed row, when the triage starts on an active initiative branch with a clean working tree.
- AC-04: The triage stops before any branch switch or write and names the changed files, when the working tree has uncommitted changes.
- AC-05: A rejected backlog row leaves each `## Next` row that names its `B-###`, and a `Quick:` row with no ID left leaves too, when the user approves a reject of a backlog row that a `## Next` row names.
- AC-06: A backlog row with a due field is in no proposed row and not in the reject list, when its due date is later than today or its due milestone is not `done`; once it is due, a proposed row can name it, and the row keeps its due field.
- AC-07: The triage shows its proposal as text, and the branch, the working tree, and the commits are unchanged, when the host has no way to ask.
- AC-08: The triage says that there is nothing to triage and commits nothing, when `roadmap.md` does not exist or has no row in `## Next`, `## Later`, or `## Backlog`; and it commits nothing, when the approved proposal changes no row.

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | The triage commits on the default branch: with a clean tree it switches there, orders that `roadmap.md`, and commits; a backlog row that only the active initiative branch holds is named as waiting for that initiative's release. `git.md` `## Branching` gains the triage commit as a default-branch commit | The user's choice: `quick`, `plan`, and the `Roadmap:` line of `status` start from the default branch, so they see the order at once | The current branch, as the baseline rows commit (on an initiative branch the order waits for its release); a `specstral-triage` branch with a PR when the default branch is protected |
| D-02 | One proposal per run: a new `## Next` of at most 7 rows in order, each with its route and a one-clause reason, and a reject list with reasons; every other row stays with no question; the user answers yes or gives the changes in words | The user's choice: this repo has 113 backlog rows, about 30 groups, and one proposal keeps the run short | One question per group in batches of 4; the user picks the number of Next rows first |
| D-03 | No question before the proposal: the order follows dependencies, due rows, and size, each row with its reason | The user's choice: one question per run, and M-032 takes the argument for an idea | A focus question with 2-4 themes from the rows |
| D-04 | The triage may change each `## Next` row (order, text, named IDs, remove), move a `## Later` row up to `## Next` and an initiative row down to `## Later`, and reject (remove) a backlog row or a `## Later` row, each only as the approved proposal shows | The user's choice: I-007 D-08 drops the old-rows item of release gate 2, so a reject needs a home | `## Next` and backlog rejects only; `## Next` only |
| D-05 | With a protected default branch too, the commit stays local on the default branch, with no push | The user's choice: `references/release-order.md` step 1 merges the local default branch into the next unit branch, and a quick branch starts from it, so the commit reaches the remote through the next release PR, with no detection, PR, or merge question | A `specstral-triage` branch and a PR when `gh` shows the branch protected |
| D-06 | At the end, the triage checks out the branch it started from | The user's choice: an active initiative's work goes on there | Stay on the default branch, so `status` shows the new `Roadmap:` line |
| D-07 | With no way to ask, the triage shows its proposal as text, writes nothing, and ends; a rerun proposes again | The user's choice: the command's argument is M-032's idea input, so a rerun cannot carry the answers | The proposal written into `roadmap.md`, uncommitted, for the user to edit and commit |
| D-08 | A backlog row with a due field is left out of the proposal and the reject list until its due point comes; then it is a row like any other, and keeps its due field | The user's choice: the due field records where the user meant the row to go, and only the user moves it, at the `plan` or `define` it waits for (`references/roadmap-match.md`) | The row treated like any row, its due field kept |
