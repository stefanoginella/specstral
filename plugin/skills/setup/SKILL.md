---
name: setup
description: Set up Specstral in this project (config, AGENTS.md block, commit-msg hook). Run once per project; rerun to reconfigure or repair, or with settings text to change only what it names. Usage: /specstral:setup [settings]
disable-model-invocation: true
---

# Setup

## Goal

Configure Specstral for a new or existing project, so that every later command and every agent session finds the same settings and rules, and the host has its backstops. The readers are the next commands (`.specstral/config.yaml` and, in an existing project, `constitution.md` and `testing.md`), every agent session (the `AGENTS.md` block), git (the `commit-msg` hook), and GitHub (branch protection). The user answers one interview message (and, when old docs, the release history, agent-file lines, or a missing config value need an answer, one batch-2 question) and then runs `/specstral:plan`.

Good looks like: in an existing project, the facts come from the code and the docs, and the user only confirms them; each old doc gets one owner or leaves; the old release history gets one home in `CHANGELOG.md`; nothing else outside the Specstral files changes. Failure modes to avoid: a question that the code already answers; an edit to the user's own config, hooks, or version; a project file with guessed facts; a doc or a line deleted or changed before the yes; a moved fact that also stays in its old doc; a rule in `AGENTS.md` or `CLAUDE.md` that repeats or contradicts `.specstral/`.

## Read first

- Read each file of this list in its own call, never several in one `cat`.
- `${CLAUDE_PLUGIN_ROOT}/references/start.md`, and run it.
- `${CLAUDE_PLUGIN_ROOT}/references/close.md`
- `${CLAUDE_PLUGIN_ROOT}/references/setup-host.md`: the hook and branch protection.
- `${CLAUDE_PLUGIN_ROOT}/references/setup-docs.md`: the doc fates, the release history, the line fixes, and batch 2.
- In an existing project: `${CLAUDE_PLUGIN_ROOT}/references/setup-facts.md`: the facts, and the code facts of a big repo.
- `${CLAUDE_PLUGIN_ROOT}/templates/config.yaml`
- `${CLAUDE_PLUGIN_ROOT}/templates/agents-block.md`
- In an existing project, each template before you create a file from it: `${CLAUDE_PLUGIN_ROOT}/templates/<file>.md` (`constitution`, `testing`, `vision`, `architecture`, `glossary`, `changelog`; with old docs, `research` and `architecture-area`).
- Above the size limit (`setup-facts.md`): `${CLAUDE_PLUGIN_ROOT}/references/agents.md`.
- With a folder at the root (depth 1, not a dependency folder) that holds its own `.git`, a `workspace:` key line (not a comment) in `config.yaml`, or settings text that names the workspace: `${CLAUDE_PLUGIN_ROOT}/references/setup-workspace.md`.

## Invariants

- Until you have read `start.md`: no read tool and no command on a secret file (a `.env*` file, a key or credential file), also not to list its names; its `- Secrets:` line then holds the rule and the one names command. Why: a first run has no `AGENTS.md` block yet, and you explore the project while you still load the references.
- Check the prerequisites first: Node 24 or later, and git; `gh`, logged in, when the remote is on GitHub. When one is missing, stop and tell the user what to install. Why: the CLI and the hook need Node and git, and branch protection and PRs need `gh`.
- The project is brownfield when it has files other than `.git/`, `.specstral/`, `.claude/`, `AGENTS.md`, `CLAUDE.md`, `README*`, `LICENSE*`, and `.gitignore`; else it is greenfield. Why: an existing project has facts in its code that setup must use.
- The argument: text that answers a batch that setup wrote as text with no ask tool (`Answers:` with words, or letters such as `1A 2B`) is the answers of that batch. Else it is settings text, never a focus: a key and value or a plain sentence (`set default_rigor to strict`), for any `config.yaml` value or the branch-protection choice. On a first run, a value that it names clearly answers its batch-1 choice, and batch 1 asks only the rest. Text that is unclear, or that contradicts a fact from the code: ask one question first (your reading of it, or its value next to the fact), and change nothing before the answer. Why: a reconfigure needs no interview, a guessed setting is wrong, and a no-ask rerun carries the answers of its batch.
- When `.specstral/config.yaml` exists, this is a rerun. With settings text, change only what it names and ask no batch-1 question (except by `setup-workspace.md`); else show the current values in batch 1 (`default_rigor` and `agents` only in their one item), ask what to change, and change only that. The repairs always run, and ask only when they find something: write the `AGENTS.md` block by its rule below, reinstall the Specstral hook, write the comments of the `config.yaml` template into the file with each value kept, run the doc fates and the line fixes, and ask each batch-1 value of `config.yaml` that the config lacks (never the branch-protection choice): with settings text in batch 2 (`setup-docs.md`), else in batch 1. Why: a rerun repairs, it does not reset the user's choices.
- When the folder is not a git repo, run `git init -b main`. In an existing repo, the default branch is the remote's default branch (`git symbolic-ref --short refs/remotes/origin/HEAD`, without the `origin/` part), else the current branch. When the current branch is not the default branch, stop and ask. Why: Specstral needs git for IDs, branches, and the hook, and setup commits on the default branch.
- Brownfield facts, and the code facts of a big repo: `${CLAUDE_PLUGIN_ROOT}/references/setup-facts.md` (a contract). Why: questions cost the user's attention, and in a big repo the code fills your context before the interview.
- The interview is batch 1; the question of `setup-docs.md` is batch 2. Each batch is one ask-tool call or one text batch, by the long-question rule of `start.md`: brownfield batch 1 goes as text (its fact list is long, `setup-facts.md`), greenfield batch 1 in one ask-tool call. With no ask tool, write each batch as text with the same questions, choices, and one item per line, end the turn, and commit nothing before the answers. The questions, each with its choices and what each one does, the recommended choice first with its why clause (a fact with its source, or `judgment: <reason>`):
  - Brownfield only: confirm or correct the facts.
  - The version scheme: `semver` (default): tagged releases, from the current version or from 0.1.0; `none`: for deploy-only projects, with dated changelog headings and no tags.
  - Only when the remote is on GitHub: protect the default branch (yes or no), with the rules of `setup-host.md`.
  - Optional, one item: the defaulted settings, `default_rigor` and each `agents` role with its value (on a rerun the current one, else the one you will write), with two choices: keep them (recommended; no answer keeps them too), or change one by a free-text reply in this batch, read as settings text (above). Also name the later form, a rerun: `/specstral:setup set default_rigor to strict`.
  Do not ask for other values. Why: one batch costs the least attention, the defaults fit, and a setting that the user never sees cannot be changed.
