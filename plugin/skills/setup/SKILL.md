---
name: setup
description: Set up Specstral in this project (config, AGENTS.md block, commit-msg hook). Run once per project; rerun to reconfigure.
disable-model-invocation: true
---

# Setup

## Goal

Configure Specstral for a new or an existing project, so that every later command and every agent session finds the same settings and rules, and the host has its backstops. The readers are the next commands (through `.specstral/config.yaml` and, in an existing project, `constitution.md` and `testing.md`), every agent session (through the `AGENTS.md` block), git (through the `commit-msg` hook), and GitHub (through branch protection). The user answers one interview message (and in an existing project with old docs, one doc-fate question) and then runs `/specstral:plan`.

Good looks like: in an existing project, the facts come from the code and the docs, and the user only confirms them; each old doc gets one owner or leaves; nothing else outside the Specstral files changes. Failure modes to avoid: a question that the code already answers; an edit to the user's own config, hooks, or version; a project file with guessed facts; a doc deleted or changed before the yes; a moved fact that also stays in its old doc.

## Read first

- `${CLAUDE_PLUGIN_ROOT}/references/start.md`, and run it.
- `${CLAUDE_PLUGIN_ROOT}/references/close.md`
- `${CLAUDE_PLUGIN_ROOT}/references/setup-host.md`: the hook, the sandbox, and branch protection.
- `${CLAUDE_PLUGIN_ROOT}/templates/config.yaml`
- `${CLAUDE_PLUGIN_ROOT}/templates/agents-block.md`
- In an existing project, before you create a project file, its template: `${CLAUDE_PLUGIN_ROOT}/templates/<file>.md` (`constitution`, `testing`, `vision`, `architecture`, `glossary`).
- In an existing project with old docs: `${CLAUDE_PLUGIN_ROOT}/templates/research.md` and `${CLAUDE_PLUGIN_ROOT}/templates/architecture-area.md`.

## Invariants

