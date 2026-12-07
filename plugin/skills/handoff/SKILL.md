---
name: handoff
description: Move the work of this session into a new session with nothing lost: write a single-use handoff file and the command to start it. Usage: /specstral:handoff [focus]
disable-model-invocation: true
---

# Handoff

## Goal

One handoff file that lets a new session, with a fresh context, continue the work of this one without asking the user again. A rerun of a command continues from the unit's files; the handoff carries what lives only in the chat. The readers are the new session, which reads the file first and knows only what it says, and the user, who types one command to start it. Failure modes to avoid: a copy of a unit file (it drifts from the file); a file that needs this chat to make sense; a result of a running agent lost because the session did not wait for it; a tracked file changed other than the `.gitignore` entry below.

## Read first

- `${CLAUDE_PLUGIN_ROOT}/references/start.md`, and run it, with the unit ID of the current work when there is one. The `status` output names the unit and its command. The focus argument is the focus of the new session, not of this one, and it scopes what the file holds (`## Invariants`).

## Invariants

- The file holds only the state that the files do not hold: the user's preferences that are not decisions yet, the answers of the current batch that are not in the draft, the next question or the next step, the results of agents that still run, and the focus. Wait for each agent that this session spawned and that still runs, also with a focus, and write its result into the file, except as the focus rule below says. Why: a rerun already gets everything that is in the unit files, and a running agent's result lives only in this chat.
- With a focus, the file holds only the chat-only state of the focused work, and leaves out that of other work, the result of an agent of other work included; the summary names each left-out item, an agent's result with its content in short. Where this rule and the one above differ, this rule wins. Why: the new session gets only what its work needs, and a silent drop loses state that the user may still want.
- Point to the unit files by path; never copy their content. Why: one fact lives in one place, and a copy drifts.
- The file is a self-contained prompt for the new session: it states the goal of the work and what to do first, in plain sentences, with no reference to "the chat" or "above". Why: the new session has no other context.
- When the work belongs to a command, line 1 of the file is the exact command for the user to type, with the file path as its argument: `/specstral:<command> <file path>`, with the unit ID before the path only for a command that takes one (`define`, `build`, `uat`, `quick`). Take the command from the work the session was doing, else from the `Next:` line of `specstral status`; a `Next:` line that names two commands (`/specstral:plan, or /specstral:quick for a small change to released work`) gives its first one, `/specstral:plan`. Why: commands are user-only, so only the user can start one, and line 1 must be one command that the user can type.
- The last line of the file says to delete it with `rm <file path>` as the last step of the work it starts, after the command's commit. Why: the file is single-use, and a session that stops early can resume from it.
- The ignore entry, before the file write: in a git work tree where no `.gitignore` file inside the repo ignores `.specstral/.local/` (by `git check-ignore -v --no-index .specstral/.local/`: a global excludes file never counts, also when named `.gitignore`, and a matching `!` pattern does not ignore it), add `.specstral/.local/` on its own line (a newline first when the file does not end with one) to the root `.gitignore`, the one in the project root, the folder that holds `.specstral/` (create it when missing), then write the handoff file. Outside a git work tree, write no `.gitignore`. Leave the entry uncommitted, and name it in the summary. Why: else git would track the handoff file, a `.git/info/exclude` or global excludes file does not reach a clone, and handoff runs on any branch, also outside a Specstral project, where a commit is the user's call.
- Write only the handoff file and the `.gitignore` entry above. No other file, no `specstral set` or `specstral new`, no commit, no branch switch, and no close routine. Why: the handoff moves the work; it does not do it.

## Output

`.specstral/.local/handoff/<YYYY-MM-DD-HHMM>-<unit ID or a short slug>.md`, for example:

```markdown
/specstral:plan .specstral/.local/handoff/2026-11-07-1530-i-001.md

Continue the plan of I-001 (a bookmarks CLI) on branch i-001-bookmarks-cli. The draft is .specstral/initiatives/I-001-bookmarks-cli/plan.md: read it first; its decisions are answered.

Not in the files yet:
- The user prefers a guard milestone named `checks`, before the first feature.
- The user wants no network access in tests (said, not yet asked as a question).

Next: ask the batch about the test levels, then write the project files, then ask the milestone split.
Research to ask again: which Node versions the `node:test` snapshot API needs.
Focus: the storage format.

When this work is done, after the plan commit, delete this file: rm .specstral/.local/handoff/2026-11-07-1530-i-001.md
```

Then a summary for the user: the file path and the command to type in a new session (or, with no command, to point the new session to the file); the `.gitignore` entry, as uncommitted, when handoff added it; and with a focus, each left-out item, one per line, an agent's result with its content in short.

## Done when

- The handoff file exists in `.specstral/.local/handoff/`, with the chat-only state, the pointers, the focus, the next step, and the delete line.
- Line 1 is the exact command with the file path, when the work belongs to a command.
- No tracked file changed other than the uncommitted `.gitignore` entry, and no state, commit, or branch changed.
- The summary gives the file path and the command to type, names the `.gitignore` entry when handoff added it, and names each left-out item of a focus.

## Stop and ask when

- `specstral` is missing or its version differs from the plugin (`start.md`).