- Write `config.yaml` from its template: `default_branch`, `default_rigor: lean`, the chosen `version_scheme`, `version_files` (brownfield with a version: each file that holds it), `kept_docs` (brownfield: each committed doc that stays, and each kept or renamed history file), and the `agents` start values; a value that settings text names wins.
- Never change the project version or a file in `version_files`. Why: the existing version is the start version, and `release` writes these files.
- Brownfield: write `constitution.md` (the Definition of Done with the exact check commands; non-negotiables and sensitive paths only when the docs state them) and `testing.md` (at least the test levels, the commands, and the test paths), from the confirmed facts. Write `vision.md`, `architecture.md`, and `glossary.md` only when the code and the docs give their facts. Fill each from its template; remove each template comment (the top one too) and each empty section. Why: a quick needs the Definition of Done and the test commands before the first initiative is released; `plan` adds the rest.
- The doc fates and the release history (brownfield), the line fixes (each run), and batch 2: `${CLAUDE_PLUGIN_ROOT}/references/setup-docs.md` (a contract). Why: each fact and each rule needs one home, and the docs and agent files belong to the user.
- Change only the Specstral files: `.specstral/`, the `AGENTS.md` block, `CLAUDE.md`, the `.gitignore` entry, the hook in the git folder, a new `CHANGELOG.md` with the baseline line (brownfield); and the doc fates, history fates, and line fixes that the user approved. Why: an existing project has its own conventions, and the user approved only these files.
- `AGENTS.md`: replace the text between `<!-- specstral:start -->` and `<!-- specstral:end -->` with the template block, or append the block when it is missing. Keep a block whose `<!-- specstral:block <n> -->` line is above the template's, and the summary says to update the plugin. Create the file when missing. Never change text outside the markers, except an approved doc-fate link fix or line fix. Why: the rest of the file belongs to the user, and an older plugin must not write its block back.
- `CLAUDE.md` contains the line `@AGENTS.md`; add it when missing. `.gitignore` contains `.specstral/.local/`. Why: the host reads `CLAUDE.md`, and `.local/` holds per-machine counters.
- Install the hook and protect the branch by `setup-host.md`. Why: these backstops work also outside agent sessions.
- Gate 2 comes before the commit, and the commit, the push or merge, and the protection come after it, by `${CLAUDE_PLUGIN_ROOT}/references/setup-host.md` `## Gate 2` (a contract). The commit is `chore: set up specstral`, with only the files that setup wrote and the approved doc fates and line fixes. Why: the push and the merge change the user's remote, and the user answers once.

Claude Code: the ask tool is `AskUserQuestion`. In an ask-tool batch, the items go in the question text, one per line; the recommended option comes first, with `(Recommended)` at the end of its label. A free-text reply is the `Other` answer.

## Output

- `.specstral/config.yaml`, from its template, with its comments: they explain each key.
- `AGENTS.md` with the managed block, `CLAUDE.md`, `.gitignore`.
- Brownfield: `constitution.md` and `testing.md`, the other project files that the facts support, and `CHANGELOG.md` with the approved history fates or the baseline line.
- Brownfield with old docs: the approved fates and the commit body lines of the deleted docs.
- The approved line fixes.
- The hook, branch protection, or a manual-action row in `.specstral/roadmap.md` for each one that setup could not do (`setup-host.md`).

## Done when

- The close routine is done.
- `config.yaml`, the `AGENTS.md` block, `CLAUDE.md`, and the `.gitignore` entry exist, and `specstral check` reports no errors, except the `workspace` error of a refused client `git init`.
- Brownfield: `constitution.md` names the check commands, `testing.md` the test commands and paths, and `version_files` lists each file that holds the version.
- The `Done when` items of each `setup-*.md` reference that you read are true.
- No file outside the Specstral files changed, except by an approved doc fate or line fix.
- The setup commit is on the default branch, or merged from `specstral-setup`; the push, the merge, and the protection ran only after the gate-2 yes, and each one that did not run is a manual action or a summary step.
- The summary names the source of the code facts above the size limit (the `explorer` agents, the measured size, and each agent that failed), the version scheme, each setting that settings text changed (old → new), each doc with its fate, the release history with its fate (or the `CHANGELOG.md` baseline line), the line fixes, each agent file that setup did not check with its reason, the hook result, branch protection, the manual actions, and the next command: `/specstral:plan`, after the PR merge when it is still open. Brownfield, or a workspace client repo with code: one line names `/specstral:review --baseline` as an optional step before `/specstral:plan`, and that its budget question comes before any lens or verifier agent, after two map agents; `Next:` stays `/specstral:plan`.

## Stop and ask when

- Node 24 or git is missing, or `gh` is missing or logged out with a GitHub remote.
- The current branch is not the default branch.
- The user's answer contradicts a fact from the code: show both, and let the user choose.
