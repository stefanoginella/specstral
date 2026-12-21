# Setup host rules

The rules of `setup` for the parts outside the project files: the `commit-msg` hook and branch protection. `<plugin root>` is the folder that holds this `references/` folder.

## Goal

Every commit message is checked on the host, also outside agent sessions, without a change to a tool that the user owns. The default branch refuses a direct or forced push, also from the agent.

## Invariants

- The hook is a self-contained script outside the worktree: `<plugin root>/templates/commit-msg`, copied with mode 755. Why: hook files in the worktree are agent-writable code that runs on the host.
- No hook manager (`core.hooksPath` is not set, and the `commit-msg` file in the folder that `git rev-parse --git-path hooks` names is missing or is a Specstral hook): copy the script to that file. A Specstral hook contains `src/hooks/commit-msg.ts`. Why: git runs it with no other setup.
- A hook manager (`core.hooksPath` is set, or that `commit-msg` file exists and is not a Specstral hook): copy the script to `<git common dir>/hooks/specstral-commit-msg` (`git rev-parse --git-common-dir`). Then add a manual action with the exact line that the manager's `commit-msg` config must run, in the manager's syntax, for example `- setup: Add this line to .husky/commit-msg: "$(git rev-parse --git-common-dir)/hooks/specstral-commit-msg" "$1"`. Never edit, create, or chain the manager's config or hook files. Why: that config belongs to the user and its tool.
- When the write is refused (the host denies it, or `.git/` is read-only): continue, and add a manual action, for example `- setup: On the host, rerun /specstral:setup to install the commit-msg hook.` With a hook manager, the row also holds the line for the manager's file. No absolute paths in a row. Why: the hook is a backstop, and the other files do not depend on it; a plugin path holds the user's home folder and changes at each plugin update.
- A rerun copies the script again, so a plugin update reaches the hook. Why: an old hook checks old rules.
- A rerun removes each `- setup:` row whose action is now done: the hook is installed (and the manager's `commit-msg` config calls `specstral-commit-msg`), the default branch is protected, or the setup commit is on the remote default branch. Why: a done row makes the user do the work twice.
- Branch protection, only when the remote is on GitHub and the user said yes, at gate 2 after the push: set it with `gh api -X PUT repos/<owner>/<repo>/branches/<default branch>/protection --input -`, with this JSON payload on stdin: `{"required_status_checks": null, "enforce_admins": true, "required_pull_request_reviews": {"required_approving_review_count": 0}, "restrictions": null, "allow_force_pushes": false, "allow_deletions": false}`. When the push was declined, add a manual action with the rule to the setup commit. When GitHub refuses it (for example a private repo on a free plan), continue: add the manual action with the rule and the reason in a second commit on the default branch, and push it under the same yes. Why: the agent uses the user's GitHub login, so only a rule that includes admins stops it; a solo user cannot approve their own PR, and CI may not exist yet.
- When the default branch is protected (before setup, or by it; `gh api repos/<owner>/<repo>/branches/<default branch> --jq .protected`): commit on a `specstral-setup` branch from the default branch. At gate 2, on the yes: push that branch, open a PR to the default branch, merge it with a merge commit (`gh pr merge --merge`), and update the local default branch (`git switch <default branch>`, `git pull --ff-only`). Without a yes, the commit stays on `specstral-setup`, and the summary gives the steps. Why: a protected branch refuses a direct push, and the merge waits for the user's yes.

## Gate 2

Before the commit, ask one question with the list of the actions after the commit, each with its exact command, and one confirmation (the user can also edit the list): with a remote, the push of the default branch, or on a protected default branch the push of `specstral-setup`, its PR, the PR merge, and the local update; with a yes to protection, the protection. Each declined action is a manual action in `roadmap.md`. When the list is empty (no remote), ask nothing and commit. Why: the push and the merge change the user's remote, and the user answers once.

Then, in this order:

1. The setup commit, on the default branch; on `specstral-setup` when the default branch is protected (above).
2. The push, or the PR and its merge (above).
3. Branch protection (above).

Run only what the user said yes to. Why: GitHub protects only a branch that it has, and after the protection a direct push is refused.

## Done when

- The hook is installed with mode 755, or `roadmap.md` has the manual action for it.
- With a hook manager: `roadmap.md` has the row with the exact line, and no file of the manager changed.
- With a yes to protection: the default branch is protected, or `roadmap.md` has the manual action with the reason. A setup commit on `specstral-setup` is merged after the gate-2 yes, else its PR is open.
