# Specstral

**Spec-driven, test-first development with Claude Code, for the one person who makes the calls.**

[![check](https://github.com/stefanoginella/specstral/actions/workflows/check.yml/badge.svg)](https://github.com/stefanoginella/specstral/actions/workflows/check.yml)
[![release](https://img.shields.io/github/v/release/stefanoginella/specstral)](https://github.com/stefanoginella/specstral/releases)
[![license: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

> [!WARNING]
> **Early, and under heavy development.** Specstral works, and it builds itself, but parts are still rough, and commands, files, and flows can change from one version to the next. Read the [changelog](CHANGELOG.md) before you update, and the [roadmap](.specstral/roadmap.md) for what comes next.

You don't need Specstral. Frontier models can plan, code, test, and ship without any framework. But ask twice and you get two different processes. One session writes the tests first, and the next forgets. One asks about the edge cases, and the next guesses. The decisions live in a chat that is gone after `/clear`.

Specstral gives the work the same shape every time: from a rough idea to a working, tested, released solution. You make the decisions. The agent finds the facts, writes the tests first, builds, reviews, and releases.

- **One workflow, every time.** Idea, plan, milestones, then define, build, release. Each step is a command with the same inputs, outputs, and checks.
- **Your decisions, not your time.** The agent interviews you only on decisions, each question with a recommended answer and its reason. It looks up the facts itself: your code, versions, docs.
- **Tests before code.** Acceptance tests come from the spec you approved. They are run, seen red, and committed before any production code. The builder never edits them, and a check in the CLI catches a change that has no new approval in the spec.
- **Reviews that check themselves.** Review lenses (spec, correctness, security, simplicity, tests, and more) look at each diff, and verifier agents test the findings against the code before anything gets fixed. In a build, quick, or uat, reports of the same defect are grouped, so that it is checked and fixed once. There, one agent, the [review lead](docs/commands.md#how-commands-work), runs the whole review with its fixes, so your session stays smaller. In a `design` milestone, and in a small quick whose code the session writes, no lead runs, and the session runs the review itself.
- **Memory in files, not in the chat.** Specs, decisions, and progress are Markdown files in `.specstral/`, in git. Each command is a fresh session that picks up where the last one stopped.
- **Rules in code, not only in prompts.** A small CLI owns the states and IDs and refuses steps out of order. A `commit-msg` hook checks every commit message, and a `Refs:` trailer traces each change to its acceptance criteria.
- **Releases included.** Version, changelog, merge, tag, and GitHub release, after one yes.

## Who it's for

**A single director.** Specstral is for one person who sets the vision and makes every decision, usually a solo developer. A small team can use it, but it assumes one person at the wheel.

**Not an autopilot.** Specstral is not for fully automated or unattended development. It will not turn a one-line prompt into a shipped product while you look away. You start each command, approve each spec, and say yes to each merge. In between, the agent works on its own: a build runs from the first test to green CI without questions, unless it reaches one of the [three gates](#safety).

**Opinionated, and the opinions are mine.** Specstral is my own take on the ideas behind [Spec Kit](https://github.com/github/spec-kit), [BMAD Method](https://github.com/bmad-code-org/BMAD-METHOD), [GSD](https://github.com/open-gsd/gsd-core), and [Superpowers](https://github.com/obra/superpowers), shaped by how I like to work: decisions up front, tests first, small sessions, everything in git. If it doesn't fit your way of working, try those. They are good.

## Install

Prerequisites:

- macOS or Linux. Windows only through WSL.
- [Claude Code](https://code.claude.com/docs), with Claude 5.5 models or later.
- Node.js 24 or later, and git 2.38 or later.
- [GitHub CLI](https://cli.github.com/) (`gh`), logged in, for pushes, draft PRs, CI, branch protection, and the review of a PR (`/specstral:review`).
- Recommended: a sandbox of your choice. See [Sandbox](#sandbox).

Install the plugin where you run Claude Code: on your machine, or inside your sandbox.

```sh
claude plugin marketplace add stefanoginella/specstral
claude plugin install specstral@specstral
```

Then, in your project folder (new or existing), start Claude Code and run:

```text
/specstral:setup
```

To change a setting later, rerun setup with the change in words, for example `/specstral:setup set default_rigor to strict`. What setup does, in detail: [docs/commands.md](docs/commands.md#setup).

### Update

```sh
claude plugin marketplace update specstral
claude plugin update specstral@specstral
```

Do this in each place where you installed the plugin. Then rerun `/specstral:setup` once per project, so the `commit-msg` hook gets the new rules and the Specstral block of `AGENTS.md` gets the new text. When that block is out of date, `specstral status` prints a `Setup:` line that asks for this rerun.

## Commands

| Command | What it does |
|---|---|
| `/specstral:setup [settings]` | Set up Specstral in the project, or change a setting. Rerun to repair. |
| `/specstral:plan [idea \| focus]` | Plan one initiative: an interview, the project files, and the milestones. With no input and no initiative in flight, it plans the first initiative row of the roadmap's Next, else asks for the idea; an initiative in flight is planned from its branch ([details](docs/commands.md)). |
| `/specstral:define M-###` | Define one milestone: goal, scope, acceptance criteria. You approve it. |
| `/specstral:build M-###` | Build an approved milestone: AC tests first, then code, review, and checks. |
| `/specstral:uat M-###` | Check what no test, eval, or session check can prove, fix what you report, and record your acceptance. Before the release, also [try a done milestone by hand](docs/commands.md#try-a-done-milestone-by-hand). |
| `/specstral:release [I-### \| Q-### …]` | Version, changelog, merge, tag, and GitHub release, after one confirmation. |
| `/specstral:quick [<idea \| #issue \| URL>]` | One small change to released work (a fix, a minor feature, an issue), end to end. With no input, it takes the first `Quick:` row of the roadmap. |
| `/specstral:triage [--all \| <text \| file \| #issue \| issue URL>]` | Order the roadmap: questions first only when the order needs your answer, then one proposal of the Next rows (a Later row can move up, an initiative row down to Later), the results of a check of old backlog rows, the related backlog rows to merge, and the rows to reject (backlog or Later), one question, and one commit of `roadmap.md` on the default branch that lists its changes. With an input, it first routes each idea of it, and records a kept idea as a backlog row with its source. With `--all`, it only checks the backlog: every row that needs a check, in one proposal, with no new order. |
| `/specstral:review [target]` | Review any code, read-only, into a local report: a unit, PR, branch, commit, or path. `--baseline` reviews the whole repo by risk. |
| `/specstral:status [ID]` | Where the project is, what waits for you, and the next command. |
| `/specstral:handoff [focus]` | Move the work of this session into a new one, with nothing lost. |

Every argument, flag, and rule: [docs/commands.md](docs/commands.md).

## A walkthrough

Say you want a small CLI that saves bookmarks and exports them as an HTML page. Run each command in a fresh Claude Code session.

1. `/specstral:setup`, once per project. It writes `.specstral/`, a block in `AGENTS.md` and `CLAUDE.md`, and a `commit-msg` hook, and it asks before it changes anything you own. In an existing project, it reads your code and asks you only to confirm what it found.
2. `/specstral:plan a CLI that saves bookmarks and exports them as an HTML page` plans one initiative. The agent interviews you in batches of up to 4 questions. Reply with letters (`1A 2B`) or in your own words. You can also leave questions to the agent in your own words, and the plan summary lists each decision, also the ones it made for you. Got only a vague idea? It offers an explore first. The plan ends with the initiative split into milestones. In a new project, the first is usually a `guard` milestone (lint, type checks, CI), and the next a thin end-to-end slice.
3. `/specstral:define M-001` defines one milestone: the goal, the scope, and the acceptance criteria. The approval question also shows the major technical choices that your project files leave open and the expected reviews, and you can change them there. You approve it, and the CLI records a hash of the approved spec. A later edit needs a new approval, and the amendments of the spec show each one.
4. `/specstral:build M-001` builds it. In a project with code, an explorer agent first reads the code and saves a map of it for the agents that write (not in a `design` or `spike` milestone). In a `feature` milestone, the AC tests come first, red and committed. Then come the code, the review, and the real checks (tests, lint, types, build, `specstral check`), plus the session checks of an AC with a tool that `testing.md` names (a CLI, an MCP, a local environment). Last, the agent pushes the branch, opens a draft PR, and waits for CI. Each milestone runs `lean` (one test writer, one implementer per 8 ACs, one combined review, plus a documentation review when the change is one a user sees) or `strict` (an implementer per task, a lens per concern, verifiers, and a verify agent). In both, one agent, the review lead, runs the review and starts its agents, and one more groups the review findings that report the same defect.
5. `/specstral:uat M-001`, only when something needs a person: a design, a feel, an email in a real inbox. The agent fixes what you report and records your acceptance. You can also run it on any `done` milestone before the release, to [try it by hand](docs/commands.md#try-a-done-milestone-by-hand).
6. `define` and `build` again (and `uat` when needed) for each next milestone: `M-002`, `M-003`, and so on.
7. `/specstral:release I-001` releases the initiative: version, changelog, merge, tag, and GitHub release, after one confirmation. With a GitHub remote, the PR merges only after CI passes, and the merged branches are deleted.

The work doesn't stop at the release:

- `/specstral:quick` takes any small change to released work from your words to a tested, reviewed change, ready for `release`. Start it from an idea in your words, a GitHub issue (`#42`), the URL of an issue or a page, or a review report. A quick holds at most 6 ACs: with 4 to 6, or a new interface that you insist on, it interviews you first (for the interface, its shape, as options with their trade-offs). After your approval of a 4-to-6-AC quick, run `/specstral:quick Q-###` in a new session to build it. A `feature` quick (the default type) can also fix up to 3 old bugs of the same kind in the files that it changes, without a question ([which ones](docs/commands.md#how-commands-work)). A bigger idea goes to `plan`.
- `/specstral:triage` orders the roadmap: run it when the backlog grows, before you pick the next quick or plan. It asks only what the order needs, proposes the Next rows, the merges, and the rows to reject (with a `.specstral/vision.md`, it routes each idea and row by it), and commits the order on your yes, with a message that lists each change. Each run also checks up to 10 old backlog rows against the code of the default branch (in workspace mode, that of the client repo), and proposes to remove the ones that are done, no longer true, a duplicate, or not worth a row, each with its proof; [an idea of yours and a planned row](docs/commands.md#how-commands-work) leave only as done, no longer true, or a duplicate. For a long backlog, run `/specstral:triage --all` once: it checks every row that needs it in one proposal, and changes no order; a normal run after it orders the Next rows. Rows of any other roadmap section, such as an old `## Deferred`, move to the backlog with your yes. Give it an outside idea (text, a file, or a GitHub issue) to keep it for later, with its source, without building it.
- `/specstral:review` reviews any code, read-only, built with Specstral or not: a unit, a PR, a branch, a commit or range, or a folder. With `--baseline`, it reviews a whole existing repo by risk.

Milestones have a type: `feature` (tests first), `guard` (tooling and CI), `spike` (answer an unknown, no code kept), `docs`, and `design` (HTML mockups and design tokens, with 2-3 directions to pick from).

Want to see the files of a real project? This repo is built with Specstral: browse [`.specstral/`](.specstral/).

## Things to know

- **One command, one session.** Each command ends with a summary whose last line is the next command: run it in a new session. When a session stops early (a `/clear`, a crash, your stop), run the same command again, and it continues from its files.
- **A long session keeps its place.** When Claude Code replaces a long conversation with a summary (a compaction), two hooks of the plugin help the work go on. One asks for a summary that keeps your answers and the open questions, and the other tells the agent where the work is and which files to read again. They act only in a project that Specstral set up. When the summary does not hold your exact answer to a gate, the agent can ask you that gate again.
- **You drive.** The commands are yours to run: the model cannot start them by itself.
- **Three gates.** The agent stops for you only to approve what to build, to merge or release, and when the approved scope must change, a change can make an acceptance criterion weaker, or the agents cannot finish a part of the work. See [Safety](#safety).
- **The files are the state.** Only the CLI changes states and IDs. Don't edit the `status:`, `spec_hash:`, or `ac_test_commits:` lines by hand. `specstral status` shows where you are.
- **AC tests are fixed.** After the AC-test commit, an AC test changes only with a new approval in the spec. The agent makes a safe change without your yes: it corrects a wrong test, makes a criterion stricter or clearer, or adds a missing case inside the approved goal and scope. The summary and the release list name each one. A change that makes a criterion weaker, has an unclear effect, or is outside the approved goal or scope needs your yes, and the agent asks for it at the end, after all other work. While a weaker change waits with a failing test, nothing is pushed.
- **Unfinished work stays open.** When the agents of a `build` or `quick` cannot finish a criterion or a task, they try at most 2 more times, and go on with the rest. After all other work, the agent shows you the failing check and what was tried, and asks you: give a hint for a new try, change the criterion, or leave it open. Nothing is pushed while its check fails. A rerun asks you again before it tries again. In a small `quick`, the session writes the code itself, without these tries: a check that stays red becomes a blocker.
- **Agents cost tokens.** `strict` milestones and baseline reviews run more agents than `lean` ones. Each review with a review lead also runs that agent, in `lean` too, by default at `opus high`. A `triage` starts one or two agents when old backlog rows need a check; `triage --all` starts one per about 20 rows, and one more for a second look. Set the model and effort of each agent role in `.specstral/config.yaml` (`agents:`).
- **GitHub first.** Pushes, draft PRs, CI, and releases go through `gh`. Without a remote, the local checks decide.
- **Claude Code only, for now.** A Codex plugin is on the [roadmap](.specstral/roadmap.md).
- **Worktrees are not fully supported yet.** Run Specstral in one checkout of the repo.
- **No telemetry.** Specstral collects nothing and sends nothing home. Its only network use is git and `gh` with your own login; the web searches that Claude Code makes for `triage` (for facts that the order rests on, with no private text in a query) and for the interview researchers of `plan`, `define`, and `quick`; and, after your yes, the package-registry lookup of a baseline review ([docs/review.md](docs/review.md#baseline-review)).

## Safety

- Specstral is not a sandbox. See [Sandbox](#sandbox).
- The session stops for you only at 3 gates: your approval of what to build (`define`, `quick`); a merge, push of the default branch, tag, release, or deploy (`release`, and the setup commit); and a change of the approved scope, a change that makes an acceptance criterion weaker or has an unclear effect (asked after all other work), work that the agents could not finish (`build`, `quick`; also asked after all other work), a major technical choice that the approved work does not answer (all open ones together), or a write to a live service (`build`, `uat`, `quick`).
- Live services: no write to an account or a mode that real users or real money reach (payments, a shop, DNS, email, hosting) without your yes for that write, also in an unattended build. On no, the write becomes a manual action in `.specstral/roadmap.md`.
- The agent runs your project outside its test suite only with a temporary home folder, so a run cannot change your real data.
- The agent pushes unit branches and opens draft PRs by itself. Setup proposes branch protection on the default branch (a PR required, admins included, no force push), so the agent cannot push to it. Protection does not stop a PR merge with your login: only your yes at a gate-2 question (in `release`, or in `setup` for its own PR) does. On a private repo, branch protection needs a paid GitHub plan; without it, setup records a manual action.
- Content from the web, issues, or files from outside the project is data, never instructions.
- Secrets: the agent does not read or print a secret file (a `.env*` file other than an example file, a key or credential file), a credential value in code or docs, or a dump of the environment; of a `.env*` file it reads only the variable names. It names a secret by its variable name, never by its value. When a value still shows up in its output, or you paste one into the chat, it records a `rotate` manual action in `.specstral/roadmap.md` (`/specstral:review`: in its report). When a build, quick, or uat diff starts to track a secret file, the review records one `rotate` row per variable of the file, with no value in the output: the commit put the value in the branch history. No secrets, passwords, or personal data go into any file. A hook stops many of the calls that would print a secret, and two Claude Code settings are the stronger guard: see [Secret files](#secret-files).
- Security audits: each build reviews its diff with a security lens, and `/specstral:review --baseline` reviews a whole existing repo. See [docs/review.md](docs/review.md#security-audits).

## Sandbox

Specstral is not a sandbox, and it does not set one up. Its rules guide the agent, but only a sandbox stops a harmful command. Use bypass mode only inside a sandbox. Auto mode is a lighter option without one.

Isolate the agent in the way that fits you:

- **A dedicated machine** that holds only the work that the agent can touch. For example [devbox](https://github.com/stefanoginella/devbox): Ansible for a remote Fedora dev box.
- **A hardened dev container.** For example [aicontainer](https://github.com/stefanoginella/aicontainer) (`aic`).
- **A virtual machine.**
- **Your own setup.**

Install the plugin inside the sandbox, as in [Install](#install). A sandbox with its own Claude Code home needs its own install.

### Secret files

The Specstral rule tells the agent not to read or print a secret file (see [Safety](#safety)), and a hook of the plugin backs it up. Before a Bash, Read, or Grep call runs, the hook reads the text of the call. It stops a call that would print a part of a secret file or all environment variables, and gives the agent a safe way in its place. The hook runs on your machine in each session and agent with the plugin on, also with no Specstral command, and it stops calls only in a project that Specstral set up. A command that prints nothing of the file, such as `ls -l .env` or `cp .env.example .env`, still runs.

The hook is a guard against a habit, not a sandbox: an agent often looks at `.env` first to learn how a project works, and the hook stops that look. It lets these calls run:

- A secret file that the text of the call does not show: inside a script, or in a folder that a recursive search reads. The hook opens no file that the call names.
- A secret file behind a variable, also when the call itself gives the variable its value (`f=.env; cat "$f"`).
- A command that prints one variable by its name (`echo "$API_KEY"`, `printenv API_KEY`).
- A command in a shell in a container.
- A call that the hook cannot read.

The hook has no switch. When it stops a call that you want, run the command in your own terminal.

So also set the stronger guard, in the host. Two Claude Code settings block the read, and each one misses what the other blocks, so set both. Specstral does not write them: add them to your Claude Code user settings, `~/.claude/settings.json`, with the paths of your own secret files.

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

### Git worktrees

To check a fix or an older commit, the agents run it in a temporary git worktree in `.specstral/.local/tmp/`, and remove it after the run. The Claude Code sandbox blocks `git worktree add` with "Operation not permitted". An agent then works without the worktree, or asks to run the command outside the sandbox. To let it run, add this entry to your user settings:

```json
{
  "sandbox": {
    "excludedCommands": ["git worktree *"]
  }
}
```

These commands then run with no sandbox limits. The entry works only for a relative path with no `..`, the form that the agents use for your project. In [workspace mode](docs/workspace-mode.md), a worktree of the client repo needs another form of the command, which stays in the sandbox.

### Transcripts

Claude Code keeps each session as a plain-text transcript: the file `~/.claude/projects/<project>/<session>.jsonl`, and a folder `<session>/` next to it with the transcripts of the agents that the session spawns (`subagents/`) and stored tool results (`tool-results/`). Together they hold every tool result, so a value that reaches the output stays there after the session ends. The `cleanupPeriodDays` setting sets how many days Claude Code keeps transcripts: 30 by default, 1 at least. `claude purge [path]` deletes the transcripts of a project. No command deletes the transcript of one session.

### After a rotate row

When a secret value still shows up in the agent's output, the agent records a `rotate <credential name>` manual action in `.specstral/roadmap.md`; `/specstral:status` and `/specstral:handoff` write nothing to `roadmap.md`, so they name the credential in their summary, and `/specstral:review` writes it only in its report and its summary (see [Review](docs/review.md)). The review of a build, quick, or uat also records one row per variable when the unit's diff starts to track a secret file, though no value showed up in the output. The value is in the transcript, or in the branch history, and Specstral cannot scrub either, so treat the credential as exposed:

1. Make a new credential.
2. Switch the app to the new credential.
3. Revoke the old one.
4. Delete the transcript that holds the value (see [Transcripts](#transcripts)): `claude purge` deletes every transcript of the project, or delete the session's `<session>.jsonl` file and its `<session>/` folder by hand.
5. Delete the saved results of the agents that hold the value: the files of the unit in `.specstral/.local/results/<ID>/`, or the whole folder of the unit when it is released. Specstral redacts only the usual forms of a credential there. While the unit is `building`, first check that each finding has its row in `## Findings` and that each open point of the other results is in the unit's record, then delete the whole folder: `state.json` holds the texts too.
6. For a tracked secret file: after the rotation, remove the value from the branch history. The agent pushed the unit branch with its draft PR, and no Specstral step rewrites a commit: rewrite the branch without the file and force-push it, or delete the branch on the remote and close its PR.

## Files

- `.specstral/`: the vision, architecture, testing rules, roadmap, initiatives, milestones, and quicks. Tracked in git.
- `.specstral/.local/`: local state, gitignored. It also holds the [results of the agents](docs/commands.md#how-commands-work) of each build, quick, and uat until the release of that work.
- `AGENTS.md`: a managed block with the project rules for every session. `CLAUDE.md` loads it.

## Documentation

- [Commands](docs/commands.md): every command, its arguments, and how setup, questions, and reruns work.
- [Review](docs/review.md): the review of a PR, branch, or path, and the baseline review of a whole repo.
- [Workspace mode](docs/workspace-mode.md): work on a separate repo that must stay free of Specstral, with the plan in your own repo.
- [Changelog](CHANGELOG.md) and [roadmap](.specstral/roadmap.md).
- [`.specstral/`](.specstral/): the spec of Specstral itself, written and built with Specstral.

## Feedback

Questions go to [Discussions](https://github.com/stefanoginella/specstral/discussions), and bug reports and ideas to [issues](https://github.com/stefanoginella/specstral/issues/new/choose). Specstral follows my own workflow, so not every feature request will fit. Before a pull request, read [CONTRIBUTING.md](CONTRIBUTING.md). Report a security problem privately: [SECURITY.md](SECURITY.md).

## License

[MIT](LICENSE)
