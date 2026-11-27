# Workspace flow

`build`, `quick`, and `uat` in the client repo of [workspace mode](workspace.md) (M-019). The release there is M-021 workspace-release (I-004 D-17). A bare D-## is a decision of M-019. Without a `workspace:` key, no rule of this file applies (I-004 D-14). `<path>` is the workspace path without its trailing slash.

## Where the work goes

- In workspace mode, each change of a unit outside `.specstral/` (code, tests, docs) goes to the client repo; the root gets only the unit's `.specstral/` files (D-11). A change of root files outside `.specstral/` needs a run with workspace mode off. Why: one test suite, one AC-test commit, and one tamper check per unit.
- Root branches stay as they are (`git.md` `## Branching`): the root unit branch holds the unit's `.specstral/` files, with its push and draft PR when the root has a remote.
- The client commands: the test, lint, and type-check commands that setup wrote for the client (`testing.md` `## Commands`, the Definition of Done of `constitution.md`), each run in `<path>/`. The client's test command runs the client's code, so the app-run rule of the build rules holds there too.
- The client test files: the `testing.md` `## Test paths` globs that start with `<path>/` (for example `workspace/test/**`); setup writes the client's test paths with that prefix (report D-17). Why: one list of test paths serves the root and the client, and a client path in a root file carries the prefix.

## Client branches

- Names (D-03): `feat/<slug>` for a milestone, the slug of its initiative, shared by the milestones of that initiative; `fix/<slug>` for a quick, the slug of the quick. The CLI derives the name from the unit's IDs and slugs, with no stored name (D-10).
- The client default branch: the target of `refs/remotes/origin/HEAD` when it is set, else `main`, else `master`, the first that the client repo holds. With none (a new client repo with no commit), the unit's range is the whole client branch.
- The session makes the client branch from the client default branch before the unit's first client commit (before it spawns the agent that makes it), and switches a clean client repo on another branch to it (D-09); the agents commit on it.
- The unit's client range: from the merge base of the client branch and the client default branch to the client branch. Why: the client's own history stays out of the checks.

## The start

`specstral set <ID> building`, in workspace mode only, refuses before the first client write, also on a resume (D-09, D-10, D-12). A refusal lists its items, one per line, and leaves the client repo unchanged (refs, index, config):

- `workspace`: a broken workspace (`workspace.md` `## CLI`), first, with `Next: /specstral:setup`; no client read runs then.
- `workspace-config`: the refused keys (`## Git in the client repo`), in every `set <ID> building`.
- `workspace-changes`: each changed file of the client repo's porcelain listing (the one that the `status` line counts: modified, staged, or untracked), by its path with the workspace prefix. Nothing is stashed, reset, or switched over them. Next: the user commits, moves, or removes them.
- `workspace-branch`: the client branch of the unit's name exists, and no record of the unit lists a client commit (for a milestone, the `report.md` of any milestone of its initiative, report D-14; for a quick, its `Q-###.md`). Next: the user renames or deletes the branch, or changes the unit's slug (D-10).

With `--ac-tests`, the last two do not apply (report D-15): it refuses (rule `ac-tests`) unless the client HEAD is a commit on the unit's client branch.

## Git in the client repo

- Reads: the safe read form of `workspace.md` `## Layout`.
- Writes (D-02): each other git command of the flow runs in one fixed form, `git -C '<path>' -c core.hooksPath=/dev/null -c core.fsmonitor=false -c gc.auto=0 -c maintenance.auto=false --no-pager <command>`, with `-m` or `--no-edit` for each command that writes a message. It switches off the client's hooks, fsmonitor, pager, editor, and auto gc. The `- Workspace writes:` line of `references/build-rules.md`, `agents/implementer.md`, `agents/test-writer.md`, and `agents/checker.md` holds it, with the client commit rules of `## Commits`, equal by the prompt lint (rule `workspace-writes`). Why: the agents that commit, and the checker with its temporary client worktree of a red run (report D-18), read their own files, and a client pre-commit test hook cannot block the red AC-test commit (never `--no-verify`).
- The user's global config runs: the credential helper, ssh, signing, git-lfs.
- Refused keys (D-02, D-12, [R-009](../research/R-009-git-program-keys.md)): the CLI reads the client's local config file alone, `git config --file <git dir>/config --list --no-includes -z`, and its `config.worktree` when `extensions.worktreeConfig` is set; this runs nothing. Refused: `hook.*`, `include.path`, `includeIf.*`, `filter.*`, `diff.*.textconv`, `diff.*.command`, `diff.external`, `merge.*.driver`, `credential.helper`, `credential.*.helper`, `core.sshCommand`, `core.askPass`, `core.gitProxy`, `core.alternateRefsCommand`, `gpg.program`, `gpg.*.program`, `gpg.ssh.defaultKeyCommand`, `remote.*.receivepack`, `remote.*.uploadpack`, `remote.*.vcs`, `protocol.*.allow`, `url.*.insteadOf`, `url.*.pushInsteadOf`, `submodule.*.update`, `core.pager`, `pager.*`, `core.editor`, `sequence.editor`. Not refused: `core.hooksPath` and `core.fsmonitor`, which the fixed form switches off. An include is refused as the include, and the keys of its target are not read. The global and system config are not read.
- Each refused key prints as `<key> (<file>): git -C '<path>' config --file <file> --unset-all <key>`, `<key>` as git lists it (section and variable names in lower case), `<file>` the config file from the client root (for example `.git/config`). No allow list (D-12). Why: a refusal names the exact fix, and the list is R-009's, so a reader can check it against one source.

