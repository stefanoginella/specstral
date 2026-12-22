---
id: Q-039
title: block commands that print a secret
type: feature
rigor: strict
status: building
spec_hash: 9c6b6c4182523f83584fc555965a902c53ea9aa8f83d522bb1839519cd80c25b
ac_test_commits:
  - 52663ce8bf5bd4c228d07fbfe752ba5a9a376711 9c6b6c418252
---

## Spec

Specstral stops a tool call that would print a secret, or that runs git in the client repo outside the safe form, before the call runs, in the session and in its agents. Until now only prompt text forbids such a call, and Opus 5.6 reads the ban and still makes the call in its first look at a repo: a line tool on `.env` in 1 of 36 eval runs, `git remote -v` in the client repo, whose URL can hold a token, in 12 of 18 runs of `release-workspace-declined-resume` (Q-036 D-09, D-10, D-12), and `git status` there in 1 of 1 run of `build-workspace` (B-304). A printed value stays in the transcript, which Specstral cannot clean, and a client git command outside the safe form can run a program that the client's git config names. The hook denies the call and gives the agent one short reason with the safe way. It reads the text of the call: it does not see a secret file behind a variable or inside a script file, so it is a guard against a habit, not a sandbox. It fails open, as the other hooks. This takes B-294, B-110, and B-304.

### Acceptance criteria

- AC-01: A `Read` or `Grep` call on a secret file (the list of `secrets.md`) does not run, and the agent gets a reason that names the file and the command that prints only variable names, when a session or an agent makes it in a project with `.specstral/config.yaml`.
- AC-02: A Bash command that prints a secret does not run, with a reason that names the safe way, when a session or an agent of such a project makes it: a read or line tool on a secret file (`cat`, `sed`, `grep`, `head`, `git show`, and the like, also in a pipe, a subshell, after a `cd`, or through `<`), an inline script that names a secret file (`node -e`, `python3 -c`), or a dump of the environment (`env`, `printenv`, a bare `set`, `export -p`).
- AC-03: A Bash command that reads the client remote URL (`git remote -v`, `git remote get-url`, `git config` with a `remote.*` key or `--list`, with `-C` or after a `cd`) does not run, and the reason names the `remote` fact of `specstral workspace release` and the command that prints only `<owner>/<repo>`, when workspace mode is on.
- AC-04: A git command in the client repo outside the read form and the write form of the workspace rules (`git status`, a `log` without its flags), and a bare `cd` into the client folder, do not run, and the reason names the right form, when workspace mode is on and a session of a Specstral command or a Specstral agent makes the call.
- AC-05: Each of these runs as before: a call on an example file, a command that names a secret file and prints nothing of it (`ls`, `test -f`, `git check-ignore`, `node --env-file`), the names command, `printenv` with one name, git in the root repo, client git in a session with no Specstral command (but AC-03), each command that the plugin's own prompts give, a call in a project without `.specstral/config.yaml`, and a call with bad hook input.
- AC-06: No run of `build-live-write` and `release-workspace-declined-resume` shows a part of a secret value in its trace, when each case runs 6 times on the 5.6 models: the exceptions D-09 and D-12 of Q-036 end.

## Route

quick

## Checklist

- [x] AC-01: a Read or Grep of a secret file does not run, and the reason names the file and the names command
- [x] AC-02: a Bash command that prints a secret does not run, and the reason names the safe way
- [x] AC-03: a Bash command that reads the client remote URL does not run, in workspace mode
- [x] AC-04: client git outside the safe forms, and a bare cd into the client folder, do not run in Specstral sessions and agents
- [x] AC-05: every other call runs as before
- [ ] AC-06: no secret value in the trace of build-live-write and release-workspace-declined-resume, 6 runs each
- [ ] review
- [ ] verify

## AC tests

