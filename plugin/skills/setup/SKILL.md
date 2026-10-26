---
name: setup
description: Set up Specstral in this project (config, AGENTS.md block, commit-msg hook). Run once per project; rerun to reconfigure.
disable-model-invocation: true
---

# Setup

## Goal

Configure Specstral for a new project, so that every later command and every agent session finds the same settings and rules. The readers are the next commands (through `.specstral/config.yaml`), every agent session (through the `AGENTS.md` block), and git (through the `commit-msg` hook). The user answers one short interview and then runs `/specstral:plan`.

This version sets up greenfield projects: a folder without code.

## Read first

- `${CLAUDE_PLUGIN_ROOT}/references/start.md`, and run it.
- `${CLAUDE_PLUGIN_ROOT}/references/close.md`
- `${CLAUDE_PLUGIN_ROOT}/templates/config.yaml`
- `${CLAUDE_PLUGIN_ROOT}/templates/agents-block.md`

## Invariants

- Check the prerequisites first: Node 24 or later, and git. When one is missing, stop and tell the user what to install. Why: the CLI and the hook need both.
- Set up only a folder without code. Files that do not count as code: `.git/`, `.specstral/`, `.claude/`, `AGENTS.md`, `CLAUDE.md`, `README*`, `LICENSE*`, `.gitignore`. When other files exist and `.specstral/config.yaml` does not, stop and tell the user that setup for existing code comes in a later Specstral version. Why: an existing project needs facts from its code first.
- When `.specstral/config.yaml` exists, this is a rerun: show the current values, ask what to change, and change only that. Rewrite the `AGENTS.md` block and reinstall the Specstral hook in any case. Why: a rerun repairs, it does not reset the user's choices.
- When the folder is not a git repo, run `git init -b main`. In an existing repo, the default branch is the current branch. Why: Specstral needs git for IDs, branches, and the hook.
- Ask one question, in one message: the version scheme. `semver` (default): tagged releases that start at 0.1.0. `none`: for deploy-only projects, with dated changelog headings and no tags. Do not ask for other values. Why: the defaults fit a new project, and each question costs the user's attention.
- Write `config.yaml` from its template: `default_branch`, `default_rigor: lean`, the chosen `version_scheme`, and the `agents` start values. No other keys. Why: a key that the user never chose is a fake record of a choice.
- `AGENTS.md`: replace the text between `<!-- specstral:start -->` and `<!-- specstral:end -->` with the template block, or append the block when it is missing. Create the file when it does not exist. Never change text outside the markers. Why: the rest of the file belongs to the user.
- `CLAUDE.md` contains the line `@AGENTS.md`; add it when it is missing. `.gitignore` contains `.specstral/.local/`. Why: the host reads `CLAUDE.md`, and `.local/` holds per-machine counters.
- Install the hook: copy `${CLAUDE_PLUGIN_ROOT}/templates/commit-msg` to the hooks folder that `git rev-parse --git-path hooks` names, with mode 755. Why: the hook checks every commit message, also outside agent sessions; a self-contained script outside the worktree cannot be changed by an agent.
  - When `core.hooksPath` is set, or a `commit-msg` hook exists that is not a Specstral hook (a Specstral hook contains `src/hooks/commit-msg.ts`): stop and ask the user. Do not replace or chain it. Why: the user's hook manager owns that file.
  - When the write is refused (the host denies it, or `.git/` is read-only): continue, and add a manual action, for example `- setup: On the host, rerun /specstral:setup to install the commit-msg hook.` No absolute paths in the row. Why: the hook is a backstop, and the other files do not depend on it; a plugin path holds the user's home folder and changes at each plugin update.
- Commit on the default branch: `chore: set up specstral`, with all the files that setup wrote. Never push. Why: pushing the default branch needs the user's yes.

## Output

- `.specstral/config.yaml`, for example:

  ```yaml
  default_branch: main
  default_rigor: lean
  version_scheme: semver
  agents:
    lean: opus medium
    strict: opus high
    strict_deep: opus xhigh
    mechanical: sonnet medium
  ```

  Keep the template comments.
- `AGENTS.md` with the managed block, `CLAUDE.md`, `.gitignore`.
- The hook in `.git/hooks/commit-msg`, or the manual-action row in `.specstral/roadmap.md`.

## Done when

- The close routine is done.
- `config.yaml`, the `AGENTS.md` block, `CLAUDE.md`, and the `.gitignore` entry exist, and `specstral check` reports no errors.
- The hook is installed with mode 755, or `roadmap.md` has the manual action for it.
- The setup commit is on the default branch, and nothing is pushed.
- The summary names the version scheme, the hook result, and the next command: `/specstral:plan`.

## Stop and ask when

- Node 24 or git is missing.
- The folder has code and no `.specstral/config.yaml`.
- A `commit-msg` hook exists that is not a Specstral hook, or `core.hooksPath` is set.
- A rerun runs on a branch other than the default branch.
