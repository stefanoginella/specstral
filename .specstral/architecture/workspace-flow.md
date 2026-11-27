# Workspace flow

`build`, `quick`, and `uat` in the client repo of [workspace mode](workspace.md) (M-019). The release there is M-021 workspace-release (I-004 D-17). A bare D-## is a decision of M-019. Without a `workspace:` key, no rule of this file applies (I-004 D-14). `<path>` is the workspace path without its trailing slash.

## Where the work goes

- In workspace mode, each change of a unit outside `.specstral/` (code, tests, docs) goes to the client repo; the root gets only the unit's `.specstral/` files (D-11). A change of root files outside `.specstral/` needs a run with workspace mode off. Why: one test suite, one AC-test commit, and one tamper check per unit.
- Root branches stay as they are (`git.md` `## Branching`): the root unit branch holds the unit's `.specstral/` files, with its push and draft PR when the root has a remote.
- The client commands: the test, lint, and type-check commands that setup wrote for the client (`testing.md` `## Commands`, the Definition of Done of `constitution.md`), each run in a subshell in `<path>/` (`(cd '<path>' && <command>)`), so that the shell stays at the root. A recorded red-run command is the client command as it runs in the client root. The client's test command runs the client's code, so the app-run rule of the build rules holds there too.
- The client test files: the `testing.md` `## Test paths` globs that start with `<path>/` (for example `workspace/test/**`); setup writes the client's test paths with that prefix (report D-17). `check` warns when workspace mode is on and no glob starts with `<path>/`. Why: one list of test paths serves the root and the client, and a client path in a root file carries the prefix.

## Client branches

- Names (D-03): `feat/<slug>` for a milestone, the slug of its initiative, shared by the milestones of that initiative; `fix/<slug>` for a quick, the slug of the quick. The CLI derives the name from the unit's IDs and slugs, with no stored name (D-10).
- The client default branch: the target of `refs/remotes/origin/HEAD` when it is set, else `main`, else `master`, the first that the client repo holds. With none (a new client repo with no commit), the unit's range is the whole client branch. A command that needs the bare branch name (the `--base` of a PR) uses it without `refs/remotes/<remote>/`.
- The session makes the client branch from the client default branch the first time, before the unit's first client commit (before it spawns the agent that makes it), and switches to it when it exists (D-09); a clean client repo on another branch is switched to it. The agents commit on it.
- The unit's client range: from the merge base of the client branch and the client default branch to the client branch. Why: the client's own history stays out of the checks.

## The start

`specstral set <ID> building`, in workspace mode only, refuses before the first client write, also on a resume (D-09, D-10, D-12). The first refusal in this order wins; it lists its items, one per line, and leaves the client repo unchanged (refs, index, config):

- `workspace`: a broken workspace (`workspace.md` `## CLI`), with `Next: /specstral:setup`; no client read runs then.
- `workspace-config`: the refused keys (`## Git in the client repo`), in every `set <ID> building`.
- `workspace-changes`: each changed file of the client repo's porcelain listing (the one that the `status` line counts: modified, staged, or untracked), by its path with the workspace prefix. Nothing is stashed, reset, or switched over them. Next: the user commits, moves, or removes them.
- `workspace-branch`: the client branch of the unit's name exists, and no record of the unit lists a client commit (for a milestone, the `report.md` of any milestone of its initiative, report D-14; for a quick, its `Q-###.md`). Next: the user renames or deletes the branch, or changes the slug that names it: the initiative's for a milestone, the quick's for a quick (D-10).

With `--ac-tests`, the last two do not apply (report D-15): it refuses (rule `ac-tests`) unless the client HEAD is checked out on the unit's client branch.

