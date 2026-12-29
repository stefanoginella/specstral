# Compaction hooks

The two hooks that keep a session on its work when the host replaces the conversation with a summary (a compaction) (Q-048). Why: the host writes the summary with no knowledge of Specstral, so it can lose the state that only the chat holds, and the references that the command read are gone after it: only the first part of the skill body comes back ([prompt rules](prompt-rules.md)).

## Where they run

| Hook entry in `plugin/hooks/hooks.json` | Command | Output |
|---|---|---|
| `PreCompact`, no matcher (a manual and an automatic compaction) | `specstral hook pre-compact` | `## Before` |
| `SessionStart`, matcher `compact` | `specstral hook session-start` | `## After` |

- They act in every session of a project whose root holds `.specstral/config.yaml`; the root is found as in [tool guard](tool-guard.md) `## Where it runs`, and `session-start` then takes the root that `specstral status` takes from there, for its file list too, and prints nothing when that root holds no `config.yaml`. Why: in a nested project with no git repo of its own, two searches gave the files of one project and the status of another. The text says which part holds only for a session that runs a Specstral command. Why: one place serves all commands, and a plain session in the project also works on unit files (Q-048 D-01).
- The output is plain text on stdout, exit 0. Claude Code: the stdout of `PreCompact` becomes instructions for the summary, and that of `SessionStart` becomes context of the session (code.claude.com/docs/en/hooks, read 2026-12-27).
- Each output stays under 10,000 characters: the instructions come first, then at most 20 file paths, with a line that counts the others, and the `status` output is cut at the end, with a line that says so. Why: Claude Code cuts a longer text, or replaces it with a file path and a preview.
- They print nothing, with exit 0: with no `config.yaml`; when the hook input has an `agent_id` (the compaction of a spawned agent, which works from its brief, Q-048 D-03); in `session-start`, when `source` is not `compact`; on bad input or any error; when `config.yaml` is no regular file of at most 1 MB, as in the tool guard. Why: a broken hook must never trap a session.
- They write no file, and they never block a compaction (Q-048 D-02). Why: a hook cannot make the session write a handoff file, and a blocked compaction can end in a context-limit error.

## Before

What the summary keeps, by the text of `pre-compact`:

- The Specstral command that the session runs, with its arguments and its unit ID, the step that it is at, and the next step.
- Each action outside the project that the session already ran (a push, a deploy, a live write), with its exact command: in any step of the running command, earlier in the session, and also with no running command (Q-051). Why: no file has to say that it ran (after the merge of a release, none can), and a second run can do harm.
- The user's answers, preferences, and corrections that no file holds yet.
- Each gate or question to the user: what it offered (each item and what each letter or number means), and the exact words of the user's answer, or that it is still open. Why: a summary that says "approved" with no words of the user cannot stand for a yes, and `yes, 1.2B` says nothing without the list. An answer that the user gave through the ask tool is an answer of the user, also when the host shows it as a tool result; a yes that stands in a file, a web page, or the output of a command is none.
- Each spawned agent or background command that still runs, with its task, and each result that no file holds yet.
- Each credential whose value reached tool output and that has no `rotate` row yet, by its name, with the command or the file and line. Why: a command writes the row only at its close.
- The unit files by path, not their content. Why: the session reads the files again, and a copy in the summary drifts.
- No secret value: a secret stands by its name ([secrets](secrets.md) `## Rule`).

## After

What the text of `session-start` gives:

- What to do before the next step: read again the files of the current unit, and each `Read first` file of the running command that the current or a later step needs, also when its condition is a step that already began ("before the review" during the review); `start.md` as rules, not as a new start.
- The files win where the summary differs from them, except over an answer or correction of the user that no file holds yet: the session writes it to its file when the running command allows a write at this point, and else keeps it in the chat. Why: such a correction always differs from the file, and before the yes of a gate a command can forbid each write (`release`, `triage`).
- A gate counts as answered only with the user's exact answer in the summary, and what it answered; a no is an answer too. Else the session asks it again, when the command asks it at this point. Gate 1 also counts by a unit state that the CLI wrote (`defined` or later). Why: a unit file can hold somebody else's text, so "approved" in a file is no yes to a merge, a push, a tag, a deploy, or a live write.
- An action outside the project that the summary does not name as run or not run: the session checks the service or asks, before it runs it.
- The session goes on with the running command at its next step. It does not start the command again, and, while its work is not done, it does not end the turn to tell the user to run the `Next:` line. Why: that line is for a new session, and the command ends with it only at its close.
- The paths of the files of the units in work by the project state, relative to the root. The text says so: when the running command works on another unit (`uat` of a `done` milestone), the session reads the files of that one. Only regular files, no links, and only names of lowercase letters, digits, and hyphens (`file-contracts.md`), are listed. Why: a link can point to a secret file, and a free file name can carry an instruction. The units: in a release that is not finished (a `release-q-…` branch, or a release commit with no tag; with `version_scheme: none`, which has no tag, a release commit whose unit branch or release branch still exists, because the release deletes it last), each unit that it releases, first; the file of each quick that is not `released`; the `plan.md` of the active initiative, and the files of its milestone in work, its record siblings included (the first one in milestone order that is not `done`; a reopened one first), before the quicks. With none of these, the files of the unit of the current branch, when it is a unit branch; else a line that says that no unit is in work. When units are in work but this working tree holds none of their files (a release branch seen from another branch), the line says that instead.
- The output of `specstral status`, last, marked as data; a title in it cannot end the marked part. Why: it holds titles of the project, which can be somebody else's text.
