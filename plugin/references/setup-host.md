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
- A rerun removes each `- setup:` row whose action is now done: the hook is installed (and the manager's `commit-msg` config calls `specstral-commit-msg`), `aic` is on the PATH and `.devcontainer/` exists, the default branch is protected, the setup commit is on the remote default branch, or the container runs with the plugin installed. Why: a done row makes the user do the work twice.
- Sandbox: record the user's answer as `sandbox: aicontainer`, `custom`, or `none`. Propose `custom` when `.devcontainer/` exists. Why: `config.yaml` is the record of the choice.
  - `none`: warn the user that bypass mode needs a sandbox, because Specstral is not one. Why: in bypass mode every command runs on the host without a question.
  - `aicontainer`, with `aic` on the PATH and no `.devcontainer/`: run `aic init --with claude-code --shell zsh`, and put `.devcontainer/` in the setup commit. When `aic init` fails or waits for input, stop it, and add a manual action with the command. Without `aic`: a manual action to install aicontainer and rerun setup. With `.devcontainer/`: never run `aic init` over it. Why: the user reviews the container files in the setup commit; an existing container setup belongs to the user.
  - `aicontainer`: the container start and the plugin install run at gate 2 of `setup`, on the yes: `aic up </dev/null`, then the container steps (below), each through `aic run`. `<source>` is the Specstral marketplace source on the host. A step that fails or waits for input: stop it, and give it in the summary. With a GitHub remote, then run `aic run gh auth status`: when the container's `gh` is logged out or its token has no `workflow` scope, the summary gives the step in the container (`gh auth login`, or `gh auth refresh -h github.com -s workflow`). Why: the container has its own `gh` login, and a push of a CI workflow needs that scope. The summary gives the steps that stay with the user: `aic shell`, or the editor's dev-container command (VS Code: Dev Containers: Reopen in Container), then Claude Code in the container. Why: each project container has its own Claude Code home, and `aic shell` is interactive.
  - When the host source is a local folder: skip the container steps at gate 2. The summary first gives the steps that move the host to its git source (`owner/repo` or an `https://` URL, from the folder's remote), then gives the container steps. Why: aicontainer copies the host's marketplace entries into the container, and the container cannot see a host folder, so the add fails there.
  - Claude Code: the host lists the source with `claude plugin marketplace list`; the host move is `claude plugin marketplace remove specstral`, `claude plugin marketplace add <git source>`, and `claude plugin install specstral@specstral`; the container steps are `aic run claude plugin marketplace add <source>` and `aic run claude plugin install specstral@specstral`.
- Branch protection, only when the remote is on GitHub and the user said yes, at gate 2 after the push: set it with `gh api -X PUT repos/<owner>/<repo>/branches/<default branch>/protection --input -`, with this JSON payload on stdin: `{"required_status_checks": null, "enforce_admins": true, "required_pull_request_reviews": {"required_approving_review_count": 0}, "restrictions": null, "allow_force_pushes": false, "allow_deletions": false}`. When the push was declined, add a manual action with the rule to the setup commit. When GitHub refuses it (for example a private repo on a free plan), continue: add the manual action with the rule and the reason in a second commit on the default branch, and push it under the same yes. Why: the agent uses the user's GitHub login, so only a rule that includes admins stops it; a solo user cannot approve their own PR, and CI may not exist yet.
- When the default branch is protected (before setup, or by it; `gh api repos/<owner>/<repo>/branches/<default branch> --jq .protected`): commit on a `specstral-setup` branch from the default branch. At gate 2, on the yes: push that branch, open a PR to the default branch, merge it with a merge commit (`gh pr merge --merge`), and update the local default branch (`git switch <default branch>`, `git pull --ff-only`). Without a yes, the commit stays on `specstral-setup`, and the summary gives the steps. Why: a protected branch refuses a direct push, and the merge waits for the user's yes.

## Gate 2

Before the commit, ask one question with the list of the actions after the commit, each with its exact command, and one confirmation (the user can also edit the list): with a remote, the push of the default branch, or on a protected default branch the push of `specstral-setup`, its PR, the PR merge, and the local update; with `aicontainer`, `aic up` and the container steps; with a yes to protection, the protection. Each declined action is a manual action in `roadmap.md`. When the list is empty (no remote, and no container to start), ask nothing and commit. Why: the push, the merge, and the container change the user's remote and machine, and the user answers once.

Then, in this order:

1. The setup commit, on the default branch; on `specstral-setup` when the default branch is protected (above).
2. The push, or the PR and its merge (above).
3. The container start and the container steps (above).
4. Branch protection (above).

Run only what the user said yes to. Why: GitHub protects only a branch that it has, and after the protection a direct push is refused.

## Done when

- The hook is installed with mode 755, or `roadmap.md` has the manual action for it.
- With a hook manager: `roadmap.md` has the row with the exact line, and no file of the manager changed.
- `config.yaml` has the `sandbox` value. With `none`, the user saw the warning. With `aicontainer`, `.devcontainer/` is in the setup commit or a manual action names the missing step; after the gate-2 yes, the container runs with the plugin installed, or the summary gives the step that failed; the summary has the steps that stay with the user.
- With a yes to protection: the default branch is protected, or `roadmap.md` has the manual action with the reason. A setup commit on `specstral-setup` is merged after the gate-2 yes, else its PR is open.