## Commits

- Client commit messages (D-07): Conventional Commits with a code-area scope, no trailer, and no Specstral ID, unless a client convention that setup adopted into the root files says otherwise (`references/setup-workspace.md`). Staged by path (`git add -- <path>…`), never a secret file (`secrets.md`).
- The unit record (`report.md`, or the `Q-###.md` of a quick) lists each client commit in `## Client commits`: `- <commit>: <subject>`, the full SHA, written by the session after each client commit (`file-contracts.md`). Why: the one-way trace (I-004 D-12) stays readable after the client branch is merged or deleted.

## AC tests

- The AC tests live in the client repo, with no Specstral ID (D-06). `## AC tests` of the unit record maps each AC to its client test: one line `- <full AC ID>: <client file with the workspace prefix>: <test name>` per test, beside the commit lines. The test name is the rest of the line after the file, so it can hold `:`.
- The test writer (or the session, in `lean`) returns one map line per client AC test, and the session writes them; the implementer and the test writer name each client commit by its full SHA in their return.
- `specstral set <ID> building --ac-tests` records the client HEAD in `ac_test_commits` (the same `<commit> <hash12>` item), and prints the same line.
- The red run of a client AC-test commit in verify (`strict`): the checker's temporary worktree is a worktree of the client repo, added and removed in the fixed form (report D-18).
- The client rules below apply to a unit in workspace mode, except a unit whose recorded AC-test commits the root holds (built before workspace mode), which keeps the root rules (report D-16).
- The tamper check (`cli.md` `## CLI`, rule `tamper`) on the client history: each recorded commit is in the history of the client HEAD and touches only client test files; each AC test file (a client test file of those commits) was last changed in a recorded commit and has no uncommitted change in the client repo; it still exists, unless a recorded commit deleted it. A finding names the file with the workspace prefix, or the commit by its first 12 characters.
- The traceability (rule `traceability`): each AC that is not superseded has a map line, its file exists at the client HEAD, and the file holds the test name as an exact substring. Each error names the AC.
- The edit hook (`cli.md` `## Hooks`): a path under the workspace, absolute or from the client folder, is an AC test file when it is a client test file of a recorded AC-test commit; the denial text stays the same, the file named with the workspace prefix.

## Check

`specstral check <ID>`, in workspace mode only, on top of the root rules:

- `workspace-config`: one error per refused key, at the config file with the workspace prefix (for example `workspace/.git/config`), with the line of `## Git in the client repo` and its command as the next action.
- `workspace-trace` (D-07): one error at the workspace path per commit of the unit's client range whose message holds a Specstral ID (a unit ID such as `M-019` or `Q-004`, a dotted local ID such as `M-019.AC-01`, or a bare `AC-##`, `T-##`, `F-##`, or `D-##`), a `Refs:` line, or the word `specstral` (any case), or whose diff adds a path under `.specstral/`, a line with the managed-block markers in an `AGENTS.md` or `CLAUDE.md`, or a secret file by the name list of `secrets.md`; and one error per client branch named like a root unit branch (`i-###-`, `q-###-`, `r-###-`, `specstral-setup`). Each error names the commit by its first 12 characters, or the branch, and the reason. A file's content is not read, and commits before the merge base are not checked. Next: do not push; the user rewords or drops the commit, or renames the branch (a client history rewrite is the user's). Why: the client repo has no hook (D-07), so `check` in verify is the backstop before the push.

## Push and draft PR

- After verify is green (D-04): the session pushes the client branch (`push -u <remote> <branch>` in the fixed form) and opens or updates a draft PR in the client repo with `gh … -R <owner>/<repo>` (`pr create --draft`, `pr edit`), the repo from the client remotes that the safe read form lists; no `gh` command runs in the client folder. The PR title and body hold no Specstral ID, `.specstral/` path, or `Refs:` line. Then the session waits for the client's CI and fixes red CI. A unit-branch push and a draft PR are not live writes (`architecture.md` `## External services`).
- Without a client remote, nothing is pushed in the client repo, and the unit record says that the local checks decided.

## uat and quick

- `uat` (D-05): its human actions use the client app, and each fix is a commit on the client branch by the rules above, with its `## Client commits` line.
- `quick`: the client branch `fix/<slug>`; the routing rule on unreleased initiative work (`release-and-quick.md` `## quick`) also reads the files changed on the client branch of the active initiative (`feat/<slug>`) against the client default branch, in the safe read form.
