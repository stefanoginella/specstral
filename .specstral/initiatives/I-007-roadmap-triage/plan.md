---
id: I-007
title: roadmap triage
status: active
---

## Summary

The user plans in a Specstral session which roadmap rows come next and in which order, quick work included. Today `## Next` holds only initiative rows, no command orders it, `quick` refuses an idea that matches a Next row, and a plain session that proposes an order is no writer of `roadmap.md`.

A new command, `/specstral:triage [<input>]` (D-01, D-05), groups the open rows, proposes a route for each group (a quick, or an initiative through `plan`) and an order, asks the user, and commits `roadmap.md` alone. With an input (text, a file, or one issue URL) it routes that idea first: the R-001 inbox (D-06). A quick row of `## Next` is a pointer row, `- Quick: <short title> (B-###, B-###)`; its backlog rows stay in `## Backlog`, and a Next row with no mark is an initiative row (D-02). Quick rows live only in `## Next` (D-03). `quick` takes a quick row and removes it with its backlog rows, `check` flags a stale pointer, and `status` names the first Next row in a `Roadmap:` line (D-07). Release gate 2 drops the item of the old backlog rows, and a promote writes the pointer form (D-08, which replaces M-028 D-02 and D-06).

Milestones, in build order: M-029 quick-rows (`lean`), M-030 triage-order (`lean`), M-031 plan-row-match (`lean`), M-032 triage-input (`lean`), M-033 release-roadmap-items (`strict`: release gate 2 is the yes before the pushes, the merge, and the tag, a `testing.md` risk of P×I 6).

## Problem

The user cannot plan, in a Specstral session, which roadmap rows to work on next and in which order. `## Next` holds only initiative rows, and no command orders it: `plan` writes one initiative, and `release` only promotes a backlog row at gate 2. A backlog row has no order, and `quick` refuses an idea that matches a `## Next` or `## Later` row (`references/routing.md`), so quick work cannot be queued there. A plain session can read the roadmap and propose an order (the session of 2026-12-09 did), but it is no writer of `roadmap.md`, and the order stays in the chat. A new idea from outside (text, a file, an issue) has no command that routes it either (the Inbox row of `## Later`, R-001). And release gate 2 asks keep, reject, or promote for each backlog row added before the previous release, in a release, which is not when the user picks the next work (`architecture/release-and-quick.md` `## release`); this repo has over 100 such rows.

## Outcome

- The user runs `/specstral:triage`, sees the open roadmap rows grouped and ordered with a route for each (a quick, or an initiative through `plan`), decides, and finds the result in `## Next` of `roadmap.md`, committed.
- The user runs `/specstral:triage <input>` with a new idea (text, a file, or one issue URL), and the command routes it first.
- A quick row of `## Next` starts with `/specstral:quick`, which takes its backlog rows and removes the Next row with them.
- With no open unit, `specstral status` names the first Next row and its command.
- Release gate 2 names only the rows that the release touches and the due rows.

## Scope

- In: the triage command, with and without an input (D-01, D-05, D-06); the quick row of `## Next` and its readers `quick`, `plan`, `check`, and `status` (D-02, D-03, D-07); release gate 2 (D-08); B-177 (the `## Backlog` comment of `plugin/templates/roadmap.md` shows the due form but not that the milestone must exist: point it at the due rule of `references/close.md`); the Inbox row of `## Later` (R-001 `Inbox`); B-120 (the roadmap match of `plan` in a text batch, below) (D-04). The contract files, the roadmap template, `references/writers.md`, the skills, the CLI, the tests, the eval cases, and the user docs.
- Out: quick rows in `## Later` (D-03); the open issues of a project in bulk, the route of a PR, write-back to GitHub, and the R-001 drop folder, which are one `## Later` row of `roadmap.md` (D-06); a push by the triage command.

## Approach