A refusal is a stop for the user: the session writes it in the record's `## Blockers` as `- Gate 3: client repo: <the refusal's items and Next>` and stops (report D-23). Why: the Stop hook lets a session wait only on a stated blocker, and a workaround (a stash, a reset) would lose the user's work.

## Git in the client repo

- Reads: the safe read form of `workspace.md` `## Layout`.
- Writes (D-02): each git command of the flow that writes in the client repo (`switch`, `add`, `commit`, `push`, `worktree add`, `worktree remove`) runs in one fixed form, `git -C '<path>' -c core.hooksPath=/dev/null -c core.fsmonitor=false -c gc.auto=0 -c maintenance.auto=false -c submodule.recurse=false -c push.recurseSubmodules=no --no-pager <command>`, with `-m` or `--no-edit` for each command that writes a message. It switches off the client's hooks, fsmonitor, pager, editor, auto gc, and submodule recursion (report D-20). The `- Workspace writes:` line of `references/build-rules.md`, `agents/implementer.md`, `agents/test-writer.md`, and `agents/checker.md` holds it, with the client commit rules of `## Commits`, equal by the prompt lint (rule `workspace-writes`). Why: the agents that commit, and the checker with its temporary client worktree of a red run (report D-18), read their own files, a client pre-commit test hook cannot block the red AC-test commit (never `--no-verify`), and a recursing command runs git in a submodule under that submodule's own config.
- The user's global config runs: the credential helper, ssh, signing, git-lfs.
- Refused keys (D-02, D-12, [R-009](../research/R-009-git-program-keys.md)): the CLI reads the client's local config file alone, `git config --file <git dir>/config --list --no-includes -z`, and its `config.worktree` when `extensions.worktreeConfig` is set; this runs nothing. Refused: `hook.*`, `include.path`, `includeIf.*`, `filter.*`, `diff.*.textconv`, `diff.*.command`, `diff.external`, `merge.*.driver`, `credential.helper`, `credential.*.helper`, `core.sshCommand`, `core.askPass`, `core.gitProxy`, `core.alternateRefsCommand`, `gpg.program`, `gpg.*.program`, `gpg.ssh.defaultKeyCommand`, `remote.*.receivepack`, `remote.*.uploadpack`, `remote.*.vcs`, `protocol.allow`, `protocol.*.allow`, `url.*.insteadOf`, `url.*.pushInsteadOf`, `submodule.*.update`, `core.pager`, `pager.*`, `core.editor`, `sequence.editor`. Not refused: `core.hooksPath` and `core.fsmonitor`, which the fixed form switches off. An include is refused as the include, and the keys of its target are not read. The global and system config are not read.
- Each refused key prints as `<key> (<file>): git -C '<path>' config --file <file> --unset-all <key>`, `<key>` as git lists it (section and variable names in lower case, control characters escaped as `\xNN`), `<file>` the config file from the client root (for example `.git/config`). A git dir that git cannot find, or a config file that git cannot read, is an item too: `<file>: git cannot read it (<error>)`. No allow list (D-12). Why: a refusal names the exact fix, and the list is R-009's, so a reader can check it against one source.

## Commits

- Client commit messages (D-07): Conventional Commits with a code-area scope, no trailer, and no Specstral ID, unless a client convention that setup adopted into the root files says otherwise (`references/setup-workspace.md`). Staged by path (`git add -- <path>…`), never a secret file (`secrets.md`).
- The unit record (`report.md`, or the `Q-###.md` of a quick) lists each client commit in `## Client commits`: `- <commit>: <subject>`, the full SHA, written by the session after each client commit (`file-contracts.md`). The start gate counts only these full-SHA lines. Why: the one-way trace (I-004 D-12) stays readable after the client branch is merged or deleted.

## AC tests

