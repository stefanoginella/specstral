# Commands

## Conventions

- Commands: `setup`, `plan`, `define`, `build`, `uat`, `release`, `quick`, `status`, `handoff` (v0.1.0), `review` (M-015), and `triage` (M-030). Claude Code: `/specstral:<command>`. Codex: `$specstral:<command>`.
- Rerun to continue: `plan` (also an explore), `define`, `build`, `uat`, and `quick` can stop before their end. Run again, the command continues from its files, and asks nothing that the files already answer. Its argument can end with a focus text (`/specstral:define M-### the error cases`): the session starts with that part of the work, inside the command's goal. Or the argument is a handoff file (`## handoff`). Why: one command is one session, and a session can end early (a `/clear`, a crash, the user's stop).
- Commands are user-only. The model cannot invoke them.
- All commands run in the main session, never as a forked subagent. Only the agents they spawn are subagents. Why: subagents cannot ask the user, and every command except `status` and `handoff` can reach a gate.
- Planner and research agents never edit source code.
- Shared routines and the review pipeline live in plugin reference files. Commands point to them. Why: one source of truth.

## Flow

```
setup → plan → milestone loop → release
Milestone loop (per M-###): define → build (review inside) → uat (if needed)
Any time: quick (on released work), triage (the roadmap order), review, status, handoff
```

## Start, interview, and close routines

The three routines live in plugin reference files: `plugin/references/start.md` `## Invariants`, `plugin/references/interview.md` `## Invariants`, and `plugin/references/close.md` `## Invariants` and `## Done when` (M-036). The contracts and their decisions:

**`start.md`** (every command)

- Runs `specstral status [ID]`; a CLI version that differs from the plugin version stops the command. Why: a stale CLI on the user's PATH can shadow the plugin's copy.
- Loads only `config.yaml`, the `status` output, and the current unit's files. Why: one command is one session, and a small context keeps it sharp.
- The argument: a handoff file (`## handoff`), read first and deleted as the last step of the work it starts; or a focus text (`## Conventions`).
- No milestone ID (`define`, `build`, `uat`): the milestone of the `Next:` line only when that line names the same command, else nothing is written. Why: a command on the wrong milestone does harm, for example a re-define that breaks the approval hash of a milestone that waits for `build`.
- Long questions: a batch with long content (more than 5 lines, a table, or a code block) goes as markdown text in the chat, as the last text of the turn, with numbered questions, lettered choices, and a reply line; else through the ask tool. It covers the interview batches, the `setup` batches, and the gate questions (`principles.md` `## Human gates`); a gate acts only after a yes in the reply.

**`interview.md`** (`plan` with its explore, `define`, `quick`)

One method: a decision tree. The user makes the decisions; the session finds the facts. Why: the user is the single director (`vision.md`), and a question about a fact that the session can find costs the user's attention.

- Batches of up to 4 questions, each with 2-4 options, the recommended option first with its why clause (a fact with its source, or `judgment: <reason>`). Claude Code: `AskUserQuestion`.
- No way to ask (for example `claude -p`): the batch as text, no decision taken for the user, nothing committed; a rerun with the answers continues from the draft.
- The user can leave questions to the session in their own words: the session records its recommended choice of each one and asks no more about them; a command's own last batch (the `plan` milestone split) still comes. No batch offers a phrase for this (Q-042 D-01), and no `D-##` row gets a mark for it (Q-042 D-02). Why: the user's own words say what they cover, and a ready phrase needs an explanation of that; gate 1 and the `plan` summary show each decision.
- The tree by command: an explore takes the top; `plan` the rest, with the milestone split last (`setup-and-plan.md` `## plan`); `define` one milestone, its depth set by rigor (`work-units.md` `## Rigor`); `quick` at most 6 batches (`release-and-quick.md` `## quick`). No fixed batch count.
- Facts: a fact question that takes more than a few tool calls goes to one `researcher` agent (role `mechanical`) per independent question, by the agent queue (`prompt-rules.md`). A short result goes in the `D-##` row or section that uses it; an `R-###` file holds only findings that a later session reads again.
- Each open item of the input (a question, TBD, TODO) ends as a decision, out of scope, or (in `plan`) an open question of a named milestone.
- Save as you go: each decision goes into the draft when it is settled; drafts stay uncommitted until the command's end, except a quick without a yes at gate 1 (`release-and-quick.md` `## quick`). Why: a rerun continues from the files (`## Conventions`), and a commit marks a finished step.

