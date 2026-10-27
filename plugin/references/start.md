# Start routine

Every Specstral command runs this routine first. `<plugin root>` is the folder that holds this `references/` folder.

## Goal

The command starts from the current state of the project, with a CLI that matches the plugin, and with a small context.

## Invariants

- Run `specstral status`, or `specstral status <ID>` when the command has a unit ID. Why: the CLI derives the state from the files and branches; a session never guesses it.
- Compare line 1 of the output (`specstral <version>`) with `version` in `<plugin root>/.claude-plugin/plugin.json`. When they differ, stop and tell the user that another `specstral` on the PATH shadows the plugin's copy. Why: a stale CLI writes old contracts.
- When `specstral` is not found or does not start, stop and tell the user: the plugin CLI needs Node 24 or later on the PATH. Why: every state change goes through the CLI.
- Except in `setup` and `status`, when the `Next:` line is a merge or a `git switch` command, stop and show it to the user. Why: the unit's files live on that branch, or the setup merge comes first. A new quick (no `Q-###`) stops only on a merge line: it starts from the default branch.
- Every question to the user holds what the user needs to answer it: the draft, the list, the choices and what each one does, in your message or in the question itself. Why: the user sees only what you write, never your reasoning, so a question that points to a list you did not write asks for a blind yes.
- Load only `.specstral/config.yaml`, the `status` output, and the files of the current unit. Load other files when the command needs them. Why: one command is one session, and a small context keeps it sharp.

## Done when

- The `status` output is read, and its version matches the plugin version.
- The command knows its unit, or knows that it starts a new one.