- The AC tests live in the client repo, with no Specstral ID (D-06). `## AC tests` of the unit record maps each AC to its client test: one line `- <full AC ID>: <client file with the workspace prefix>: <test name>` per test, beside the commit lines. The test name is the rest of the line after the file, so it can hold `:`. An AC that supersedes an old AC maps the changed client test with its own map line; the client test gets no ID and no re-tag.
- The test writer (or the session, in `lean`) returns one map line per client AC test, and the session writes them; the implementer and the test writer name each client commit by its full SHA in their return.
- `specstral set <ID> building --ac-tests` records the client HEAD in `ac_test_commits` (the same `<commit> <hash12>` item), and prints the same line.
- A run of a client commit in a temporary worktree (`strict`: the checker's red run, report D-18; a reproduce verifier and a mutation run of a review, report D-19) uses a worktree of the client repo, added and removed in the fixed form, and runs the command in its root.
- Each recorded AC-test commit is checked in the repo that holds it: a commit of the root by the root rules, a client commit by the client rules below (report D-16, D-21). An AC is traced by a map line or by a root test that names its ID.
- Every client read of these checks runs in the safe read form, with `-c log.showSignature=false` on each `log`. Why: a signature check runs `gpg.program`, and its output breaks the `--format` line.
- The tamper check (`cli.md` `## CLI`, rule `tamper`) on the client history: each recorded client commit is in the history of the unit's client branch (the client default branch when that branch is gone, report D-22) and touches only client test files; each AC test file (a client test file of those commits) was last changed on that branch in a recorded commit, and has no uncommitted change while the client HEAD is on that branch; it still exists there, unless a recorded commit deleted it. A finding names the file with the workspace prefix, or the commit by its first 12 characters. The `restore` command of its Next is in the fixed form, with the file quoted.
- The traceability (rule `traceability`): each AC that is not superseded has a map line or a root test; a mapped file exists at the tip of the unit's client branch (the client default branch when it is gone), and holds the test name as an exact substring. Each error names the AC.
- The edit hook (`cli.md` `## Hooks`): a path under the workspace, absolute or from the client folder, is an AC test file when it is a client test file of a recorded AC-test commit; the denial text stays the same, the file named with the workspace prefix. The hook reads the client repo only for a path that a client test glob matches.

## Check

`specstral check <ID>`, in workspace mode only, on top of the root rules:

- `workspace-config`: one error per refused key, at the config file with the workspace prefix (for example `workspace/.git/config`): the message names `<key> (<file>)`, and the next action is its `--unset-all` command.
- `workspace-trace` (D-07): one error at the workspace path per commit of the unit's client range whose message holds a Specstral ID (a global ID such as `M-019`, `Q-004`, or `B-073`, a dotted local ID such as `M-019.AC-01`, or a bare `AC-##`, `T-##`, `F-##`, or `D-##`), a `Refs:` line, or the word `specstral` (any case), or whose diff adds a path under `.specstral/`, a line with the managed-block markers in an `AGENTS.md` or `CLAUDE.md`, or a secret file by the name list of `secrets.md`; and one error per client branch named like a root unit branch (`i-###-`, `q-###-`, `r-###-`, `specstral-setup`). Each error names the commit by its first 12 characters, or the branch, and the reason; a client name prints with its control characters escaped as `\xNN`. The content of a file is not read, except the added lines of `AGENTS.md` and `CLAUDE.md`, and commits before the merge base are not checked. Next: do not push; the user rewords or drops the commit, or renames the branch (a client history rewrite is the user's). Why: the client repo has no hook (D-07), so `check` in verify is the backstop before the push.

## Review

In workspace mode, the review `<diff>` of a unit names two ranges: the client range of the unit (the client repo, `<merge base>..<client branch>`, its changed files with the workspace prefix) and the root range (its `.specstral/` files). A fix diff and a uat fix diff name their client commits the same way. The lens triggers and the unread-file rule of the review read both ranges, and a reviewer reads the client range in the safe read form. Why: the unit's code lives only in the client repo.

## Push and draft PR

- After verify is green (D-04): the session pushes the client branch (`push -u <remote> <branch>` in the fixed form) and opens or updates a draft PR in the client repo with `gh … -R <owner>/<repo>` (`pr create --draft --head <branch> --base <bare default branch>`, `pr edit`); no `gh` command runs in the client folder. The session takes `<owner>/<repo>` from the remote's URL in one command that prints only `<owner>/<repo>`, never the URL, which can hold a token. The PR title and body hold no Specstral ID, `.specstral/` path, or `Refs:` line. Then the session waits for the client's CI and fixes red CI. A unit-branch push and a draft PR are not live writes (`architecture.md` `## External services`).
- Without a client remote, nothing is pushed in the client repo, and the unit record says that the local checks decided.

## uat and quick

- `uat` (D-05): before its first client write, `uat` runs `specstral set M-### building`, so the start refusals apply; its human actions use the client app; each fix is a commit on the client branch by the rules above, with its `## Client commits` line; after the fixes it pushes the client branch and updates the client draft PR by `## Push and draft PR`.
- `quick`: the client branch `fix/<slug>`; the routing rule on unreleased initiative work (`release-and-quick.md` `## quick`) also reads the files changed on the client branch of the active initiative (`feat/<slug>`) against the client default branch, in the safe read form.
