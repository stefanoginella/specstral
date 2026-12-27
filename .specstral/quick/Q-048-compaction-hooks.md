---
id: Q-048
title: continue the right work after a compaction
type: feature
rigor: strict
status: defined
spec_hash: 37a9300f328545976a18c143b7f0c3f6457887e603bc1dbeaad26c02e7318911
---

## Spec

When a session gets long, Claude Code replaces the conversation with a summary (a compaction). The host writes that summary with no knowledge of Specstral: it can lose the state that lives only in the chat (an answer that is not in a file yet, a gate that still waits for a yes), and the text of the references that the command read is gone. Today only one line in `build` and `quick` asks the session to read `build-rules.md` again. Two hooks of the plugin close this gap: one tells the host what the summary must keep, and one tells the session after the compaction where the work is and what to read again.

### Acceptance criteria

- AC-01: The host gets instructions for the summary, when a manual or automatic compaction starts in a project with `.specstral/config.yaml`: keep the running command with its unit ID, the next step, the user's answers and preferences that no file holds, each gate or question with the user's exact answer or as still open, and the agents that still run or whose results no file holds; name the unit files by path and do not copy them; write no secret value.
- AC-02: The session gets the current `specstral status` output, the paths of the files of the current unit, and what to do before its next step, when a compaction ends in such a project: read the unit files and the `Read first` files of its command again, take the files as right where the summary differs from them, ask a gate again when the summary holds no exact yes of the user, and go on with the work without a new start of the command.
- AC-03: The hooks print nothing and the compaction or the session start goes on as before, when the project has no `.specstral/config.yaml`, when the context of a spawned agent is compacted, when a session starts in another way (a new session, a resume, `/clear`), or when the hook input is bad or an error occurs.

## Route

quick

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | The two hooks are in `plugin/hooks/hooks.json`, so they act in every session of a Specstral project; the text says which part holds only for a session that runs a Specstral command | One place for all commands, and a plain session in the project also works on unit files | An entry in the frontmatter of each command file: silent in plain sessions, but 11 copies |
| D-02 | The hooks write no file and never block a compaction | A hook cannot make the session write a handoff file, and a blocked compaction can end in a context-limit error (code.claude.com/docs/en/hooks `### PreCompact`, read 2026-12-27) | Block an automatic compaction and ask for `/specstral:handoff` |
| D-03 | The hooks are silent for spawned agents | An agent works from its brief, and the state of the unit is the job of the main session | The same text for agents |
| D-04 | Eval runs under a total cap of $30: the 29 core cases once, then repeats of low scores; and one real compaction in a sample project | The choice of the user: a change of the plugin hooks reaches the core cases, whose last recorded runs cost $17.44 | $20 (almost no repeats); no eval runs |
