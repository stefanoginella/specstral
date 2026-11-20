# Start routine

Every Specstral command runs this routine first. `<plugin root>` is the folder that holds this `references/` folder.

## Goal

The command starts from the current state of the project, with a CLI that matches the plugin, and with a small context.

## Invariants

- Run `specstral status`, or `specstral status <ID>` when the command has a unit ID. Why: the CLI derives the state from the files and branches; a session never guesses it.
- Compare line 1 of the output (`specstral <version>`) with the plugin version. When they differ, stop and tell the user that another `specstral` on the PATH shadows the plugin's copy. Why: a stale CLI writes old contracts. Claude Code: the plugin version is `version` in `<plugin root>/.claude-plugin/plugin.json`.
- When `specstral` is not found or does not start, stop and tell the user: the plugin CLI needs Node 24 or later on the PATH. Why: every state change goes through the CLI.
- Except in `setup`, `status`, and `handoff`, when the `Next:` line is a merge or a `git switch` command, stop and show it to the user. Why: the unit's files live on that branch, or the setup merge comes first. A new quick (no `Q-###`) stops only on a merge line: it starts from the default branch.
- No milestone ID (`define`, `build`, `uat`): take the milestone of the `Next:` line only when that line runs the same command (for example `Next: /specstral:build M-002` for `build`). Else (another command, or no milestone), write nothing: show the `Next:` line, and tell the user to run it, or to run the command again with an ID. Why: a command on the wrong milestone does harm, for example a re-define that breaks the approval hash of a milestone that waits for `build`.
- Every question to the user holds what the user needs to answer it: the draft, the list, the choices and what each one does, in your message or in the question itself. Why: the user sees only what you write, never your reasoning, so a question that points to a list you did not write asks for a blind yes.
- Long questions: when a question of a batch (an interview batch, a `setup` batch, or a gate question) has more than 5 lines of content (facts, list items, or rows), a table, or a code block, write the whole batch as markdown text in the chat, short questions included, as the last text of the turn: make every tool call (a draft save, a check) before it and none after it, then end the turn; else ask it with the ask tool. The text: numbered questions; lettered choices on each, the recommended choice first, marked, with its why clause; each item of content on its own line; a table or a code block as markdown; a last line on how to reply: a letter per question (for example `1A 2B`), free text for a question, or "use your recommendations for the rest". The reply comes in this session: record each answer and go on, with no rerun; ask again only the questions that it leaves unanswered or unclear; act on a gate only after a yes in it. With no ask tool, the no-ask form of `<plugin root>/references/interview.md` stays. Why: long content is cramped in an ask-tool popup, markdown text reads well, and a tool call or a second message after the batch moves the question away from the reply.
- The argument, after the unit ID when the command takes one:
  - A path to a file in `.specstral/.local/handoff/`: read it first. It holds the chat-only state of an earlier session (preferences, the next question, research results) and the next step. Delete it (`rm <path>`) as the last step of the work it starts, after the command's commit, not when you read it. Why: a single-use file cannot drift, and a session that stops early can still resume from it.
  - Other text, when the command continues a unit from its files: a focus. Start with that part of the work, inside the command's goal. When the command starts a new unit, the text is its input (the idea).
  A rerun continues from the unit's files and asks nothing that they answer. Why: a session can end early (a `/clear`, a crash, the user's stop), and the files carry the state.
- Load only `.specstral/config.yaml`, the `status` output, and the files of the current unit. Load other files when the command needs them. Why: one command is one session, and a small context keeps it sharp.
- Temporary files and backups go in `.specstral/.local/tmp/` (gitignored), never in a tracked path, a system folder such as `/tmp/`, or a session scratchpad of the host (also when the host's own instructions offer one), and you remove them before the end. A file that an open blocker needs (for example the text of a ready test) stays there until the session that decides the blocker uses it, and that session removes it. Why: one gitignored folder keeps them out of commits and out of the user's system folders.

## Done when

- The `status` output is read, and its version matches the plugin version.
- The command knows its unit, or knows that it starts a new one.
