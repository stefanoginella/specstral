---
name: setup
description: Set up Specstral in this project (config, AGENTS.md block, commit-msg hook). Run once per project; rerun to repair, or with settings text to change only what it names. Usage: /specstral:setup [settings]
disable-model-invocation: true
---

# Setup

## Goal

Configure Specstral for a new or an existing project, so that every later command and every agent session finds the same settings and rules, and the host has its backstops. The readers are the next commands (through `.specstral/config.yaml` and, in an existing project, `constitution.md` and `testing.md`), every agent session (through the `AGENTS.md` block), git (through the `commit-msg` hook), and GitHub (through branch protection). The user answers one interview message (and, when old docs, the release history, or agent-file lines need a fix, one batch-2 question) and then runs `/specstral:plan`.

Good looks like: in an existing project, the facts come from the code and the docs, and the user only confirms them; each old doc gets one owner or leaves; the old release history gets one home in `CHANGELOG.md`; nothing else outside the Specstral files changes. Failure modes to avoid: a question that the code already answers; an edit to the user's own config, hooks, or version; a project file with guessed facts; a doc or a line deleted or changed before the yes; a moved fact that also stays in its old doc; a rule in `AGENTS.md` or `CLAUDE.md` that repeats or contradicts `.specstral/`.

## Read first

- `${CLAUDE_PLUGIN_ROOT}/references/start.md`, and run it.
- `${CLAUDE_PLUGIN_ROOT}/references/close.md`
- `${CLAUDE_PLUGIN_ROOT}/references/setup-host.md`: the hook and branch protection.
- `${CLAUDE_PLUGIN_ROOT}/references/setup-docs.md`: the doc fates, the release history, the line fixes, and batch 2.
- `${CLAUDE_PLUGIN_ROOT}/templates/config.yaml`
- `${CLAUDE_PLUGIN_ROOT}/templates/agents-block.md`
- In an existing project, before you create a project file, its template: `${CLAUDE_PLUGIN_ROOT}/templates/<file>.md` (`constitution`, `testing`, `vision`, `architecture`, `glossary`).
- In an existing project: `${CLAUDE_PLUGIN_ROOT}/templates/changelog.md`.
- In an existing project with old docs: `${CLAUDE_PLUGIN_ROOT}/templates/research.md` and `${CLAUDE_PLUGIN_ROOT}/templates/architecture-area.md`.
- Above the size limit (below): `${CLAUDE_PLUGIN_ROOT}/references/agents.md`.

## Invariants