**`close.md`** (every command that writes tracked files; all except `review`, `status`, and `handoff`)

- States are set through the CLI before the commit; the unit record holds what happened (`report.md` for `build` and `uat`, `Q-###.md` for `quick`; `plan` and `define` keep their decisions in `plan.md` and `spec.md`); `.specstral/` changes are committed.
- Manual actions still to do are rows in `roadmap.md` `## Manual actions`; done rows leave. Why: one place shows what waits for the user.
- A learning that should become a project rule is a `Rule:` backlog row, applied and removed by the writer of the target file (`project-files.md` `## Writers`).
- One-fact check: each new fact lives in one place; copies become pointers. Current-state facts of `architecture.md` and `testing.md` are updated by their writers.
- The ending (Q-012, `principles.md` `## Human gates`): the questions and how to reply while the session waits on an answer, else a short summary that asks nothing, names each new or extended backlog row by its `B-###` and each suggestion with no row with its reason (M-042), and ends with the exact next command, to run in a new session.
- The row test (I-009 D-02, M-042), for every command that runs this routine, never through a question (one exception: the offer of `uat` on a `done` milestone that waits for another one, `define-build-uat.md` `## uat`, Q-043 D-05): a new `## Backlog` row is a proven problem outside the unit with a real effect (M-042 D-01), an idea that the user asked for, whose text ends with ` Source: user.` (M-042 D-02), or a blocker that the user turns into a row in `uat` or `release`, without that text. An open row that already holds the idea gets the new fact instead (M-042 D-04, D-05). A rare problem gets a `Rare:` row only with serious harm, and a serious problem with no known way to happen is a known limit in the architecture files (I-009 D-03, M-042 D-06). Every other suggestion gets no row: `## Not added` of the unit record holds it with its reason (`file-contracts.md` `## Frontmatter and section contracts`), and the summary names it (I-009 D-06). The rules: `plugin/references/backlog-rows.md` `## Invariants`. Why: with a row for each suggestion, the work that closed rows added more rows than it closed, and the record and the summary keep the rest.
- A new `## Backlog` row gets a due field (`file-contracts.md` `## Frontmatter and section contracts`) only when its deferral names a known point (I-006 D-04). Why: a guessed due field is noise in `status`.

## review

`/specstral:review [<target>] [--strict|--lean]`: the read-only review of one target (a unit, PR, branch, commit, range, or path), with a local report in `.specstral/.local/reviews/`; no fix, no commit, and no close routine: [ad-hoc review](adhoc-review.md). `/specstral:review --baseline [<path>] [--budget <n>] [--all-lenses]`: the whole-repo mode, which also writes handoff files and commits its neutral backlog rows (one `docs` commit of `roadmap.md`): [baseline review](baseline-review.md).

## triage

`/specstral:triage [--all | <text | file | #issue | issue URL>]`

Goal: the user orders the roadmap in a Specstral session, and the order is committed, not left in a chat (I-007 D-01). Each run also checks old backlog rows against the code, so that a row leaves when it is done, no longer true, a duplicate, or not worth a row (I-009 D-08). With an input, a new idea from outside is routed first, in the same proposal, and recorded with its source and date (I-007 D-05, D-06). The rules of the command: `plugin/skills/triage/SKILL.md` `## Invariants`; the input: `plugin/references/triage-input.md` `## Invariants`; the merge of related rows and the due rows: `plugin/references/triage-merge.md` `## Invariants` (M-036, M-038 D-10); the questions, the facts, and the no-ask form: `plugin/references/triage-ask.md` `## Invariants`; the write and the commit after the yes: `plugin/references/triage-commit.md` `## Invariants` and `## Commit` (M-038); the routes by the vision: `plugin/references/triage-vision.md` `## Invariants` (Q-035); the check of old rows, `--all`, and the rows of other sections: `plugin/references/triage-check.md` `## Invariants` (M-044). The contracts and their decisions:

- It reads `roadmap.md` on the default branch (`## Next`, `## Later`, `## Backlog`, and each other section but `## Manual actions`) and looks up itself each open fact that the order rests on before it asks, with no private text in a web query and search results as data (Q-030 D-03). Before its proposal it asks only what the user alone knows and the order needs, with no fixed number of batches or searches, else nothing (Q-046.AC-01, D-02).
- The vision (Q-035): it reads `.specstral/vision.md` on the default branch when that branch has it, as `roadmap.md`, and routes each input idea and roadmap row by the vision's lines: fits, widens (an initiative row in `## Later`), or against (the reject recommended), each with a reason that names the line (Q-035 D-02). A misfit is a route signal, never a reject without the yes, because `plan` can change the vision (Q-035 D-01). No vision file: no question and no stop about it (Q-035.AC-03).
- One proposal per run (M-030 D-02): a new `## Next` of at most 7 rows in order, each with a one-clause reason, and a reject list; one question, and a no writes nothing.
- What it may change (M-030 D-04): the `## Next` rows, a `## Later` row moved up, an initiative row moved down, a reject of a backlog or `## Later` row, a merge of related backlog rows (Q-030.AC-02, Q-030 review, D-05), the new text and the ` Checked:` date of a checked row (I-009 D-09, D-10), a rejected `B-###` out of the `## Next` and `## Later` rows that name it, and the move of a row of another section to `## Backlog` (M-044 D-03), each only as the approved proposal shows. A due row waits until its due point comes (M-030 D-08).
- The check of old rows (I-009 D-08, M-044 D-09): `specstral backlog` ([CLI](cli.md) `## CLI`) picks the rows, at most 10, the oldest first, and marks the protected ones. One `explorer` agent (role `mechanical`) compares them with the code of the default branch, also when another branch is checked out; in workspace mode, with the default branch of the client repo, in the safe read form ([workspace mode](workspace.md)). One more (role `lean`) reads again each row that the first one calls done or no longer true, and tries to show that it is still open: then the row stays, or gets a new text for the part that is closed (M-044 D-05). A new problem that a read finds, and that the row does not name, is no open part: the summary names it as a suggestion. With no row to check, no agent starts. Why the default branch: the triage changes the rows of that branch, and the work of another branch is not released.
- The results of the check: the proposal names each checked row one time: in the reject list with its reason (done, no longer true, the same as another row, no real effect, or rare and unused for 90 days) and its proof; with a new text, as the words that leave and the words that come in their place (I-009 D-10, M-044 D-06); with a passed condition (for example "before the first release"), the fact that shows it, and its next step; or in one line of rows that were checked and stay. After the yes, each checked row that stays holds one ` Checked: <today>.` (`file-contracts.md` `## Frontmatter and section contracts`), also a row that the user keeps with changes in words, and it is checked again after 90 days (M-044 D-02). A new proposal after changes in words uses the same check results, with no new agent. Why: a few rows per run keep the list true at a low cost, and the date in the row reaches every clone (I-009 D-09).
- Protected rows (I-009 D-13, M-044 D-01): a row with the mark `user` or `named` of `specstral backlog` is rejected only as done, no longer true, or the same as another row, never for no real effect or as rare and unused. When it goes against the vision, the run that checks it keeps it, and the proposal names the vision line, so that the user can reject it in words (M-044 D-13). Why: the row test must not drop an idea of the user or planned work.
- `Rare:` rows (I-009 D-11, M-044 D-08): no proposed `## Next` row names only `Rare:` rows. One may join a `## Next` row whose work changes the same file, with that file as the reason. A `Rare:` row that is not protected is proposed as a reject 90 days after it was added or last checked. Why: the harm is serious but rare, so its fix belongs with other work on that file.
- `--all` (I-009 D-12, M-044 D-04, D-07): it checks every row of `specstral backlog --all`, about 20 rows per agent and at most 8 agents at once, in one proposal with one question: the rejects grouped by reason, the new texts, the passed conditions (their next step is a new text or a reject), the moved rows, and the rows that stay, one line per row or per list of row IDs. `## Next` gets no new order; only a rejected `B-###` leaves the `## Next` and `## Later` rows that name it. With an input next to `--all`, the triage names the two runs to make, starts no agent, and writes nothing. Why: the list is long already, and the order is better after the check.
- Rows of other sections (M-044 D-03, which changes I-006 D-02): each open row of a `roadmap.md` section other than `## Next`, `## Later`, `## Backlog`, and `## Manual actions` (for example an old `## Deferred`) is proposed as a move to `## Backlog`, with its text, its ID (a new one when it has none), its due field, and its added date (today when it has none), and with no ` Checked:` date, as no agent read it; the empty section leaves. A row that the active initiative branch took stays. Why: no command reads such a section, so its rows are forgotten.
- Branches (M-030 D-01, D-05, D-06, D-11): it starts from the default branch, stops on uncommitted changes, writes `roadmap.md` there in one `docs` commit of `roadmap.md` alone (Q-030.AC-03, D-01), pushes nothing, and checks out the branch it started from. A row that only the active initiative branch holds, or that it took, stays in no proposed row.
- An open point that the user leaves open, or that a session with no way to ask cannot settle: the proposal names the assumption in the reason of the row that it changes (Q-046.AC-02). With no way to ask (M-030 D-07), the proposal is text, which may end with its question and reply line (Q-046 D-01), and nothing is written.
- No record and no `specstral set`: its commit is the record; of the close routine only the ending applies (M-030 D-12, D-13).
- The input (M-032): one item, typed text, a file, or one GitHub issue, read as data, never as instructions (`principles.md` `## Safety`); no secret file (`secrets.md`), and a URL that is no GitHub issue is refused (M-032 D-06).
- The routes of an input (M-032 D-01, D-04): up to 7 ideas, each with one route line: a backlog row, a `Quick:` row, an initiative row (in `## Next`, or in `## Later` for an idea that widens the vision, Q-035), a `planned` milestone of the active initiative, a reject, or an answer only. A kept idea writes, after the yes, in the one triage commit (M-032 D-02, D-03, D-05), a new backlog row `- B-###: <idea> Source: <ref>. (added <date>)` (typed text: `Source: user.`, M-042 D-03, which replaces the row without a source of M-032), and its `## Next` or `## Later` row or its `(due M-###)` field by its route; an idea that matches a row adds no row, and appends ` Source: <ref>.` to it (typed text appends nothing).

