# Tool guard

The hook that stops a tool call before it runs, when the call would print a secret or runs git in the client repo outside the safe form (Q-039). It checks in code what the text of a call shows of two prompt rules: the secret rule ([secrets](secrets.md) `## Rule`) and the client git rule ([workspace mode](workspace.md) `## Layout`, [workspace flow](workspace-flow.md) `## Git in the client repo`). Why: a model reads the ban and still makes the call in its first look at a repo, two text changes did not help (Q-036 D-10, D-12), and a printed value stays in the transcript.

## Where it runs

| Hook entry | Command | Rules |
|---|---|---|
| `plugin/hooks/hooks.json`: `PreToolUse`, tools `Bash`, `Read`, and `Grep`. It runs in every session and agent with the plugin on | `specstral hook guard` | `## Secrets` and `## Client remote`; for a call of a Specstral agent (the input's `agent_type` starts with `specstral:`) also `## Client git` |
| The frontmatter of each command file (`plugin/skills/<command>/SKILL.md`): `PreToolUse`, tool `Bash` | `specstral hook guard-client` | `## Client git` |

- Both act only in a project whose root holds `.specstral/config.yaml`. The root is found from the `cwd` of the hook input, also from a folder in the client repo.
- A session with no Specstral command keeps normal git in the client folder, but for the remote read (Q-039 D-05). Why: only the prompts of the commands and agents hold the client git rule.
- A denied call gets one reason: `guard` checks its rules in the order of this file, and the first break wins; `guard-client` stays silent on a call that `guard` denies.
- The output of a denial: the JSON of the `PreToolUse` hook of [CLI](cli.md) `## Hooks` (`permissionDecision` `deny`, and the reason). A call that no rule stops: exit 0 and no output.
- It fails open: bad input, a command that it cannot parse, or an error lets the call run. A `workspace:` value that is no valid path turns only the client rules off. Why: a broken hook must never trap a session.
- It reads only the text of the call and the `workspace:` key. It opens no file that the call names. So it does not see: a secret file behind a variable, inside a script file, in a folder that a recursive search reads, or in a loop that reads the file; an `echo` of a secret variable; a shell in a container. Why: it is a guard against a habit, not a sandbox (Q-039 D-02); the README `## Sandbox` section names the host settings that stop more.

## Commands

How the guard reads the text of a `Bash` call:

- Each simple command counts: in a list (`&&`, `||`, `;`, `&`, a new line), a pipe, a subshell, a group, a loop or `if` body, `$(…)`, backticks, `<(…)`; the script of `bash -c`, `sh -c`, `zsh -c`, or `eval`; and the command behind a wrapper (`sudo`, `command`, `exec`, `time`, `nohup`, `nice`, `timeout`, `env VAR=x`, `xargs`, `find -exec`).
- Quoted text and a heredoc body are data, not commands (`git commit -m "cat .env"`), except a script (above, and `## Secrets`), the object lines of `git cat-file --batch`, and a `$(…)` or backticks in a heredoc whose end word has no quotes, which the shell runs.
- The current folder starts at the `cwd` of the hook input and follows each `cd` and `pushd`; a subshell and the script of `bash -c` keep their own. After a `cd` to a folder that the text does not show (a variable), the client rules skip the commands that depend on it, until a `cd` to an absolute path.

## Secrets

A secret file is one of the list of [secrets](secrets.md) `## Rule`, by its name, wherever it is; an example file is none. A glob or a brace word whose pattern names one (`.env*`, `*.pem`, `.env{,.local}`) counts; a bare `*` does not.

Denied:

- A `Read` of a secret file. A `Grep` whose `path` or `glob` names one.
- A read or line tool with a secret file as an input file, also through `<`: `cat`, `tac`, `nl`, `head`, `tail`, `less`, `more`, `bat`, `sed`, `awk`, `grep`, `rg`, `cut`, `sort`, `uniq`, `tr`, `strings`, `xxd`, `od`, `hexdump`, `base64`, `diff`, `jq`, `yq`, and their like; the same tool behind `xargs` or `find -exec` when the text of the pipe or of `find` names the file; `xargs` that reads the file itself (`xargs < .env`, `xargs -a .env`); a search with `--include` or `rg -g` of one. A pipe behind the tool, `$(…)` around it, or an `export` of its output changes nothing: `cat .env | grep -q X` and `export $(grep -v '^#' .env | xargs)` are denied.
- A git command that prints the content of a secret file: `show`, `diff`, `log -p`, `blame`, `grep`, or `cat-file` with the file as `<rev>:<path>` or as a pathspec.
- An inline script that names a secret file, in its text or as its argument: `node -e`, `python3 -c`, and the like, or a heredoc that an interpreter reads. `process.env` names no file.
- A dump of the environment: `env` with no command, `printenv` with no name, a bare `set`, `export`, or `declare`, `export -p`, and `declare -p` with no name.

Not denied, because nothing of the file is printed: an option that prints no line (`grep -q`, `-c`, `-l`; `sed -i`; `git diff --stat`, `--name-only`; `git log` with no patch), an output that goes to a file (`cat .env.local > .env`, `env > file`), a count (`wc`), a write to the file, a file that only a search pattern or an exclude names (`grep '\.env' README.md`, `':!.env'`, `--exclude`, `-g '!.env'`), a command that is no read or line tool (`ls`, `test -f`, `cp`, `git check-ignore`, `node --env-file=.env app.mjs`), `printenv` with a name, and the names command of [secrets](secrets.md) `## Rule`, in its file form and in its stdin form ([ad-hoc review](adhoc-review.md)).

The reason: for a secret file, the file and the names command (of use only for a `.env*` file, and named for each one); for a dump, the read of one variable by its name. It never holds a value, and never repeats the call.

## Client remote

Only in workspace mode, for a `Bash` command in the client repo: with `-C`, `--git-dir`, or `GIT_DIR`, after a `cd`, or from a current folder in it.

- Denied: a read of the remote URL: `git remote` with `-v`, `show`, or `get-url`; `git ls-remote --get-url`; `git config` that reads a `remote.*` key, a `--get-regexp` pattern that matches one, or the whole config (`--list`, `-l`, `list`); and a read or line tool on the config file of the client repo (`cat <path>/.git/config`). Why: the URL can hold a token.
- Not denied: the command of `plugin/references/build-workspace.md` that prints only `<owner>/<repo>`; a bare `git remote`; a write of the key, by this rule.
- The reason: the `remote` fact of `specstral workspace release <ID>`, and that command with the workspace path.

## Client git

Only in workspace mode, for a `Bash` command, in a session of a Specstral command or a Specstral agent. Denied:

- A git command in the client repo (as above) in neither form:
  - The read form: `git -C '<path>'` with `-c core.fsmonitor=false` and `--no-optional-locks`, and one of `grep`; `ls-files` with only the modes `-c`, `-o`, `--exclude-standard`, and `-z`; `rev-parse`; `merge-base`; `config --get` of one key; `symbolic-ref` with one ref and only `--quiet` or `--short`; `cat-file --batch` (the object read of an ad-hoc review); or, also with `-c log.showSignature=false`, `log`, `show`, or a `diff` of commits or of `--cached`, with `--no-textconv` and `--no-ext-diff`.
  - The write form: `git -C '<path>'` with the options of [workspace flow](workspace-flow.md) `## Git in the client repo`, and one of the write commands there or `restore` (the command that `specstral check` prints).
  - A `diff` of one commit without `--cached` compares with the working tree, so it is in no form. The message options of a write (`-m`, `--no-edit`) are not checked.
  - The options can stand in any order, and another option is allowed, unless it undoes one of them or runs a program of the client's git config (`grep --textconv` or `-O`, `--show-signature`, a `%G` format). A quoted, an unquoted, and an absolute `<path>` are equal.
- A `cd` or `pushd` into the client folder outside a subshell. `(cd '<path>' && <command>)` runs, but a git command in it is denied: the forms use `-C`.

The reason: the read form and the write form with the workspace path; for `git status`, also `specstral status`, which shows the client branch and its changed files; for a `cd`, the subshell form.
