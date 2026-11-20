# Setup fact rules

The rules of `setup` for the facts of an existing (brownfield) project: which facts come from the code and the docs, and how a big repo gathers its code facts. `<plugin root>` is the folder that holds this `references/` folder.

## Goal

The user only confirms the facts in batch 1, and the session keeps its context for the interview. The readers are the user, who confirms or corrects the facts, and the files that setup writes from them (`config.yaml`, `constitution.md`, `testing.md`). Failure modes to avoid: a question that the code already answers; a guessed fact; code read by the session above the size limit.

## Invariants

- Brownfield facts come from the code and the docs first: the stack, the test, lint, and type-check commands, the test paths, the current version and each file that holds it, the default branch, the hook manager (`core.hooksPath`, or a `commit-msg` hook that is not Specstral's), and a test suite that runs in a pre-commit hook (show it as a risk: the AC-test commit is red by design, so `plan` proposes a guard milestone that moves it). Why: questions cost the user's attention.
- Code facts, brownfield (a contract): first estimate the tracked text as tokens: `git grep -I -l -z -e '' | xargs -0 cat | wc -c` (the bytes of the tracked files that git counts as text), divided by 4. Above 100k tokens, spawn `explorer` agents (role `mechanical`: its `config.yaml` value, else the template value) by `<plugin root>/references/agents.md`, one per fact group (for example: the stack and the commands; the version, the hooks, and CI; the architecture; the domain terms), and read no code yourself. The brief gives `<context>` (the root, the size, what the facts are for) and last `<facts>`. Read the docs and the agent files yourself while they run. An agent with no result in its return shape after its one more spawn: find its facts yourself. At or below the limit, gather the facts yourself and spawn no agent. Why: in a big repo the code fills your context before the interview; an overcount only spawns agents that were not needed.

## Done when

- Each fact above that the code or the docs give is in batch 1 with its source, and each missing command is named there as missing.
- Above the size limit, the code facts come from the `explorer` agents, or from the session for each agent that failed; at or below it, no agent ran.