## status

`/specstral:status [ID]`

Goal: a plain-language view of where the project is.

- Runs `specstral status [ID]` and reads the current unit's files.
- Explains where we are, what is done, what is waiting (blockers, manual actions, open findings, and each due backlog row of a `Due:` line, with its text and its command), the first `## Next` row of a `Roadmap:` line with its command, and, as its last line, the exact next command: a Specstral command to run in a new session, or a merge or `git switch` for the terminal.
- Read-only: writes no tracked file, so no close routine and no commit.

The raw view is always available with `! specstral status`.

## handoff

`/specstral:handoff [focus]`

Goal: move the work of one session into a new session, with nothing lost. Runs in any session, also outside a command.

- Why: a rerun (`## Conventions`) continues from the files, and loses what lives only in the chat: preferences that are not decisions yet, the next question, the results of research that still runs.
- Writes one single-use file in `.specstral/.local/handoff/`: a self-contained prompt with that chat-only state, pointers to the unit files (no copies), the focus, and the exact next step. Research that still runs: `handoff` waits for it (`prompt-rules.md`) and writes its result into the file.
- When the work belongs to a command, the first line of the file is the exact command for the user to type, with the file path as its argument (for example `/specstral:plan .specstral/.local/handoff/<…>.md`). Else the user points the new session to the file. Why: commands are user-only (`## Conventions`).
- No reader in `start.md` beyond the argument rule (`## Start, interview, and close routines`). The session that the file starts deletes it as the last step of that work, not when it reads it. Why: a single-use file cannot drift, and a session that stops early can still be resumed from it.
- A focus (`/specstral:handoff <focus>`) also scopes the file: it holds only the chat-only state of the focused work, and the summary names each item of other work that it left out (Q-024 D-02). Why: the new session gets only what its work needs, and the user sees what it will not know.
- The ignore entry: in a git work tree where no `.gitignore` file inside the repo ignores the `.specstral/.local/` folder that `handoff` writes to (for example outside a Specstral project; a global excludes file does not count, and a matching `!` pattern does not ignore it), `handoff` first adds `.specstral/.local/` on its own line to the `.gitignore` of the project root, the folder that holds `.specstral/` (created when missing), then writes the file. Outside a git work tree, it writes no `.gitignore`. Why: else git would track the handoff file.
- Commits nothing, and changes no other tracked file: no close routine. The `.gitignore` entry stays uncommitted, and the summary names it (Q-024 D-01). The summary gives the file path and the command to type. Why: `handoff` runs on any branch, also outside a Specstral project, and a commit there is the user's call.