- Setup runs on the host. When `DEVCONTAINER` is set, stop and tell the user to run it on the host. Why: a container cannot set up its own sandbox, and `.git/hooks` is read-only inside it.
- Check the prerequisites first: Node 24 or later, and git; `gh`, logged in, when the remote is on GitHub. When one is missing, stop and tell the user what to install. Why: the CLI and the hook need Node and git, and branch protection and PRs need `gh`.
- The project is brownfield when it has files other than `.git/`, `.specstral/`, `.claude/`, `AGENTS.md`, `CLAUDE.md`, `README*`, `LICENSE*`, and `.gitignore`; else it is greenfield. Why: an existing project has facts in its code that setup must use.
- When `.specstral/config.yaml` exists, this is a rerun: show the current values, ask what to change, and change only that. Ask also for each value that this setup asks and the config lacks (for example `sandbox`). Rewrite the `AGENTS.md` block, reinstall the Specstral hook, and run the doc fates (below) in any case. Why: a rerun repairs, it does not reset the user's choices.
- When the folder is not a git repo, run `git init -b main`. In an existing repo, the default branch is the remote's default branch (`git symbolic-ref --short refs/remotes/origin/HEAD`, without the `origin/` part), else the current branch. When the current branch is not the default branch, stop and ask. Why: Specstral needs git for IDs, branches, and the hook, and setup commits on the default branch.
- Brownfield facts come from the code and the docs first: the stack, the test, lint, and type-check commands, the test paths, the current version and each file that holds it, the default branch, the hook manager (`core.hooksPath`, or a `commit-msg` hook that is not Specstral's), and a test suite that runs in a pre-commit hook (show it as a risk: the AC-test commit is red by design, so `plan` proposes a guard milestone that moves it). Why: questions cost the user's attention.
- The interview is one message (batch 1); the doc-fate question (below) is batch 2. Brownfield: first the facts found, each with its source file, then the questions. The questions, each with its choices and what each one does, the recommended choice first with its why clause (a fact with its source, or `judgment: <reason>`):
  - Brownfield only: confirm or correct the facts.
  - The version scheme: `semver` (default): tagged releases, from the current version or from 0.1.0; `none`: for deploy-only projects, with dated changelog headings and no tags.
  - The sandbox for bypass mode: `aicontainer` (setup creates the container files), `custom` (the user's own sandbox), or `none`.
  - Only when the remote is on GitHub: protect the default branch (yes or no), with the rules of `setup-host.md`.
  Do not ask for other values. Why: one batch costs the least attention, and the defaults fit.
- Write `config.yaml` from its template: `default_branch`, `default_rigor: lean`, the chosen `version_scheme`, `version_files` (brownfield with a version: each file that holds it), `sandbox`, `kept_docs` (brownfield: each committed doc that stays), and the `agents` start values.
- Never change the project version or a file in `version_files`. Why: the existing version is the start version, and `release` is the writer of these files.
- Brownfield: write `constitution.md` (the Definition of Done with the exact check commands; non-negotiables and sensitive paths only when the docs state them) and `testing.md` (at least the test levels, the commands, and the test paths), from the confirmed facts. Write `vision.md`, `architecture.md`, and `glossary.md` only when the code and the docs give their facts. Fill each from its template; remove every template comment (also the one at the top of the file) and each empty section. Why: a quick needs the Definition of Done and the test commands before the first initiative is released; `plan` adds the rest.
- Brownfield doc fates (a contract). Why: an old doc that disagrees with `.specstral/` is a contradiction, and the docs belong to the user.
  - The docs: each Markdown or text doc and each design file of the repo, except the Specstral files, `AGENTS.md`, `CLAUDE.md`, `CHANGELOG.md`, `LICENSE*`, and dependency folders. Read each one. On a rerun, only the docs not in `kept_docs`; remove the `kept_docs` paths that no longer exist. A doc that git does not track, or that has uncommitted changes, stays and does not go into `kept_docs`: name it in the question and the summary with that reason. Why: no commit holds its current text.
  - The fates. User doc (README, guides): stays; `build` keeps it true. Research with lasting value: an R file from `specstral new R <slug>`, with `date:` the date of the doc's last commit, and `git show <commit>:<path>` in its sources; the doc is deleted. Facts that are still true: into the `.specstral/` files (an area file for a long topic); the doc is deleted. Record (an old plan or log): stays with the top line `Record of <date>. Not current.` (the date of its last commit), or is deleted. Design files: stay; a `roadmap.md` backlog row names them as the input of the first design milestone.
  - No fate keeps a second copy of a fact; a claim that the code refutes goes nowhere. Copy no ID of the Specstral form (`M-012`) into `.specstral/`. Why: copies drift apart, and `check` reads such an ID as a reference.
  - Batch 2, after the batch-1 answers: one question with one line per doc, `<path>: <fate> — <why>`, and for each doc to delete, each link to it in the other files (also `CLAUDE.md` and `AGENTS.md` outside the block), with its fix: removed, or pointed to the R file. A folder of like docs can share one line. Options: "Apply the proposed fates" (recommended) and "Keep every doc as it is"; the user changes a fate through "Other". When each doc stays as it is (user docs and design files only), ask nothing, and list them in the summary. Why: "still true" depends on the confirmed facts.
  - Change or delete a doc only after the yes, as the answer says. Why: the docs belong to the user.
  - The setup commit holds the fates: `git rm` of each deleted doc, the fixed links, and one body line per deleted doc: `git show <commit>:<path>`, with the 7-character hash of the last commit that holds it, on its own line (the hook passes a long pointer line, never a wrapped one). `kept_docs` lists each other doc that stays. Why: git keeps the old text, and a rerun does not ask again about a kept doc.
- Change only the Specstral files: `.specstral/`, the `AGENTS.md` block, `CLAUDE.md`, the `.gitignore` entry, the hook in the git folder, and `.devcontainer/` from `aic init`; and the doc fates that the user approved. Why: an existing project has its own conventions, and the user approved only these files.
- `AGENTS.md`: replace the text between `<!-- specstral:start -->` and `<!-- specstral:end -->` with the template block, or append the block when it is missing. Create the file when it does not exist. Never change text outside the markers, except an approved link fix of the doc fates. Why: the rest of the file belongs to the user.
- `CLAUDE.md` contains the line `@AGENTS.md`; add it when it is missing. `.gitignore` contains `.specstral/.local/`. Why: the host reads `CLAUDE.md`, and `.local/` holds per-machine counters.
- Install the hook, set up the sandbox, and protect the branch by `setup-host.md`. Why: these backstops work also outside agent sessions.
- Gate 2 comes before the commit, and the commit, the push or merge, the container, and the protection come after it, by `${CLAUDE_PLUGIN_ROOT}/references/setup-host.md` `## Gate 2` (a contract). The commit is `chore: set up specstral`, with only the files that setup wrote and the approved doc fates. Why: the push, the merge, and the container change the user's remote and machine, and the user answers once.

## Output

- `.specstral/config.yaml`, for example in an existing project:

  ```yaml
  default_branch: main
  default_rigor: lean
  version_scheme: semver
  version_files:
    - package.json
  sandbox: aicontainer
  kept_docs:
    - README.md
  agents:
    lean: opus medium
    strict: opus medium
    strict_deep: opus high
    mechanical: sonnet medium
  ```

  Keep the comments of the `config.yaml` template: they explain each key.
- `AGENTS.md` with the managed block, `CLAUDE.md`, `.gitignore`.
- Brownfield: `constitution.md` and `testing.md`, and the other project files that the facts support.
- Brownfield with old docs: the approved fates, and the commit body lines of the deleted docs.
- The hook, `.devcontainer/` with `aicontainer`, branch protection, or a manual-action row in `.specstral/roadmap.md` for each one that setup could not do (`setup-host.md`).

## Done when

- The close routine is done.
- `config.yaml`, the `AGENTS.md` block, `CLAUDE.md`, and the `.gitignore` entry exist, and `specstral check` reports no errors.
- Brownfield: `constitution.md` names the check commands, `testing.md` names the test commands and paths, and `version_files` lists each file that holds the version.
- The `Done when` items of `setup-host.md` are true.
- Brownfield: each doc that setup read has its approved fate, is in `kept_docs`, or is named in the summary as uncommitted; each deleted doc is gone, its true facts live only in `.specstral/`, and no link points to it.
- No file outside the Specstral files changed, except by an approved doc fate.
- The setup commit is on the default branch, or merged from `specstral-setup`; the push, the merge, the container, and the protection ran only after the gate-2 yes, and each one that did not run is a manual action or a summary step.
- The summary names the version scheme, each doc with its fate, the sandbox (with `none`: the bypass-mode warning; with `aicontainer`: what gate 2 ran, and the steps that stay with the user), the hook result, branch protection, the manual actions, and the next command: `/specstral:plan` (in the container with `aicontainer`), after the PR merge when it is still open.

## Stop and ask when

- Node 24 or git is missing, or `gh` is missing or logged out with a GitHub remote.
- Setup runs inside a container.
- The current branch is not the default branch.
- The user's answer contradicts a fact from the code: show both, and let the user choose.
