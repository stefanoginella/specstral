# Setup host rules

The rules of `setup` for the parts outside the project files: the `commit-msg` hook, the sandbox, and branch protection. `<plugin root>` is the folder that holds this `references/` folder.

## Goal

Every commit message is checked on the host, also outside agent sessions, without a change to a tool that the user owns. Bypass mode runs only inside a sandbox, and the default branch refuses a direct or forced push, also from the agent.

## Invariants

- The hook is a self-contained script outside the worktree: `<plugin root>/templates/commit-msg`, copied with mode 755. Why: hook files in the worktree are agent-writable code that runs on the host.
- No hook manager (`core.hooksPath` is not set, and the `commit-msg` file in the folder that `git rev-parse --git-path hooks` names is missing or is a Specstral hook): copy the script to that file. A Specstral hook contains `src/hooks/commit-msg.ts`. Why: git runs it with no other setup.
- A hook manager (`core.hooksPath` is set, or that `commit-msg` file exists and is not a Specstral hook): copy the script to `<git common dir>/hooks/specstral-commit-msg` (`git rev-parse --git-common-dir`). Then add a manual action with the exact line that the manager's `commit-msg` config must run, in the manager's syntax, for example `- setup: Add this line to .husky/commit-msg: "$(git rev-parse --git-common-dir)/hooks/specstral-commit-msg" "$1"`. Never edit, create, or chain the manager's config or hook files. Why: that config belongs to the user and its tool.
- When the write is refused (the host denies it, or `.git/` is read-only): continue, and add a manual action, for example `- setup: On the host, rerun /specstral:setup to install the commit-msg hook.` With a hook manager, the row also holds the line for the manager's file. No absolute paths in a row. Why: the hook is a backstop, and the other files do not depend on it; a plugin path holds the user's home folder and changes at each plugin update.
- A rerun copies the script again, so a plugin update reaches the hook. Why: an old hook checks old rules.
- A rerun removes each `- setup:` row whose action is now done: the hook is installed (and the manager's `commit-msg` config calls `specstral-commit-msg`), `aic` is on the PATH and `.devcontainer/` exists, or the default branch is protected. Why: a done row makes the user do the work twice.
- Sandbox: record the user's answer as `sandbox: aicontainer`, `custom`, or `none`. Propose `custom` when `.devcontainer/` exists. Why: `config.yaml` is the record of the choice.
  - `none`: warn the user that bypass mode needs a sandbox, because Specstral is not one. Why: in bypass mode every command runs on the host without a question.
  - `aicontainer`, with `aic` on the PATH and no `.devcontainer/`: run `aic init --with claude-code --shell zsh`, and put `.devcontainer/` in the setup commit. When `aic init` fails or waits for input, stop it, and add a manual action with the command. Without `aic`: a manual action to install aicontainer and rerun setup. With `.devcontainer/`: never run `aic init` over it. Why: the user reviews the container files in the setup commit; an existing container setup belongs to the user.
  - `aicontainer`: the summary gives the steps to do once per project, before the next command: `aic up`; `aic shell`; inside the container, add the Specstral marketplace from `<source>` and install the plugin. `<source>` is the Specstral marketplace source on the host. Why: each project container has its own Claude Code home, and no later command can see these steps done.
  - When the host source is a local folder: the first step, before `aic up`, moves the host to its git source (`owner/repo` or an `https://` URL, from the folder's remote). Why: aicontainer copies the host's marketplace entries into the container, and the container cannot see a host folder, so the add fails there.
  - Claude Code: the host lists the source with `claude plugin marketplace list`; the host move is `claude plugin marketplace remove specstral`, `claude plugin marketplace add <git source>`, and `claude plugin install specstral@specstral`; the container steps are `claude plugin marketplace add <source>` and `claude plugin install specstral@specstral`.
- Branch protection, only when the remote is on GitHub and the user said yes: set it with `gh api -X PUT repos/<owner>/<repo>/branches/<default branch>/protection --input -`, with this JSON payload on stdin: `{"required_status_checks": null, "enforce_admins": true, "required_pull_request_reviews": {"required_approving_review_count": 0}, "restrictions": null, "allow_force_pushes": false, "allow_deletions": false}`. When GitHub refuses it (for example a private repo on a free plan, or a branch that is not pushed yet), continue, and add a manual action with the rule and the reason. Why: the agent uses the user's GitHub login, so only a rule that includes admins stops it; a solo user cannot approve their own PR, and CI may not exist yet.
- When the default branch is protected (before setup, or by it; `gh api repos/<owner>/<repo>/branches/<default branch> --jq .protected`): commit on a `specstral-setup` branch from the default branch, push that branch, and open a PR to the default branch. Never merge it: the merge is the user's. Why: a protected branch refuses a direct push.

## Done when

- The hook is installed with mode 755, or `roadmap.md` has the manual action for it.
- With a hook manager: `roadmap.md` has the row with the exact line, and no file of the manager changed.
- `config.yaml` has the `sandbox` value. With `none`, the user saw the warning. With `aicontainer`, `.devcontainer/` is in the setup commit or a manual action names the missing step, and the summary has the container steps.
- With a yes to protection: the default branch is protected, or `roadmap.md` has the manual action with the reason. A protected default branch has the setup commit on `specstral-setup` and an open PR.
