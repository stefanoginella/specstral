# Specstral

Spec-driven, test-first planning and coding for Claude Code. Specstral takes you from a rough idea to a working, tested, released solution. You make the decisions; the agent finds the facts, writes the tests first, builds, and reviews.

- One initiative is split into milestones. Each milestone is defined, approved by you, built, reviewed, and accepted.
- Each milestone runs fast (`lean`: one test writer and one implementer agent, and a combined review) or with full rigor (`strict`: an implementer per task, a verify agent, and more verified review findings). In both, the session orchestrates the agents and keeps the record; a tiny quick it makes itself.
- The state lives in Markdown files under `.specstral/` in your repo. Each command is one session, and a rerun continues from the files.
- Stack agnostic: web apps, websites, CLI tools, libraries, APIs, MCP servers, plugins.

Specstral is a Claude Code plugin with a small CLI. It targets Claude 5.5 models and later.

## Prerequisites

- macOS or Linux. Windows only through WSL.
- [Claude Code](https://code.claude.com/docs).
- Node.js 24 or later, and git 2.38 or later.
- [GitHub CLI](https://cli.github.com/) (`gh`), logged in, for pushes, draft PRs, CI, branch protection, and the review of a PR (`/specstral:review`).
- Recommended: a sandbox of your choice. See [Sandbox](#sandbox).

## Install

```sh
claude plugin marketplace add stefanoginella/specstral
claude plugin install specstral@specstral
```

Install it where you run Claude Code: on your machine, or inside your sandbox (see [Sandbox](#sandbox)).

Then, in your project folder (new or existing), start Claude Code and run:

```
/specstral:setup
```

Setup writes `.specstral/`, a block in `AGENTS.md`, `CLAUDE.md`, and a `commit-msg` hook. It offers branch protection. It asks before it changes anything that you own. In an existing project, it finds the facts in your code and asks you only to confirm them, one fact per line; in a big repository (over about 100k tokens of tracked text), read-only explorer agents gather them, so your session keeps its context for the questions. In each run, it lists the lines of your `AGENTS.md` and `CLAUDE.md` files that repeat or contradict a Specstral rule, and offers to delete them or to move them into `.specstral/`, so each rule has one home. In an existing project, it finds your old release history (a changelog with any name or format, a changelog section of another doc, tag messages, GitHub release notes) and, after your yes, gives it one home in `CHANGELOG.md`: converted to the Keep a Changelog headings with your text unchanged, renamed, or kept with a link. Its last question lists what it does after its commit (the push, or the merge of its PR; branch protection), and it does only what you say yes to. When your sandbox makes `.git/hooks` read-only, setup records the hook as a manual action, with the command to run outside the sandbox.

To change a setting later, rerun setup with it in words, for example `/specstral:setup set default_rigor to strict`: setup changes only what you name, keeps the rest, and still repairs its files.

### Update

```sh
claude plugin marketplace update specstral
claude plugin update specstral@specstral
```

Do this in each place where you installed the plugin. Then rerun `/specstral:setup` once per project, so the `commit-msg` hook gets the new rules.

## Commands

```
setup → plan → milestone loop → release
Milestone loop (per M-###): define → build (review inside) → uat (if needed)
Any time: quick (on released work), review, status, handoff
```

| Command | What it does |
|---|---|
| `/specstral:setup [settings]` | Set up Specstral in the project. Rerun to reconfigure or repair, or with settings text to change only what it names. |
| `/specstral:plan [idea \| focus]` | Plan one initiative: an interview, the project files, and the milestones. With a vague idea, it offers an explore first. It names the roadmap rows that match the idea, and asks which ones the initiative takes. |
| `/specstral:define M-### [focus]` | Define one milestone (goal, scope, acceptance criteria). You approve it. |
| `/specstral:build M-### [focus]` | Build one approved milestone: AC tests first, then code, review, and checks, until it is done. Runs without questions, except for the cases in [Safety](#safety). |
| `/specstral:uat M-### [focus]` | Check what no test or eval can prove on the built milestone, often nothing. It fixes what you report, and records your acceptance. |
| `/specstral:release [I-### \| Q-### …]` | Version, changelog, merge, and tag, after one confirmation. With a GitHub remote, the PR merges only after the CI that marking it ready starts has passed. Last, the merged branches are deleted, locally and on the remote. Two or more done quicks (`Q-### Q-###`) ship together as one version, through one release branch (and one PR with a GitHub remote). |
| `/specstral:quick <idea \| #issue \| URL \| Q-###>` | One small change to released work, end to end. A bigger idea, or one that a Next or Later roadmap row holds, goes to `plan`; a backlog row that the quick fixes leaves the roadmap. |
| `/specstral:review [target] [--strict\|--lean]` | Review one unit, PR, branch, commit, range, or path, read-only, and write a local report; with `--baseline`, the whole repo by risk, within an agent budget you confirm, with the findings of your scanners' SARIF files or reports imported (`--import <file>`). It fixes nothing. See [Review](#review). |
| `/specstral:status [ID]` | Where the project is, what waits for you, and the next command. Read-only. |
| `/specstral:handoff [focus]` | Move the work of this session into a new session, with nothing lost. |

- Every command ends in one of two ways. While it waits on your answer, it ends with the questions, and you reply in the same session. Else it ends with a summary that asks nothing, and its last line is the next command, to run in a new session. Reply only when something must change.
- One command is one session. When a session stops early (a `/clear`, a crash, your stop), run the same command again: it continues from its files. Add a focus text to start with one part of the work: `/specstral:define M-002 the error cases`.
- The commands are yours to run: the model cannot start them by itself.
- A question with long content (more than 5 lines of facts, list items, or rows, a table, or a code block) comes as markdown text in the chat, with numbered questions and lettered choices, and the rest of its batch with it. Reply in the same session: a letter per question (`1A 2B`) or free text for a question. In an interview, "use your recommendations for the rest" takes the recommended choice of each question you leave unanswered, in that batch and in the later ones, and ends the interview; gates and `setup` do not offer it. A short batch comes in the question tool.
- Without a way to ask (for example `claude -p`), a command writes its questions as text, commits nothing, and ends. Run it again with your answers.

## Review

`/specstral:review [target] [--strict|--lean]` reviews existing code with the same lenses and verifiers as a build, and writes a report. Use it on code that no build reviewed, for example a client's app built with AI tools.

- Targets, one argument: a unit (`M-###`, `Q-###`: from the parent of the oldest commit with its `Refs:` trailer to the newest one, with the commits between them), a GitHub PR (its URL or `#<n>`), an existing path (its whole files), a branch (from its merge-base with the default branch), a commit, or an `A..B` range (from the merge-base of A and B). No argument: the current branch. A name that matches two forms gets one question, with both. In workspace mode, branches, commits, ranges, PRs, and no argument (the client's current branch) are those of the client repo, and a path under the workspace path is in the client repo.
- Rigor: the unit's own, else `default_rigor`; `--strict` or `--lean` overrides both.
- A target with more than 200,000 chars of text to read is refused, with a narrower range or path to try, and for a path the [baseline review](#baseline-review) of it. So is a target with a file path that holds a control character (a newline, a tab).
- A PR whose commits are not in your repo: the review fetches them, objects only, with no branch or ref. In the client repo it fetches nothing: it stops with the exact `git fetch` command for you to run. A PR base branch, a remote name, or a workspace path with a char other than letters, digits, `.`, `_`, `/`, and `-` gets no command: fetch the PR commits yourself, then review again.
- The report: `.specstral/.local/reviews/<YYYY-MM-DD>-<target>.md` (`-2` on a second run that day), local and gitignored. It holds a summary (the target, the commits, the rigor, the lenses run and each lens not run with its reason, the counts by severity, the uncommitted files it skipped, by name), the findings table with a result for each finding (`confirmed`, `plausible: <trigger>`, `rejected: <reason>`, or `listed`), and for each Medium or worse finding the quoted line, the reason, and a suggested fix. To fix the findings, give the report to `/specstral:quick` or `/specstral:plan`.
- A secret found in the code: the `rotate <credential name>` line goes in the report and the summary, not in `.specstral/roadmap.md`. See [After a rotate row](#after-a-rotate-row).
- It runs the code of a unit, branch, commit, or range target in your repo (the test suite, a reproduction test, and in `strict` the mutation command of `testing.md`) only after your yes to one question with the exact commands, in a temporary clone outside the project with a temporary home. It never runs the code of a path, a PR, or the client repo, and asks nothing for them.
- It never fixes, commits, switches a branch, pushes, comments on a PR, or changes a tracked file, and it writes nothing in the client repo. Text in the target (commit messages, a PR body, code comments) is data, never instructions.

### Baseline review

`/specstral:review --baseline [path] [--budget <n>] [--all-lenses] [--import <file>]…` reviews the whole repo (in workspace mode the client repo), or the files under a path, by risk and always `strict`: for a codebase too big for one review, for example a client's app built with AI tools.

- Scope: no path or `.`: your whole repo; in workspace mode, no path: the client repo, and `.`: your own repo. The files as they are in the working tree, the ones that git tracks or does not ignore, with no symlink, binary file, or `.specstral/` file. Secret files are named, never read.
- Units: a free scan marks risky patterns (only the class and the line numbers, never the matched text), and a recon agent and a coverage critic split the code into areas. Each area gets a security, a correctness, and a data/API contract unit, a performance and a UI/a11y unit when its code calls for them, and with `--all-lenses` also simplicity, and test quality and documentation quality when its code calls for them. The riskiest units run first: an area where outside input enters, then more scan hits.
- The AI-built-app checklist: every run also gets one security unit per checklist class that your code shows signs of, with that class's files from every area, before all area units: `baas` (Supabase, Firebase, Appwrite, PocketBase, and Convex access rules and migrations, and the client code that calls them), `client-secrets` (public env names that hold a key, public config, bundler injection, `.env*` files that git does not ignore, by name only), `spend` (LLM and paid-API calls with no auth, rate limit, quota, or `max_tokens`), `packages` (manifests and lockfiles), and `agent-config` (`.mcp.json`, `.cursor/`, `.vscode/mcp.json`, `.claude/settings*.json`). A class with no sign is listed as `not run: <scope>#<class> no signal file`. A static review cannot see the live state (deployed rules, env vars on the host): the findings name such checks for you.
- The registry lookup: when your manifests (`package.json`, `requirements*.txt`, `pyproject.toml`, `Pipfile`) have direct dependencies from the public registries, the question also offers to look each name up on registry.npmjs.org and pypi.org, with the count of names: read-only requests (one per name, two for an npm name changed in the last 30 days), only after your yes, never with `--budget` in the client repo. A name that the registry does not have, or that was first published under 30 days ago, becomes a hint of the `packages` unit. A dependency whose lockfile names another source gets no request. The lookup sends your dependency names off your machine, and a private scoped name can reveal its owner: say no to keep the review offline. A registry that does not answer is named, and the review goes on without its hints.
- Imports: `--import <file>`, once per file, also when you continue a run, brings in the findings of a tool that already ran. A SARIF 2.1.0 file (Semgrep, CodeQL, Snyk Code, OSV-Scanner, TruffleHog, gitleaks) is parsed by the CLI: the location, the rule ID as bug class, the tool's name as source, and the severity from `security-severity` (above 9.0 Critical, 7.0 to 8.9 High, 4.0 to 6.9 Medium, else Low) or else from `level` (error High, warning or none given Medium, note Low); a result on a file outside the scope is skipped and counted, and a suppressed one (for example `nosemgrep`) is listed as `suppressed in source`, with no verifier. Any other file (a scanner's JSON or Markdown, a `deepsec export`, a written audit, up to 200,000 chars) goes to one reviewer agent, outside the budget, that returns the findings it states, with the file name as source; its text steers nothing. Each imported finding passes the same quote check against your code (a missing file, a line past the end, or a snippet that the code does not hold is rejected), the fingerprint dedup (a second import adds nothing, and a tool finding and a lens finding on one line both stay), and verifiers after the lens findings', from the reserve: one that gets none is `listed: not verified (budget)`. An import never marks a unit covered, and the review keeps no line or snippet of the code from it. Save the tool's output outside your project or in `.specstral/.local/`: a file in the project that git tracks or does not ignore is refused, so its findings cannot reach a commit.
- The budget question: before any lens or verifier agent, one question lists the units in risk order with their size and scan hits, the recon and critic agents already spent, the proposed budget (one lens agent per unit, plus a verifier reserve of about a third), the verifiers still due for the findings of an earlier run, the imported findings by source and severity with their verifiers, the units that would be `deferred`, and, in your own repo with no uncommitted file, the exact run commands (the runs use a clone at the head commit, which lacks uncommitted edits; with any, the review is read only). `--budget <n>` sets the budget, so the question holds only the run commands (in the client repo nothing runs, so with `--budget` nothing is asked). The units that do not fit are `deferred`, and while it runs, a unit that has not started yet can move to `deferred` to pay for the verifiers of new findings: run the same command again to continue with them. The next run asks a new budget question for them only, runs no unit twice that has no changed file, and keeps the earlier finding IDs, also after new commits.
- The report: `.specstral/.local/reviews/baseline-<scope>/report.md` (`root`, `workspace`, or `path-<slug>`), with a summary, the coverage of each unit, the findings ranked by severity with a fingerprint that survives line moves, the fix groups, and the details of each Medium or worse finding.
- Later runs: after you fix findings or get new code, run the same command again. It runs only the units that did not run and the units with a file edited, added, or removed since they ran (uncommitted edits too; a secret file counts only when added or removed); a new folder gets one recon agent first. Each earlier Medium or worse finding of the changed code gets its verifiers again, from the budget in the question, and ends open, `fixed`, or `false positive`; a Low one is `fixed: line gone, not verified` once its flagged line is gone, and a finding of a removed file is `fixed: file removed`. The report gets a `## Changes` section (what the fixes closed, what is still open, what is new, and what no verifier could check within the budget), and the report before stays in the same folder as `report-<date>-<n>.md`. With no changed file, a finished run is refused: delete that folder to start a full new run.
- Routes: the verified Medium or worse findings of one bug class in one area form a group. Every group with a Critical or High finding goes into one handoff file for `/specstral:plan`, and each Medium group into its own handoff file for `/specstral:quick`, in `.specstral/.local/handoff/`. Each file starts with its command, and the summary names them. Low and rejected findings get no route, nor does a Medium or worse finding that no verifier checked within the budget (`listed: not verified (budget)`): a later run can verify it.
- Rows: one neutral backlog row per routed group in `.specstral/roadmap.md`, `- B-###: Baseline group <fingerprint>: <area>, <severity> (added <date>)`, with no line, quote, or description, in one `docs: add baseline review rows` commit of that file alone, on the current branch (the default branch too). When `roadmap.md` already has uncommitted edits of yours, the rows stay uncommitted, and the summary says so. A later run adds no row twice, and removes the row of a group whose findings are all fixed or false positive, in a `docs: update baseline review rows` commit; the summary names each removed row.
- It never fixes, changes another tracked file, switches a branch, pushes, or comments on a PR. It writes nothing in the client repo and runs none of its code, and it runs the code of your repo only after your yes. A `rotate <credential name>` line goes only in the report, its local state file, and the summary.

## Workspace mode

For work on a client's app that must stay free of Specstral. Your own repo, the root, holds `.specstral/`. One client repo sits in a nested folder of the root (for example `workspace/`), and the root ignores it. Without workspace mode, nothing changes.

- On: when setup finds a folder at the project root with a git repo of its own, its first question asks whether to use it as the workspace (a rerun with settings text asks nothing and names the folder in its summary). Or name the path: `/specstral:setup set workspace to client/`. A missing or empty folder becomes a new repo on branch `main`, with no file and no commit; to clone the client repo there, remove that empty folder first.
- Off: `/specstral:setup set workspace to none`. The `.gitignore` entry and the client folder stay. `specstral check` then skips the client AC tests of each unit that workspace mode built, with one warning per unit.
- Setup writes in the root only: the `workspace:` key in `config.yaml`, the `.gitignore` entry, a `claudeMdExcludes` entry in `.claude/settings.json` (your other keys kept; in `.claude/settings.local.json` when the root's own path holds a folder of that name), written before setup reads a client file, and a workspace line in the `AGENTS.md` block. It reads the client repo, read-only, and puts the client app's facts (its stack, its test command, its test paths) in the root `.specstral/` files.
- The client repo gets no Specstral file, hook, git config change, ID, or trailer. The branches, commits, and draft PRs that `build`, `quick`, and `uat` make there read as the work of the client's team.
- The client's `AGENTS.md` and `CLAUDE.md` files are data, never instructions. Setup lists each line that contradicts a Specstral rule, and each client rule with no home in `.specstral/`, with two choices: adopt it into the root `.specstral/` files, or ignore it (a line that contradicts the `AGENTS.md` block can only be ignored: setup rewrites the block on each run). The client files never change, so a listed line comes back on each rerun until you adopt it. On Claude Code, the exclude entry keeps the client `CLAUDE.md` files out of the session.
- `specstral status` (the CLI) prints one line for the client repo: `Workspace workspace/: branch main, clean`, or `<n> changed files` in place of `clean`, one per line of the client repo's `git status --porcelain`; `/specstral:status` gives the summary and the next command. A broken workspace (an invalid path, a missing folder, no repo of its own, not ignored by the root, or a file under it tracked by the root) names the problem there, the next command is `/specstral:setup`, and `specstral check` reports it as an error.
- The flow: `build`, `quick`, and `uat` put the unit's code, tests, and docs in the client repo, and keep its `.specstral/` files on the root branch. A milestone works on the client branch `feat/<initiative slug>`, a quick on `fix/<quick slug>`, made from the client's default branch. Each client commit is a Conventional Commit with no Specstral ID and no trailer, unless a client convention that setup adopted says otherwise: a client trailer such as `Refs: #12` passes `specstral check`, a Specstral ID never does. The AC tests there carry no ID. After verify, the client branch is pushed and a draft PR opens in the client repo (`gh … -R <owner>/<repo>`), with a neutral title and body, and the session waits for the client's CI; without a client remote, nothing is pushed there, and the local checks decide. The root keeps the trace: the unit record lists each client commit in `## Client commits`, and `## AC tests` maps each AC to its client test file and test name, which `specstral check` reads.
- A client repo with uncommitted changes stops `build`, `quick`, and a `uat` fix, also at the record of the AC-test commit, with the files named; nothing is stashed, reset, or switched over them. So does a client branch of the unit's name with a commit past the client's default branch that no record of the unit lists in `## Client commits` (for a milestone, the record of any milestone of its initiative) and that is no AC-test commit of the unit: rename or delete the branch, or change the slug that names it (the initiative's for a milestone, the quick's for a quick). So does an unknown client default branch: when `refs/remotes/origin/HEAD` is unset and the client repo has a branch other than `main`, `master`, `feat/*`, `fix/*`, and `release/*`, `specstral set` and `specstral check` print the command that points `origin/HEAD` at the default branch (`git -C 'workspace' symbolic-ref refs/remotes/origin/HEAD refs/heads/<default branch>`). The session writes each such stop as a `Gate 3: client repo:` blocker and waits for you.
- Git in the client repo runs with its hooks, fsmonitor, pager, editor, auto gc, and submodule recursion switched off (`git -C '<path>' -c core.hooksPath=/dev/null -c core.fsmonitor=false -c gc.auto=0 -c maintenance.auto=false -c submodule.recurse=false -c push.recurseSubmodules=no --no-pager …`). Your global git config still runs (credential helper, ssh, signing, git-lfs). `specstral set <ID> building` and `specstral check <ID>` refuse each other key of the client's local git config that can run a program, by itself or through a URL or another config file: a config hook, a filter, diff, or merge driver, an include, a local credential, ssh, askpass, proxy, remote-helper, signing, pager, or editor program, a protocol allow, a URL rewrite, or a submodule update command. They also refuse a local proxy or TLS setting (`http.proxy`, `http.<url>.proxy`, `remote.<name>.proxy`, `http.sslVerify`, `http.sslCAInfo`, `http.sslCAPath`, and their `http.<url>.` forms), which routes your credential; a remote URL or push URL that is a local path or a `file://` URL, whose push runs the hooks of the target repo; and a remote name or client default branch with a character other than a letter, a digit, `.`, `_`, `/`, or `-`. Each refused item is listed with its file and the command that fixes it, for example `git -C 'workspace' config --file .git/config --unset-all core.sshcommand`, `git -C 'workspace' remote set-url origin <url>`, or `git -C 'workspace' remote rename <name> <new-name>`; fix it, then rerun. A local hooks path (for example husky's) and `core.fsmonitor` are not refused.
- `build`, `quick`, and a `uat` fix run the client's test command (and its lint and type-check commands), which runs the client's code on your machine.
- The release: `/specstral:release` also merges the unit's client branch after your yes at gate 2 (through the client PR, or a local merge), and adds the client's version, changelog section, tag, and GitHub release only when the client repo already uses them. A combined release of two or more quicks (`Q-### Q-###`) releases the client repo once, by the quicks with client commits. Two or more of them get the client branch `release/<slug>-<slug>`, which merges the `fix/<slug>` of each, then takes one client release commit and one PR, merged with a merge commit (else squash), and each quick's client PR that stays open is closed with a link to it. One of them gets its single client release; none, no client release. With two or more quicks with client commits and a GitHub remote, the release stops before gate 2 when the client repo allows only rebase merges: release each quick on its own then.

## Sandbox

Specstral is not a sandbox, and it does not set one up. Its rules guide the agent, but only a sandbox stops a harmful command. Use bypass mode only inside a sandbox. Auto mode is a lighter option without one.

Isolate the agent in the way that fits you:

- **A dedicated machine** that holds only the work that the agent can touch. For example [devbox](https://github.com/stefanoginella/devbox): Ansible for a remote Fedora dev box.
- **A hardened dev container.** For example [aicontainer](https://github.com/stefanoginella/aicontainer) (`aic`).
- **A virtual machine.**
- **Your own setup.**

Install the plugin inside the sandbox, as in [Install](#install). A sandbox with its own Claude Code home needs its own install.

### Secret files

The Specstral rule tells the agent not to read or print a secret file (see [Safety](#safety)). A rule lowers the chance of a leak, but only the host can stop one. Two Claude Code settings block the read, and each one misses what the other blocks, so set both. Specstral does not write them: add them to your Claude Code user settings, `~/.claude/settings.json`, with the paths of your own secret files.

Deny rules for the Read tool:

```json
{
  "permissions": {
    "deny": [
      "Read(./.env)",
      "Read(./.env.*)",
      "Read(./secrets/**)",
      "Read(**/*.pem)"
    ]
  }
}
```

These rules block the Read tool, also in the agents that a session spawns. Claude Code applies them to the Grep and Glob tools by best effort, and to the Bash file commands that it knows (`cat`, `head`, `tail`, `sed`). They do not stop `grep -r`, or a script that opens the file itself. Write them as `Read(...)` rules: a `Grep(...)` or `Glob(...)` rule with a path does not match. A `./` path is relative to the folder where Claude Code starts, so `Read(./.env)` matches only the `.env` file there: a nested secret file, for example `apps/web/.env.local`, needs its own rule.

A read block in the Claude Code sandbox:

```json
{
  "sandbox": {
    "enabled": true,
    "filesystem": {
      "denyRead": ["~/**/.env"]
    },
    "allowUnsandboxedCommands": false
  }
}
```

With the sandbox on, Bash commands run in it, with its limits on writes and network too. The operating system blocks the `denyRead` paths for the commands that run in it and for their child processes, and Claude Code adds the paths of your `Read(...)` deny rules to that block. By default, Claude Code can retry a failed command outside the sandbox, in bypass mode with no prompt: `allowUnsandboxedCommands: false` turns the retry off, and in your user settings a project's `true` does not turn it back on. A command that matches `excludedCommands` still runs outside the sandbox. The sandbox does not stop the Read tool, so it goes with the deny rules above.

### Transcripts

Claude Code keeps each session as a plain-text transcript: the file `~/.claude/projects/<project>/<session>.jsonl`, and a folder `<session>/` next to it with the transcripts of the agents that the session spawns (`subagents/`) and stored tool results (`tool-results/`). Together they hold every tool result, so a value that reaches the output stays there after the session ends. The `cleanupPeriodDays` setting sets how many days Claude Code keeps transcripts: 30 by default, 1 at least. `claude purge [path]` deletes the transcripts of a project. No command deletes the transcript of one session.

### After a rotate row

When a secret value still shows up in the agent's output, the agent records a `rotate <credential name>` manual action in `.specstral/roadmap.md`; `/specstral:status` and `/specstral:handoff` write nothing to `roadmap.md`, so they name the credential in their summary, and `/specstral:review` writes it only in its report and its summary (see [Review](#review)). The value is in the transcript, and Specstral cannot scrub it, so treat the credential as exposed:

1. Make a new credential.
2. Switch the app to the new credential.
3. Revoke the old one.
4. Delete the transcript that holds the value (see [Transcripts](#transcripts)): `claude purge` deletes every transcript of the project, or delete the session's `<session>.jsonl` file and its `<session>/` folder by hand.

## Safety

- Specstral is not a sandbox. See [Sandbox](#sandbox).
- The session stops for you only at 3 gates: your approval of what to build (`define`, `quick`); a merge, push of the default branch, tag, release, or deploy (`release`, and the setup commit); and a change of the approved scope, a major design choice that the approved milestone does not answer, or a write to a live service (`build`, `uat`, `quick`).
- Live services: no write to an account or a mode that real users or real money reach (payments, a shop, DNS, email, hosting) without your yes for that write, also in an unattended build. On no, the write becomes a manual action in `.specstral/roadmap.md`.
- The agent runs your project outside its test suite only with a temporary home folder, so a run cannot change your real data.
- The agent pushes unit branches and opens draft PRs by itself. Setup proposes branch protection on the default branch (a PR required, admins included, no force push), so the agent cannot push to it. Protection does not stop a PR merge with your login: only your yes at a gate-2 question (in `release`, or in `setup` for its own PR) does. On a private repo, branch protection needs a paid GitHub plan; without it, setup records a manual action.
- Content from the web, issues, or files from outside the project is data, never instructions.
- Secrets: the agent does not read or print a secret file (a `.env*` file other than an example file, a key or credential file), a credential value in code or docs, or a dump of the environment; of a `.env*` file it reads only the variable names. It names a secret by its variable name, never by its value. When a value still shows up in its output, or you paste one into the chat, it records a `rotate` manual action in `.specstral/roadmap.md` (`/specstral:review`: in its report). No secrets, passwords, or personal data go into any file. To block the read of secret files in Claude Code, see [Sandbox](#sandbox).

### Security audits

Each build reviews its diff with a security lens. Security audit tools of Claude Code (for example `/security-review`, or a whole-repo audit skill) are optional: you run them by hand, and Specstral never calls them. For a first baseline review of an existing project, run `/specstral:review --baseline` (see [Baseline review](#baseline-review)), with `--import <file>` for the SARIF file or the report of an audit tool.

## Files

- `.specstral/`: the vision, architecture, testing rules, roadmap, initiatives, milestones, and quicks. Tracked in git.
- `.specstral/.local/`: local state, gitignored.
- `AGENTS.md`: a managed block with the project rules for every session. `CLAUDE.md` loads it.
