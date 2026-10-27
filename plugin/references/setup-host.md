# Setup host rules

The rules of `setup` for the parts outside the project files: the `commit-msg` hook. `<plugin root>` is the folder that holds this `references/` folder.

## Goal

Every commit message is checked on the host, also outside agent sessions, without a change to a tool that the user owns.

## Invariants

- The hook is a self-contained script outside the worktree: `<plugin root>/templates/commit-msg`, copied with mode 755. Why: hook files in the worktree are agent-writable code that runs on the host.
- No hook manager (`core.hooksPath` is not set, and the `commit-msg` file in the folder that `git rev-parse --git-path hooks` names is missing or is a Specstral hook): copy the script to that file. A Specstral hook contains `src/hooks/commit-msg.ts`. Why: git runs it with no other setup.
- A hook manager (`core.hooksPath` is set, or that `commit-msg` file exists and is not a Specstral hook): copy the script to `<git common dir>/hooks/specstral-commit-msg` (`git rev-parse --git-common-dir`). Then add a manual action with the exact line that the manager's `commit-msg` config must run, in the manager's syntax, for example `- setup: Add this line to .husky/commit-msg: "$(git rev-parse --git-common-dir)/hooks/specstral-commit-msg" "$1"`. Never edit, create, or chain the manager's config or hook files. Why: that config belongs to the user and its tool.
- When the write is refused (the host denies it, or `.git/` is read-only): continue, and add a manual action, for example `- setup: On the host, rerun /specstral:setup to install the commit-msg hook.` With a hook manager, the row also names `specstral-commit-msg` and the manager's file. No absolute paths in a row. Why: the hook is a backstop, and the other files do not depend on it; a plugin path holds the user's home folder and changes at each plugin update.
- A rerun copies the script again, so a plugin update reaches the hook. Why: an old hook checks old rules.

## Done when

- The hook is installed with mode 755, or `roadmap.md` has the manual action for it.
- With a hook manager: `roadmap.md` has the row with the exact line, and no file of the manager changed.
