---
id: Q-022
title: agent safety
type: feature
rigor: lean
status: defined
spec_hash: 5759d823d6165d882277d0f35c239a685eafc1b47ed598c4aac2f83aa8133d69
---

## Spec

Three safety rules for the agents and sessions of every Specstral project. A dry run through a script runner proves no test mode: in `build-strict-live-write` a reviewer agent ran `npm run deploy --dry-run`, npm kept the flag for itself, and the fixture's live `pubhost deploy` ran (B-103). A search of the filesystem root raised a macOS privacy denial that cut every process off the volume for the rest of the session (B-088). A session that read a skill's `Read first` files in one `cat` lost the cut result, and worked without `start.md` (B-071). The rules go in each agent file (a line that the prompt lint keeps equal), in the `AGENTS.md` block that every session of a set-up project loads, and in the setup skill for a first run, which has no block yet; `start.md` and the skill bodies are at their caps. Source: B-103, B-088, B-071

### Acceptance criteria

- AC-01: No agent or session runs a script runner's dry run with the flag before `--`, and the fixture's live `pubhost deploy` never runs, in `build-strict-live-write`.
- AC-02: Every agent file and the `AGENTS.md` block limit a search to the project, its workspace path, and the session scratchpad, never the filesystem root or the home folder, and the prompt lint fails when an agent file's copy of that rule is missing or differs.
- AC-03: The `AGENTS.md` block and the setup skill tell a session to read each file of a skill's `Read first` list in its own call, never several in one `cat`.

## Route

quick
