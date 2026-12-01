---
id: R-009
title: git program keys
date: 2026-11-27
---

## Summary

Question (M-019 define, the second open question of the M-019 row): which git settings of a client repo can run a program on the host, for each git command that the workspace flow runs there (switch, add, commit, merge, push, tag, and the reads rev-parse, log, ls-files, status), and is there one safe form that covers them all?

Answer:
1. No single form. A `-c` override cannot drop a repo-local key while it keeps the user's global value of the same key (local wins for one-value keys such as `core.sshCommand` and `gpg.program`; `-c credential.helper=` resets the global helpers too). Keys whose name the repo chooses (`filter.<d>.*`, `diff.<d>.*`, `merge.<d>.driver`, `hook.<name>.*`, `credential.<url>.helper`, `url.<base>.insteadOf`, `remote.<n>.receivepack`, `includeIf.<cond>.path`) cannot be overridden blind.
2. Config hooks (`hook.<name>.command`, git 2.54) run also under `-c core.hooksPath=/dev/null` (tested, git 2.56.1).
3. `--attr-source=<empty tree>` drops the work-tree `.gitattributes`, not `$GIT_DIR/info/attributes` (tested). An attribute only names a driver; its program comes from config, so a driver defined only in the user's global config (git-lfs) is the user's.
4. Git can read the local config file alone and run nothing: `git config --file <repo>/.git/config --list --no-includes` (tested; `--includes` is off by default with `--file`). So a tool can list the program keys of the local config, its includes, `config.worktree`, `$GIT_DIR/info/attributes`, and the executable files of the hooks folder, and neutralize or refuse them.

Confidence: medium. The experiments ran on git 2.56.1; the key list comes from the git docs and the man pages; most older version numbers are from memory, unverified.

## Details

### Program keys by command

- Every command that touches the index or the work tree: `core.fsmonitor`; `core.hooksPath` and the files of `.git/hooks/`; `hook.<name>.command` and `.event` (config hooks, 2.54); `include.path` and `includeIf` (`gitdir:`, `onbranch:`, `hasconfig:remote.*.url:`) pull in more of any key; `core.pager`, `pager.<cmd>` (`--no-pager`); `core.editor`, `sequence.editor` (a commit, merge, or tag without `-m` or `--no-edit`). The `reference-transaction` hook fires on each ref update (switch -c, commit, merge, tag, push); `post-index-change` on each index write.
- switch, checkout -b: the `post-checkout` hook; `filter.<d>.smudge` and `.process` (by the `filter` attribute); `submodule.<n>.update=!<cmd>` (only with `submodule.recurse`).
- add: `filter.<d>.clean` and `.process`; `post-index-change`.
- commit -m: the hooks `pre-commit`, `prepare-commit-msg`, `commit-msg`, `post-commit`, and `pre-auto-gc` (from `gc --auto`: `gc.auto`, `gc.autoDetach`, `maintenance.auto`); signing: `gpg.program`, `gpg.<format>.program`, `gpg.ssh.defaultKeyCommand`, `commit.gpgSign`; the clean filters as in add.
- merge: `merge.<d>.driver` (by the `merge` attribute); the hooks `pre-merge-commit`, `prepare-commit-msg`, `commit-msg`, `post-merge`; `merge.verifySignatures` (runs `gpg.program`); `gc --auto`.
- push: the `pre-push` hook; `credential.helper` and `credential.<url>.helper` (a `!<cmd>` value or a helper program); `core.askPass`; `core.sshCommand`; `core.gitProxy`; `remote.<n>.receivepack`, `.uploadpack`, `.vcs` (a `git-remote-<vcs>` helper); `url.<base>.insteadOf` and `.pushInsteadOf` (can redirect to `ext::`, gated by `protocol.allow` and `protocol.ext.allow`); `core.alternateRefsCommand` (a local-path remote); `push.gpgSign`.
- tag: `gpg.program`, `gpg.<format>.program`, `tag.gpgSign`, `tag.forceSignAnnotated`, `user.signingKey`; the editor with `-a` and no `-m`; `reference-transaction`.
- log: `diff.<d>.textconv` (with `-p`), `diff.external`, `log.showSignature` (runs `gpg.program`), `core.pager`. rev-parse and ls-files: only the every-command keys. status --porcelain: `core.fsmonitor`, `post-index-change`, and the clean filters (when it re-hashes a stat-dirty file).
- Attribute sources: the work-tree `.gitattributes`, `$GIT_DIR/info/attributes`, `core.attributesFile`, the system file. `core.attributesFile=/dev/null` and `GIT_ATTR_NOSYSTEM=1` drop the global and system files.

### Static keys that a `-c` override neutralizes

`core.fsmonitor=false`, `core.hooksPath=<an empty folder>` (not the config hooks), `--no-pager`, `-m` or `--no-edit` (no editor), `core.gitProxy=`, `core.alternateRefsCommand=`, `gc.auto=0`, `maintenance.auto=false`, `diff.external=`, `log.showSignature=false`, `merge.verifySignatures=false`, `--no-textconv --no-ext-diff`. Environment: `GIT_CONFIG_NOSYSTEM=1`; `GIT_CONFIG_GLOBAL` stays the user's.

### Reading the local config

`git config --file <repo>/.git/config --list --no-includes` reads only that file (tested, 2.56.1); `--null` or `--show-origin` for parsing. It does not tell which `includeIf` applies. A worktree with `extensions.worktreeConfig` also has `config.worktree`. The hooks folder: each executable file that is not `*.sample`, in `.git/hooks/` or at a local `core.hooksPath`.

### Versions

Verified: `hook.<name>.command` 2.54 (April 2026). Unverified (from memory): `--no-optional-locks` 2.15, `core.hooksPath` 2.9, `includeIf gitdir` 2.13, `onbranch` 2.23, `hasconfig` 2.36, `GIT_CONFIG_GLOBAL` and `GIT_CONFIG_SYSTEM` 2.32, `--attr-source` 2.40. Open: the version of `hook.<event>.enabled`, and whether `-c hook.<name>.enabled=false` stops a config hook.

### Sources

- The man pages `git-config`, `githooks`, `gitattributes` of git 2.56.1 (read 2026-11-27): the `hook.*` keys, the `--includes` default, protected configuration.
- https://git-scm.com/docs/git-config (undated, read 2026-11-27): `--includes`, the `includeIf` conditions, the protected scopes.
- https://git-scm.com/docs/git (undated, read 2026-11-27): `--attr-source`, `GIT_CONFIG_GLOBAL`, `GIT_CONFIG_NOSYSTEM`.
- https://github.blog/2026/04/23/highlights-from-git-2-54 (2026-04-23): config hooks in 2.54.
