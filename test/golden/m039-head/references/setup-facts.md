# Setup fact rules

The rules of `setup` for the facts of an existing (brownfield) project: which facts come from the code and the docs, and how a big repo gathers its code facts. `<plugin root>` is the folder that holds this `references/` folder.

## Goal

The user only confirms the facts in batch 1, and the session keeps its context for the interview; a rerun with settings text gathers only what its text needs. The readers are the user, who confirms or corrects the facts, and the files that setup writes from them (`config.yaml`, `constitution.md`, `testing.md`). Failure modes to avoid: a question that the code already answers; a guessed fact; code read by the session above the size limit.

## Invariants

- A rerun with settings text (the setup skill) asks no batch-1 question: gather only the facts that the text needs to check (for example the branches, for a `default_branch` value), show no fact list, and spawn no `explorer` agent; the one exception is the client repo with code that the text turns on as the workspace (`setup-workspace.md`). The rest of this file applies when setup asks batch 1, and to that exception. Why: the text changes only what it names, and a contradiction needs only the fact behind the named value.
- Brownfield facts come from the code and the docs first: the stack, the test, lint, and type-check commands, the test paths, the current version and each file that holds it, the default branch, the hook manager (`core.hooksPath`, or a `commit-msg` hook that is not Specstral's), and a test suite that runs in a pre-commit hook (show it as a risk: the AC-test commit is red by design, so `plan` proposes a guard milestone that moves it). Why: questions cost the user's attention.
- Code facts, brownfield (a contract): first estimate the tracked text as tokens: `git grep -I -l -z -e '' | xargs -0 cat | wc -c` (the bytes of the tracked files that git counts as text), divided by 4. Above 100k tokens, spawn `explorer` agents (role `mechanical`: its `config.yaml` value, else the template value) by `<plugin root>/references/agents.md`, one per fact group (for example: the stack and the commands; the version, the hooks, and CI; the architecture; the domain terms), and read no code yourself. The brief gives `<context>` (the root, the size, what the facts are for) and last `<facts>`. Read the docs and the agent files yourself while they run. An agent with no result in its return shape after its one more spawn: find its facts yourself. At or below the limit, gather the facts yourself and spawn no agent. Why: in a big repo the code fills your context before the interview; an overcount only spawns agents that were not needed.
- The fact question of batch 1 puts each found fact on its own line (each command, also a missing one; the version, with the files that hold it; a note), never two facts or an aside on a line, never a paragraph; each line names its source (a file, a git command for a git fact, the file that lacks a missing command). Why: a fact on its own line is easy to check.

- Brownfield: write `constitution.md` (the Definition of Done with the exact check commands; non-negotiables and sensitive paths only when the docs state them) and `testing.md` (at least the test levels, the commands, and the test paths), from the confirmed facts. Write `vision.md`, `architecture.md`, and `glossary.md` only when the code and the docs give their facts. Fill each from its template; remove each template comment (the top one too) and each empty section. Why: a quick needs the Definition of Done and the test commands before the first initiative is released; `plan` adds the rest.

## Done when

- When setup asks batch 1: each fact above that the code or the docs give is in it on its own line with its source, and each missing command is named there as missing; above the size limit, the code facts come from the `explorer` agents, or from the session for each agent that failed; at or below it, no agent ran.
- A rerun with settings text showed no fact list and spawned no `explorer` agent, except for the client repo of `setup-workspace.md`.
