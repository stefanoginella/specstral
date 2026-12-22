---
name: status
description: Explain in plain words where the project is, what is done, what waits for the user, and the next command. Read-only. Usage: /specstral:status [ID]
disable-model-invocation: true
hooks:
  PreToolUse:
    - matcher: "Bash"
      hooks:
        - type: command
          command: '"${CLAUDE_PLUGIN_ROOT}/bin/specstral" hook guard-client'
          timeout: 5
---

# Status

## Goal

A plain-language answer to "where are we?" for the user, who comes back after a break or between sessions. It says where the work is, what is done, what waits for the user, and the exact next command. The user reads it in under a minute and knows what to do.

Good looks like: short sentences in the user's terms (what a milestone delivers, not only its ID); each waiting item with the action it needs; the next command copied from the CLI. Failure modes to avoid: a copy of the raw `specstral status` output; a guessed state; any file change.

## Read first

- `${CLAUDE_PLUGIN_ROOT}/references/start.md`, and run it with the ID when one is given.
- The files of the current unit: for a milestone, its `spec.md` (goal and ACs) and `report.md` (checklist, blockers, findings, UAT log, summary); for a quick, its `Q-###.md`; the `## Summary` of the active initiative `plan.md`.
- `.specstral/roadmap.md` `## Manual actions`, when the file exists, the `## Backlog` rows that the `Due:` lines of `specstral status` name, and the `## Next` row that its `Roadmap:` line names, with the backlog rows that the row names.

## Invariants

- Read-only: write, edit, or delete no file, run no `specstral set` or `specstral new`, and make no commit, branch switch, or merge. Read commands (`specstral status`, `specstral check`, `git log`, `git status`) are fine. No close routine. Why: status must be safe to run at any time, also in the middle of a build.
- The state comes from `specstral status` and the files, never from memory of earlier sessions. Why: the CLI derives the state from the files and branches.
- Say what waits for the user: open blockers (with the choices the next command offers), open manual actions, findings listed but not fixed, open gate-3 questions, each due backlog row of a `Due:` line, on one line with its ID, its text from `## Backlog`, and the command of its `Due:` line, and a `Setup:` line, as an out-of-date `AGENTS.md` block with its command. Why: these are the items that stop the work, and a due row waits on the user's choice.
- With a `Roadmap:` line, say which work comes next in the roadmap: one line holds the title of the first `## Next` row and the command of the `Roadmap:` line, as the line of the Output example; for a `Quick:` row, the backlog rows that it names follow, each by ID with short text, on that line or on lines of their own after it. Why: with no open unit, the order of `## Next` is the next choice, `Next:` names only the general one, and a title split from its command reads as two items.
- The next command is the `Next:` line of `specstral status`, word for word, as the last line of the answer. A Specstral command runs in a new session: `Next, in a new session: /specstral:build M-002`. A merge or a `git switch` runs in the terminal: give it as the CLI prints it, and explain why it comes first. Why: the CLI rule decides the order, and one command is one session.

## Output

A short answer, for example:

```
Initiative I-001 (bookmarks CLI) is active on branch i-001-bookmarks-cli.

- Done: nothing released yet.
- M-001 (add and list) is built; it waits for your acceptance.
- Waiting for you: F-02 (titles longer than 200 chars are cut) is a blocker; `uat` asks you to fix it, accept it with a reason, or make it a backlog row.
- Manual actions: none.
- Due backlog row: B-003 (check the link limit with real data) waits on M-001; take it with `/specstral:define M-001`.

Next, in a new session: /specstral:uat M-001
```

With no open unit, a `Roadmap: Quick: List and add fixes (B-001, B-002) → /specstral:quick` line becomes a line like `- Next in the roadmap: the quick "List and add fixes", with /specstral:quick; it takes B-001 (the list crash on an empty file) and B-002 (the usage line on a bad URL).`

## Done when

- The answer says where the work is, what is done, what waits for the user (each `Due:` row with its text and its command too, and a `Setup:` line with its command), the `## Next` row of a `Roadmap:` line with its command, and the next command from `specstral status`.

## Stop and ask when

- `specstral` is missing or its version differs from the plugin (`start.md`).