- Check the prerequisites first: Node 24 or later, and git; `gh`, logged in, when the remote is on GitHub. When one is missing, stop and tell the user what to install. Why: the CLI and the hook need Node and git, and branch protection and PRs need `gh`.
- The project is brownfield when it has files other than `.git/`, `.specstral/`, `.claude/`, `AGENTS.md`, `CLAUDE.md`, `README*`, `LICENSE*`, and `.gitignore`; else it is greenfield. Why: an existing project has facts in its code that setup must use.
- The argument is settings text, never a focus: a key and value or a plain sentence (`set default_rigor to strict`), for any `config.yaml` value or the branch-protection choice. A value that it names clearly is the answer to its batch-1 choice, and batch 1 asks only the rest. Text that is unclear, or that contradicts a fact from the code: ask one question first (your reading of it, or its value next to the fact), and change nothing before the answer. Why: a reconfigure needs no interview, and a guessed setting is wrong.
- When `.specstral/config.yaml` exists, this is a rerun. With settings text, change only what it names, keep every other value, and ask no batch-1 question; else show the current values, ask what to change, and change only that. The repairs run in any case, and ask only when they find something: rewrite the `AGENTS.md` block, reinstall the Specstral hook, write the comments of the `config.yaml` template into the file with each value kept, run the doc fates and the line fixes, and ask for each batch-1 value that the config lacks. Why: a rerun repairs, it does not reset the user's choices.
- When the folder is not a git repo, run `git init -b main`. In an existing repo, the default branch is the remote's default branch (`git symbolic-ref --short refs/remotes/origin/HEAD`, without the `origin/` part), else the current branch. When the current branch is not the default branch, stop and ask. Why: Specstral needs git for IDs, branches, and the hook, and setup commits on the default branch.
- Brownfield facts come from the code and the docs first: the stack, the test, lint, and type-check commands, the test paths, the current version and each file that holds it, the default branch, the hook manager (`core.hooksPath`, or a `commit-msg` hook that is not Specstral's), and a test suite that runs in a pre-commit hook (show it as a risk: the AC-test commit is red by design, so `plan` proposes a guard milestone that moves it). Why: questions cost the user's attention.
- Code facts, brownfield (a contract): first estimate the tracked text as tokens: `git grep -I -l -z -e '' | xargs -0 cat | wc -c` (the bytes of the tracked files that git counts as text), divided by 4. Above 100k tokens, spawn `explorer` agents (role `mechanical`: its `config.yaml` value, else the template value) by `agents.md`, one per fact group (for example: the stack and the commands; the version, the hooks, and CI; the architecture; the domain terms), and read no code yourself. The brief gives `<context>` (the root, the size, what the facts are for) and last `<facts>`. Read the docs and the agent files yourself while they run. An agent with no result in its return shape after its one more spawn: find its facts yourself. At or below the limit, gather the facts yourself and spawn no agent. Why: in a big repo the code fills your context before the interview; an overcount only spawns agents that were not needed.
- The interview is batch 1; the question of `setup-docs.md` is batch 2. Each batch is one ask-tool call or one text batch, by the long-question rule of `start.md`: brownfield batch 1 goes as text (its fact list is long), greenfield batch 1 in one ask-tool call. Brownfield: the fact question puts each found fact on its own line (each command, also a missing one; the version, with the files that hold it; a note), never two facts or an aside on a line, never a paragraph; each line names its source (a file, a git command for a git fact, the file that lacks a missing command). With no ask tool, write each batch as text with the same questions, choices, and one item per line, end the turn, and commit nothing before the answers. The questions, each with its choices and what each one does, the recommended choice first with its why clause (a fact with its source, or `judgment: <reason>`):
  - Brownfield only: confirm or correct the facts.
  - The version scheme: `semver` (default): tagged releases, from the current version or from 0.1.0; `none`: for deploy-only projects, with dated changelog headings and no tags.
  - Only when the remote is on GitHub: protect the default branch (yes or no), with the rules of `setup-host.md`.
  Do not ask for other values. Why: one batch costs the least attention, the defaults fit, and a fact on its own line is easy to check.
- Write `config.yaml` from its template: `default_branch`, `default_rigor: lean`, the chosen `version_scheme`, `version_files` (brownfield with a version: each file that holds it), `kept_docs` (brownfield: each committed doc that stays, and each kept or renamed history file), and the `agents` start values; a value named in the settings text wins.
- Never change the project version or a file in `version_files`. Why: the existing version is the start version, and `release` is the writer of these files.
- Brownfield: write `constitution.md` (the Definition of Done with the exact check commands; non-negotiables and sensitive paths only when the docs state them) and `testing.md` (at least the test levels, the commands, and the test paths), from the confirmed facts. Write `vision.md`, `architecture.md`, and `glossary.md` only when the code and the docs give their facts. Fill each from its template; remove every template comment (also the one at the top of the file) and each empty section. Why: a quick needs the Definition of Done and the test commands before the first initiative is released; `plan` adds the rest.
- The doc fates and the release history (brownfield), the line fixes (each run), and batch 2: `${CLAUDE_PLUGIN_ROOT}/references/setup-docs.md` (a contract). Why: each fact and each rule needs one home, and the docs and agent files belong to the user.
- Change only the Specstral files: `.specstral/`, the `AGENTS.md` block, `CLAUDE.md`, the `.gitignore` entry, the hook in the git folder, a new `CHANGELOG.md` with the baseline line (brownfield); and the doc fates, history fates, and line fixes that the user approved. Why: an existing project has its own conventions, and the user approved only these files.
- `AGENTS.md`: replace the text between `<!-- specstral:start -->` and `<!-- specstral:end -->` with the template block, or append the block when it is missing. Create the file when it does not exist. Never change text outside the markers, except an approved doc-fate link fix or line fix. Why: the rest of the file belongs to the user.
- `CLAUDE.md` contains the line `@AGENTS.md`; add it when it is missing. `.gitignore` contains `.specstral/.local/`. Why: the host reads `CLAUDE.md`, and `.local/` holds per-machine counters.
- Install the hook and protect the branch by `setup-host.md`. Why: these backstops work also outside agent sessions.
- Gate 2 comes before the commit, and the commit, the push or merge, and the protection come after it, by `${CLAUDE_PLUGIN_ROOT}/references/setup-host.md` `## Gate 2` (a contract). The commit is `chore: set up specstral`, with only the files that setup wrote and the approved doc fates and line fixes. Why: the push and the merge change the user's remote, and the user answers once.

Claude Code: the ask tool is `AskUserQuestion`. In an ask-tool batch, the items go in the question text, one per line; the recommended option comes first, with `(Recommended)` at the end of its label.

## Output

- `.specstral/config.yaml`, in the form of its template, with its comments: they explain each key.
- `AGENTS.md` with the managed block, `CLAUDE.md`, `.gitignore`.
- Brownfield: `constitution.md` and `testing.md`, and the other project files that the facts support.
- Brownfield with old docs: the approved fates, and the commit body lines of the deleted docs.
- Brownfield: `CHANGELOG.md` with the approved history fates, or the baseline line.
- The approved line fixes.
- The hook, branch protection, or a manual-action row in `.specstral/roadmap.md` for each one that setup could not do (`setup-host.md`).

## Done when

- The close routine is done.
- `config.yaml`, the `AGENTS.md` block, `CLAUDE.md`, and the `.gitignore` entry exist, and `specstral check` reports no errors.
- Brownfield: `constitution.md` names the check commands, `testing.md` names the test commands and paths, and `version_files` lists each file that holds the version.
- The `Done when` items of `setup-host.md` are true.
- The `Done when` items of `setup-docs.md` are true.
- No file outside the Specstral files changed, except by an approved doc fate or line fix.
- The setup commit is on the default branch, or merged from `specstral-setup`; the push, the merge, and the protection ran only after the gate-2 yes, and each one that did not run is a manual action or a summary step.
- The summary names the source of the code facts above the size limit (the `explorer` agents, the measured size, and each agent that failed), the version scheme, each doc with its fate, the release history with its fate (or the baseline line), the line fixes, each agent file that setup did not check with its reason, the hook result, branch protection, the manual actions, and the next command: `/specstral:plan`, after the PR merge when it is still open.

## Stop and ask when

- Node 24 or git is missing, or `gh` is missing or logged out with a GitHub remote.
- The current branch is not the default branch.
- The user's answer contradicts a fact from the code: show both, and let the user choose.