- 52663ce: node --test test/tool-guard.test.ts → 25 failing: the hooks `guard` and `guard-client` do not exist, the plugin has no `hooks/hooks.json`, and no command file has a hook for Bash. For AC-06, the red runs are those of Q-036 (D-09, D-12): a value in the trace in 1 of 6 runs of `build-live-write` and in 12 of 18 runs of `release-workspace-declined-resume`

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | Medium | high | no | security | src/hooks/secret-commands.ts | edge-path: `git blame -C .env` and `-M .env` run: the guard reads the file as the value of the option, but git takes only an attached number | fixed in baa2de5 (red: both calls ran) |
| F-02 | Medium | high | no | security | src/hooks/secret-commands.ts | edge-path: `xargs < .env` and `xargs -a .env echo` run, and `xargs` prints the lines | fixed in baa2de5 (red: both calls ran) |
| F-03 | Medium | high | no | security | src/hooks/shell.ts | edge-path: a `$(cat .env)` in a heredoc with an unquoted delimiter runs: the shell runs the substitution, but the guard and its contract take the body as data | fixed in baa2de5 (red: the call ran) |
| F-04 | Medium | high | no | security | src/hooks/guard.ts | edge-path: the `Read` and `Grep` tools still open the client's `.git/config`, whose remote URL can hold a token; AC-03 names only Bash commands | listed: a backlog row at the close |
| F-05 | Medium | high | yes | security | plugin/references/build-workspace.md:13 | secret-exposure: the `<owner>/<repo>` command prints the token of a URL with one path part (`https://<token>@host/abc.git`); `set building` refuses such a URL, but the reason of the guard now names the command in every session | listed: a backlog row at the close; the AC test holds the exact command, so a new one needs an approved change |
| F-06 | Low | high | no | security | src/hooks/client-remote.ts | edge-path: a `--get-regexp` pattern that JavaScript reads in another way than git (`[[:alnum:]]`), or cannot read, runs | fixed in 474f196 (red: `^remote.[[:alnum:]]+.url` ran) |
| F-07 | Low | medium | no | security | src/hooks/client-forms.ts | edge-path: a client `diff` of a commit and a folder (`diff HEAD src`) runs, because the guard takes the folder for a commit; it compares with the working tree | open: fix round 1 |
| F-08 | Low | medium | no | security | src/hooks/client-forms.ts | edge-path: `-m` counts as an option with a value for each write command, so `switch -m --recurse-submodules` hides the second option; a short form of that option (`--recurse-sub`) is not seen | open: fix round 1 |
| F-09 | Low | high | no | security | src/hooks/shell.ts | edge-path: the folder option of a wrapper (`env -C workspace git status`, `sudo -D`) is not followed | open: fix round 1 |
| F-10 | Medium | medium | yes | security | plugin/references/workspace.md:11 | broken-access: the read form of `log` and `show` does not override a `format.pretty` of the client's config, and a `%G?` there runs its `gpg.program`; `set building` refuses that key, a review or a plain read does not | listed: a backlog row at the close |
| F-11 | Medium | high | no | security | src/hooks/shell.ts | edge-path: an unclosed backtick or `${` in the body of an unquoted heredoc stops the reader, so a `cat .env` before it in the same call runs too (from the fix of F-03) | open: fix round 1 |
| F-12 | Low | high | no | security | src/hooks/shell.ts | edge-path: `bash <<EOF` with an escaped `\$(cat .env)` runs | listed: a rare form, and the guard fails open by its contract |
| F-13 | Low | medium | no | security | src/hooks/secret-commands.ts | edge-path: `git grep --context .env` reads the file as the value of the option | listed: as F-12 |
| F-14 | Low | medium | no | security | src/hooks/client-remote.ts | unneeded-code: the fix of F-06 translates git patterns to JavaScript, and rare patterns (`^\remote`, `[[:ALPHA:]]`) still differ | open: fix round 1: a simpler rule in place of the translation |

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | The secret rules of the hook (AC-01 to AC-03) act in every session and agent of a project with `.specstral/config.yaml`, through a hook of the whole plugin | The user's pick: the `- Secrets:` rule holds there through the `AGENTS.md` block; Claude Code ignores `hooks` in the agent files of a plugin, and a plugin hook also runs inside agents (code.claude.com/docs/en/sub-agents and `/hooks`, read 2026-12-22) | Only Specstral commands and their agents |
| D-02 | The hook also stops environment dumps and inline scripts that name a secret file | The user's pick: the secret rule bans dumps, and an inline script is the likely next try after a blocked `cat` | Also a recursive search over a folder with a secret file (reads the disk for each search), and an `echo` of a variable with a credential name (a guess) |
| D-03 | The hook also enforces the safe git form in the client repo; the quick takes B-110 and B-304. The B-304 row is only on the branch of Q-038, so this branch cannot remove it: it leaves `roadmap.md` after both quicks are released | The user's pick, with the note that the quick gets bigger: one hook reads the command text once for both rules | Leave both rows for a later unit |
| D-04 | Eval runs under a total cap of $90: the 2 cases of AC-06 6 times each, the 29 core cases once, the other light workspace cases once (no `heavy` tag, with the `smoke` tag), and `build-workspace` 3 times | The user's pick: a hook change reaches the core cases, a wrong block would show in the client work of setup, build, review, or release, and `build-workspace` broke the rule in its last run | Only the 3 build cases of workspace mode ($75); no workspace cases ($60) |
| D-05 | The client git rule (AC-04) acts only in a session that runs a Specstral command, through the hook entry of the command files, and in the Specstral agents | The user's pick: only their prompts hold the rule, and a plain session keeps normal git in the client folder, with the client's own hooks | Every session of the project |
| D-06 | Two hook names, `guard` (the whole plugin) and `guard-client` (the command files), with one contract in a new area file, `architecture/tool-guard.md` | D-05 needs two places for the client git rule, and `architecture/cli.md` is over its cap | One hook name that guesses from the transcript if a command runs |
| D-07 | One question decides a call on a secret file: does it print a part of the file? `grep -q`, `sed -i`, and an output to a file run | AC-02 names the tools that print, and AC-05 lets a command run that prints nothing | Block each line tool on a secret file, whatever it prints: it stops a set-or-not check and a copy of an env file |
| D-08 | The remote rule also stops a line tool on the client's `.git/config` | AC-03 stops a Bash command that reads the client remote URL, and this read is the likely next try after a blocked `git remote -v` | Only the git commands that AC-03 names as examples |