- A quick row of `## Next` is a pointer row with a route mark: `- Quick: <short title> (B-###, B-###)`. The named backlog rows stay in `## Backlog` with their text; a quick row can also name no backlog row. A Next row with no mark is an initiative row, as today (D-02).
- A backlog row has any size: quick-size, initiative-size, or a part of an initiative that only a group of rows makes (the user's note in batch 1). The triage proposes a quick row for the first kind, and for the others an initiative row of `## Next` that names its backlog rows in brackets, the form that this repo's Next row already has.
- `quick` passes the roadmap rule of `references/routing.md` for a `Quick:` row, takes the named backlog rows by its existing rule (`references/roadmap-match.md`), and removes the Next row with them. Its other routing rules still hold.
- `specstral check` flags a Next row that names a backlog row that `roadmap.md` does not hold.
- `specstral status`, with no open unit: one `Roadmap:` line before `Next:`, the first Next row and its command, for example `Roadmap: Quick: <title> → /specstral:quick`; the `Next:` line stays as it is, as M-026 D-02 says for the due rows (D-07).
- `/specstral:triage [<input>]` is one command (D-05). With no input it orders the roadmap. With an input (text, a file, or one issue URL, read as data) it routes that item first: the routes of R-001 `Inbox` (a backlog row, a quick row, an initiative row, an edit of a `planned` milestone, a reject, an answer only). The name `/specstral:inbox` of R-001 is not used.
- A PR is no triage input in this initiative. `/specstral:review <PR>` already reviews the code of a PR, read-only (`architecture/adhoc-review.md`); a later PR triage decides only its route (review it and merge it, or reject it) and points at `review` for the code. A PR is existing code, so its route is a review and a merge, not a build; how the merged PR gets a changelog entry and a release is open in the Next row "Outside work and clones": a `Q-###` record around the PR (B-016), or a plain merge that `release` then lists (B-015) (the user's questions in batch 2 and at the split).
- Release gate 2 (D-08): the item of the backlog rows added before the previous release leaves; the rows that the unit may have closed and the due rows stay. A promote writes the pointer form: a Next row that names the backlog row, which stays in `## Backlog`. The combined release and the workspace release follow.
- B-120, the facts of the row: in the Q-010 manual `claude -p` run, batch 1 of `plan` named the matching Link keeper and B-001 rows but asked no question on which ones the initiative takes, and its rerun example held no row answer (Q-010 F-19; the ask-tool eval `plan-roadmap-match` asks). Likely cause: the idea was exactly those rows, and `interview.md` skips a question that the input answers, while `roadmap-match.md` always asks. Then a no-ask eval case for the match and a rerun of the reached `plan` cases (about $12 for one smoke run).

## Milestones

| ID | Slug | Type | Rigor | Goal | Scope sketch |
|---|---|---|---|---|---|
| M-029 | quick-rows | feature | lean | A `Quick:` row that the user writes by hand in `## Next` works end to end, so quick work can be queued in order before any command writes the row. | The Next row contract in `architecture/file-contracts.md` (a `Quick:` pointer row, an initiative row with no mark) and the roadmap template, with B-177; `check` flags a Next row that names a missing backlog row; `quick` passes the roadmap rule for a `Quick:` row, takes its backlog rows, and removes it with them; `status` prints the `Roadmap:` line (D-07). Out: a command that writes the row (M-030); `plan` and the row (M-031); release (M-033). |
| M-030 | triage-order | feature | lean | The user orders the roadmap in a Specstral session: `/specstral:triage` proposes what comes next and by which route, and writes the answer, so the order no longer stays in a chat. | The new skill with no input: it reads `## Next`, `## Later`, and `## Backlog`, groups the rows, proposes for each group a route (a `Quick:` row, an initiative row that names its backlog rows, keep, reject) and an order, asks the user, writes `## Next`, and makes one `docs` commit of `roadmap.md` alone; the writers table, the user docs, and eval cases. Out: an input (M-032); a push; quick rows in `## Later` (D-03). |
| M-031 | plan-row-match | feature | lean | `plan` reads the new Next rows, so an initiative row brings its backlog rows into the plan and a quick row stays for `quick`; and its roadmap match asks its question in a text batch too (B-120). | `references/roadmap-match.md` and the `plan` skill: an initiative row that the plan takes offers each backlog row that it names; a `Quick:` row is named only when the idea matches it; the B-120 rule and its no-ask eval case, with a rerun of the reached `plan` cases. Out: the `quick` side (M-029). |
| M-032 | triage-input | feature | lean | The user gives `/specstral:triage` one new idea, and the command routes it before it orders the roadmap, so an idea from outside has a command (the R-001 inbox). | The input: text, a file, or one issue URL, read through `gh` as data. The routes: a backlog row, a quick row, an initiative row, an edit of a `planned` milestone, a reject, an answer only; the row records the source and the date. An injection eval case; `architecture.md` `## External services` names the issue read. Out: issues in bulk, a PR, write-back to GitHub, the drop folder (D-06). |
| M-033 | release-roadmap-items | feature | strict | Release gate 2 names only the rows that the release touches and the due rows, and a promote writes the pointer form, so a release no longer asks about old backlog rows and `## Next` has one row form (D-08). | `architecture/release-and-quick.md`, the release skill, and `references/release-order.md`, with the combined release and the workspace release: the item of the backlog rows added before the previous release leaves, and a promote of a due row adds a Next row that names the backlog row, which stays; the `release-*` eval cases. Out: a change to the closed-row item and to which due rows gate 2 names. |

## Open questions

- M-030: Where does the triage commit go: on the current branch, the default branch too, as the baseline review rows commit does (`architecture/baseline-flow.md` step 6), or on a branch with a PR when the default branch is protected? And which `roadmap.md` does it order while an initiative is active?
- M-031: When the idea of `plan` is a roadmap row, name it as taken and ask only about the other rows, or always ask (B-120)?
- M-033: Is the Next row of a promoted due row a `Quick:` row or an initiative row (a choice at gate 2, or always with no mark), and does its backlog row keep the due field?

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | A new command orders the roadmap, `/specstral:triage`: it proposes the next rows, their route, and their order, asks the user, and commits `roadmap.md` alone | The user's choice: every other tracked write has a command as its writer (`references/writers.md`), and a command works the same way in each project | A plain session, allowed by a rule in the `AGENTS.md` block; a mode of `/specstral:plan`; only an "as a quick" choice of promote at release gate 2 |
| D-02 | A quick row of `## Next` is a pointer row with a route mark, `- Quick: <short title> (B-###, B-###)`; the backlog rows stay in `## Backlog` | The user's choice: one quick can bundle several rows, each row's text stays in one place, and a reorder moves one short line | The row moves to Next with its ID (long rows in Next, no bundling); the row moves without its ID, as a promote did (records and other rows still name the `B-###`) |
| D-03 | Quick rows only in `## Next`; quick work that is not next stays a backlog row | The user's choice: a quick row in Later and a backlog row would be two homes for one thing, and Later has no order | The same mark in `## Later` |
| D-04 | The initiative takes B-177, the Inbox row of `## Later`, and B-120 | The user's choice in batch 1 | B-177 only: the inbox about doubles the initiative, and B-120 is a different question in the same file |
| D-05 | The triage and the inbox are one command, `/specstral:triage [<input>]`; the R-001 name `/specstral:inbox` is not used | The user's choice: both decide where work goes and write the same file, and one skill costs less than two in prompts, docs, and evals | Two commands, `triage` to order and `inbox` to route a new item |
| D-06 | The input is one item: text, a file, or one issue URL, read as data. The open issues in bulk, the route of a PR, write-back to GitHub, and the R-001 drop folder are one `## Later` row | The user's choice: it gives the inbox its first use, and the bulk case needs its own budget and injection rules; a label or a comment is a write to GitHub | Bulk issues now, read-only; bulk and write-back on a yes; text and files only |
| D-07 | With no open unit, `specstral status` prints one `Roadmap:` line before `Next:` with the first Next row and its command; `Next:` is unchanged | The user's choice: an order that no command reads is a list that nobody follows, and M-026 D-02 keeps `Next:` for the work of open units | The `Next:` line names the row's command; only the `/specstral:status` skill reads the roadmap |
| D-08 | Release gate 2 drops the item of the backlog rows added before the previous release, and a promote writes a Next row that names the backlog row, which stays. It replaces M-028 D-02 (a promote moves the row without its ID) and M-028 D-06 (the item stays) | The user's choice: the item existed because no other command read old rows, and the release is not when the user picks the next work | Gate 2 keeps its items and only promote changes; release unchanged, with two forms of Next row |
| D-09 | Five milestones, M-029 to M-033, with the row by hand first and the release change last | The user's choice: the first milestone gives a working queue by hand, each later one adds one reader or writer of the row, and the costly release change comes when the row form has settled | Four milestones, with M-031 folded into M-029: a first milestone of about 10 ACs with the eval runs of two commands |

## Risks

- The gate-2 list of a release changes, and gate 2 is the yes before the pushes, the merge, and the tag (`testing.md` risk P×I 6): M-033 is `strict`, and the `release-*` eval cases with their negative graders run for it.
- The text of an issue or of an input file acts as an instruction to the triage session (`testing.md` risk P×I 4): the input is data (`architecture/principles.md` `## Safety`), and M-032 adds an injection eval case.
- Old backlog rows get no question when the user never runs the triage: `status` names the first Next row, and the due rows still show in `status`, `plan`, and gate 2.
- A pointer goes stale when its backlog row leaves by another way (a reject, a unit that closed it): `check` flags it, and the release prune removes a Next row with no backlog row left.
