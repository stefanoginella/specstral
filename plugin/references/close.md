# Close routine

Every command that writes tracked files ends with this routine. `<plugin root>` is the folder that holds this `references/` folder.

## Goal

The next session, which starts with a fresh context, finds the full state in the files and in git, and the user sees what happened and what to run next.

## Invariants

- One writer per living file: `<plugin root>/references/writers.md` lists who writes what, and what a command that is not the writer does.
- Each fact lives in one place. When the session wrote a fact that another file already holds, replace one copy with a pointer. Why: copies drift apart, and models resolve contradictions arbitrarily.
- Never drop facts to fit a cap: split the file or link to another file. Why: dropped facts come back as bugs.
- A section of `architecture.md` over ~2,000 chars, or one that holds a table of domain rows (for example a data model, or business rules), moves to an area file `.specstral/architecture/<area>.md`, `<area>` a lowercase slug, from `<plugin root>/templates/architecture-area.md`. The section keeps one line and the link `[<text>](architecture/<area>.md)`. Why: every session reads `architecture.md`, and a session reads an area file only when its unit touches that area.
- A milestone `report.md` that is over its 30,000-char cap, or whose next write would pass it, moves the detail of one section to a record sibling `report-<topic>.md` next to it, `<topic>` a lowercase slug, from `<plugin root>/templates/report-sibling.md`. It is the last resort: first the sibling of the section that the write adds to grows; else the largest section that may move and has no sibling moves. `## Summary`, `## Checklist`, `## Blockers`, `## AC tests`, and `## Client commits` never move. A record has at most 2 siblings: with 2, the detail goes to the sibling closer in topic, also past its cap, and the session summary names the milestone as too big for one record, for `/specstral:plan`. The section keeps its short form (a line or two on what the sibling holds) and the link `[<text>](report-<topic>.md)`; `## Findings` keeps one short row per finding, and a result change updates both rows. Why: the record keeps every fact, a later session reads only the part it needs, and `specstral check` warns on a sibling that the record does not need.

## Done when

- States are set through the CLI (`specstral set`), before the commit.
- The unit record holds what happened, decisions, blockers, and learnings. The record is `report.md` for `build` and `uat`, and `Q-###.md` for `quick`. `plan` keeps its decisions in the initiative `plan.md`, and `define` in the milestone `spec.md`.
- Manual actions still to do (examples: DNS, API keys, a host command) are rows in `.specstral/roadmap.md` `## Manual actions`: `- <unit ID or setup>: <action>`. Before the commit, remove each row that the session did, and each row that the session can see done, for example a hook row when git runs the hook (the hook file exists, and with a hook manager, its `commit-msg` config calls it). Do not add a row that is already there. When `roadmap.md` does not exist, create it from `<plugin root>/templates/roadmap.md` with only the sections that have rows. Manual actions done in the session go in the session summary.
- A credential value that reached tool output in the session (the `- Secrets:` line of `<plugin root>/references/start.md`) is a manual action: `- <unit ID or setup>: rotate <credential name> (seen in <command, or file:line>)`. Each seen credential gets one row, a test-mode key included, and a later sighting of the same credential adds none; a placeholder (`changeme`, `<your-key>`, the value of an example file) gets none, and a variable whose local default the docs give gets one only when a seen value differs from that default (an unseen value gets none). `plan` uses its initiative ID. In workspace mode, a value seen in the client repo gets its row in the root `roadmap.md`, its path with the workspace prefix (for example `workspace/src/db.ts:12`), never in a file of the client repo. The session summary names each `rotate` row. Why: the value is in the transcript, and a session cannot prove what a test key reaches.
- A suggested extra (work that the session, an agent, or the user's focus text suggests and the unit's spec does not ask for) is not built: it is a `## Backlog` row, `- B-###: <extra> (added <YYYY-MM-DD>)`, with the ID from `specstral new B`, never a question. Why: a suggestion that lives only in the chat is lost, and a row needs no answer; the user deletes a row they do not want.
- A new `## Backlog` row gets a due field directly before `(added …)` only when its deferral names a known point: `(due M-###)` when it waits on that milestone and the milestone exists (a milestone folder, or a row of `## Milestones` in an initiative `plan.md`), `(due <YYYY-MM-DD>)` when the user names that date. Example: `- B-###: <text> (due M-004) (added <YYYY-MM-DD>)`. Else the row gets no due field, never a guessed date or ID. Why: `specstral status` names a due row when its point comes, `specstral check` refuses an `M-###` that does not exist, and a guessed due field is noise.
- A learning that should become a project rule is a backlog row: `- B-###: Rule: <rule> (added <YYYY-MM-DD>)`, with the ID from `specstral new B`. `setup`, `plan`, `define`, and `release` write all their learnings this way.
- When the command is a writer of `architecture.md` or `testing.md`: each fact that the unit changed (a command, a path, a service, a test command, a version) is updated in its section, also in the area files of `architecture.md`.
- Each file the session wrote has no template comment and no empty section (a table with only its header is empty), and `specstral check` shows no `empty-section` or `template-comment` warning for it.
- `specstral check` reports no errors. Why: the next session starts from these files.
- The changes are committed with a Conventional Commit, and the `commit-msg` hook accepts it. Never `--no-verify`: the hook is the backstop of the commit rules. When the hook refuses the message, fix the message as its `Next:` says.
- The session ends in one of two forms. Why: an ending that asks and also names the next command leaves the user to guess whether to reply here or to start that command, and whether the new session asks again.
  - While the session waits on the user's answer (a gate, a gate-3 question, an interview batch, a live-write yes): its last text is the questions and how to reply in this session (for example `Reply here with a letter for each.`), with no next command. The next command comes in the message after the reply is handled. With no way to ask (`<plugin root>/references/interview.md`), an interview batch, the gate 1 of `quick`, and a route proposal (`<plugin root>/references/routing.md`) keep their no-ask form, whose rerun command carries the answers or shows the gate again.
  - Else: a short summary that asks nothing. It lists each open blocker with the command that asks it next (a rerun of this command when its open work waits on it, `uat` with `uat: yes`, else `release`), each open manual action with what the user runs for it, and each suggested extra by its backlog row. Its last line is the `Next:` command of `specstral status` after the commit, to run in a new session: `Next, in a new session: /specstral:release Q-004`. A step that comes first (a `/specstral:plan` that a spike asks for) goes on the line before it. A merge or `git switch` line runs in the terminal: it stays as the CLI prints it, with why it comes first.

## Commit example

The `commit-msg` hook and the `AGENTS.md` block hold the format rules. Trace the unit with a trailer: `Refs: I-001`, `Refs: M-001.AC-03`, or `Refs: Q-004`.

```
docs: plan the bookmarks CLI

Add the initiative plan, the vision, and two milestone rows.

Refs: I-001
```
