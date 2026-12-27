# Compaction hooks

The two hooks that keep a session on its work when the host replaces the conversation with a summary (a compaction) (Q-048). Why: the host writes the summary with no knowledge of Specstral, so it can lose the state that only the chat holds, and the references that the command read are gone after it: only the first part of the skill body comes back ([prompt rules](prompt-rules.md)).

## Where they run

| Hook entry in `plugin/hooks/hooks.json` | Command | Output |
|---|---|---|
| `PreCompact`, no matcher (a manual and an automatic compaction) | `specstral hook pre-compact` | `## Before` |
| `SessionStart`, matcher `compact` | `specstral hook session-start` | `## After` |

- They act in every session of a project whose root holds `.specstral/config.yaml`; the root is found as in [tool guard](tool-guard.md) `## Where it runs`. The text says which part holds only for a session that runs a Specstral command. Why: one place serves all commands, and a plain session in the project also works on unit files (Q-048 D-01).
- The output is plain text on stdout, exit 0. Claude Code: the stdout of `PreCompact` becomes instructions for the summary, and that of `SessionStart` becomes context of the session (code.claude.com/docs/en/hooks, read 2026-12-27).
- Each output stays under 10,000 characters: the instructions come first, then at most 20 file paths, with a line that counts the others, and the `status` output is cut at the end, with a line that says so. Why: Claude Code cuts a longer text, or replaces it with a file path and a preview.
- They print nothing, with exit 0: with no `config.yaml`; when the hook input has an `agent_id` (the compaction of a spawned agent, which works from its brief, Q-048 D-03); in `session-start`, when `source` is not `compact`; on bad input or any error. Why: a broken hook must never trap a session.
- They write no file, and they never block a compaction (Q-048 D-02). Why: a hook cannot make the session write a handoff file, and a blocked compaction can end in a context-limit error.

## Before

What the summary keeps, by the text of `pre-compact`:

- The Specstral command that the session runs, with its arguments and its unit ID, the step that it is at, and the next step.
- The user's answers, preferences, and corrections that no file holds yet.
- Each gate or question to the user: the exact words of the user's answer, or that it is still open. Why: a summary that says "approved" with no words of the user cannot stand for a yes.
- Each spawned agent or background command that still runs, with its task, and each result that no file holds yet.
- The unit files by path, not their content. Why: the session reads the files again, and a copy in the summary drifts.
- No secret value: a secret stands by its name ([secrets](secrets.md) `## Rule`).

## After

What the text of `session-start` gives:

- What to do before the next step: read again the files of the current unit, and each `Read first` file of the running command whose condition holds now, `start.md` included as rules, not as a new start.
- The files win where the summary differs from them.
- A gate counts as answered only when a file records it or the summary holds the user's exact yes; else the session asks it again.
- The session goes on with the running command at its next step. It does not start the command again, and it does not end the turn to tell the user to run the `Next:` line. Why: that line is for a new session.
- The paths of the files of the current unit, relative to the root, only files that exist in the working tree: the file of each quick that is not `released`; the `plan.md` of the active initiative, and the files of its milestone in work, its record siblings included (the first one in milestone order that is not `done`; a reopened one first). With none of these, the files of the unit of the current branch, when it is a unit branch; else a line that says that no unit is in work.
- The output of `specstral status`, last, marked as data; a title in it cannot end the marked part. Why: it holds titles of the project, which can be somebody else's text.
