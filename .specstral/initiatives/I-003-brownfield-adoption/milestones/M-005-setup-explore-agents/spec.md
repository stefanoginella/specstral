---
id: M-005
title: setup explore agents
type: feature
rigor: lean
uat: yes
status: building
spec_hash: 8b9b2328816a5741022bcacac02cf32c0a35fd417fc3907b6c84ad056d776745
ac_test_commits:
  - 66e44a5b0935a8a3d966deea3eafb54aa75f5cae b820e1225d93
  - 72fe317f52e6c3761d7992f0093c5914bf280905 8b9b2328816a
---

## Goal

A brownfield `setup` reads the code in the main session, and in a big repo that fills the context before the interview and the project files (B-010). In a big repo, setup gets the code facts through read-only `explorer` agents, so the main context keeps only the facts with their sources, and no fact is dropped. The M-004 uat also showed that setup asks its batches as plain text, with facts run together in a paragraph; setup now asks each batch with the ask tool, one item per line. This is for a user who adopts Specstral in an existing project, the case where most users start.

## Scope

- The size check: when setup gathers code facts in a brownfield repo, it first estimates the tracked text: the bytes of the tracked files that git counts as text, divided by 4, as tokens. Above 100k tokens, setup spawns `explorer` agents for the code facts (D-03); at or below the limit, setup gathers them as today.
- The code facts: the ones setup gathers today (the stack, the test, lint, and type-check commands, the test paths, the current version and each file that holds it, the hook manager, a test suite in a pre-commit hook), and the code facts behind `architecture.md`, `vision.md`, and `glossary.md`.
- A new read-only `explorer` agent (D-01), role `mechanical`: it returns one fact per line with its source path. The agent queue of `agents.md` applies (at most 8 at once, one more spawn for a result without its return shape). An agent with no result in its return shape after that: the main session finds its facts itself, and the summary names the failed agent (D-02).
- The main session keeps the doc fates, the release history, and the line fixes: it reads the docs and the agent files itself, as today.
- Setup asks batch 1 and batch 2 with `AskUserQuestion`, one call per batch, and names the tool in the setup skill (it does not read `interview.md`). One found fact, doc, history item, or agent-file line per line of the question, never a paragraph. A host with no ask tool gets the same lines as text.
- The spec first: `architecture/setup-and-plan.md` `## setup`, the delegation limits of `architecture/prompt-rules.md` (setup spawns `explorer` agents), the `mechanical` role of `architecture/project-files.md`, then the `config.yaml` template comment, `plugin/references/agents.md`, the setup skill, and the agent file.

## Out of scope

- Docs read by agents: the doc fates, the release history, and the line fixes stay in the main session (B-010).
- A config key for the size limit: a new key changes a stored format.
- The whole-repo baseline review: M-008.

## Acceptance criteria

- AC-01: Setup spawns `explorer` agents for the code facts, `constitution.md` names the check commands, `testing.md` names the test commands and paths, `config.yaml` `version_files` lists each file that holds the version, and the summary says that the code facts came from `explorer` agents with the measured size, when brownfield setup runs in a repo whose tracked text is above 100k tokens.
- AC-02: Setup spawns no `explorer` agent, when brownfield setup runs in a repo whose tracked text is 100k tokens or less, or when setup runs in a greenfield project.
- AC-03: Setup asks batch 1 in one ask-tool call, and its fact question lists each found fact on its own line with its source file, never two facts on one line, when brownfield setup asks batch 1 (above or below the limit).
- AC-04: Setup asks batch 2 in one ask-tool call, with one line per doc, history file or section, and listed agent-file line, when setup has a doc fate, a history fate, or a line fix to ask.
- AC-05: Batch 2 lists each old doc with its fate, and after the yes the setup commit holds each moved fact in its `.specstral/` file, when brownfield setup runs above the limit in a repo with old docs.
- AC-06: Setup writes batch 1 and batch 2 as text, with the same questions, choices, and one item per line, when the host has no ask tool.

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | A new read-only `explorer` agent (Read, Grep, Glob, Bash; no web), role `mechanical`, gathers the code facts and returns one fact per line with its source path | The user's pick: the `researcher` contract (one web question, ≤15 lines, dated sources) does not fit a fact list from the project | The existing `researcher`, one per fact group; the host's built-in Explore agent (Claude-only, no config role, free-form return) |
| D-02 | When an `explorer` agent has no result in its return shape after its one extra spawn, the main session finds its facts itself, as below the limit, and the summary names the failed agent | The user's pick: no fact is dropped, and the user is not asked what the code shows | Ask the missing facts in batch 1; stop setup |
| D-03 | The size check: tracked text tokens (bytes of git-text tracked files ÷ 4, binaries skipped), agents above 100k | The user's pick: the context fills by tokens, not files (this repo: 392 files, ~345k tokens); an overcount (lockfiles) only spawns agents that were not needed | Always agents in a brownfield setup; tracked files above 1,000; lines of code above 50,000 |

## Amendments

- D-04: The batch-1 `llm` graders (`facts-one-per-line` of setup-explore-agents and setup-brownfield-docs, `text-batch-1` of setup-no-ask) fail only a line that states two of the listed fact kinds (the lint and the type-check command are two), a paragraph, or a fact line with no source; a note, a risk, or another line does not count. The user's yes at gate 3, after the old criteria failed text with one fact per line and a source on each line, with no judge reason.
