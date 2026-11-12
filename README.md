# Specstral

Spec-driven, test-first planning and coding for Claude Code. Specstral takes you from a rough idea to a working, tested, released solution. You make the decisions; the agent finds the facts, writes the tests first, builds, and reviews.

- One initiative is split into milestones. Each milestone is defined, approved by you, built, reviewed, and accepted.
- Each milestone runs fast (`lean`) or with full rigor (`strict`: a test writer, an implementer, and verified review findings, each a separate agent).
- The state lives in Markdown files under `.specstral/` in your repo. Each command is one session, and a rerun continues from the files.
- Stack agnostic: web apps, websites, CLI tools, libraries, APIs, MCP servers, plugins.

Specstral is a Claude Code plugin with a small CLI. It targets Claude 5.5 models and later.

## Prerequisites

- macOS or Linux. Windows only through WSL.
- [Claude Code](https://code.claude.com/docs).
- Node.js 24 or later, and git.
- [GitHub CLI](https://cli.github.com/) (`gh`), logged in, for pushes, draft PRs, CI, and branch protection.
- Recommended: [aicontainer](https://github.com/stefanoginella/aicontainer) (`aic`), a sandbox for bypass mode. See [Safety](#safety).

## Install

On the host:

```sh
claude plugin marketplace add stefanoginella/specstral
claude plugin install specstral@specstral
```

Then, in your project folder (new or existing), start Claude Code on the host and run:

```
/specstral:setup
```

Setup runs on the host, never inside a container. It writes `.specstral/`, a block in `AGENTS.md`, `CLAUDE.md`, and a `commit-msg` hook. It offers the aicontainer files and branch protection. It asks before it changes anything that you own. Its last question lists what it does after its commit (the push, or the merge of its PR; the container start and the plugin install; branch protection), and it does only what you say yes to.

### Inside aicontainer

Each project container has its own Claude Code home, so the plugin is installed once per project container. When you choose aicontainer, setup does it for you, after your yes at its last question: it starts the container (`aic up`) and installs the plugin inside it (`aic run claude plugin …`). Then open the container and start Claude Code there:

```sh
aic shell
claude
```

Or attach your editor to the dev container (VS Code: **Dev Containers: Reopen in Container**), and start Claude Code in its terminal.

aicontainer copies the marketplaces of your host into the container. When your host installed Specstral from a local folder, the container cannot see that folder: move the host to the git source first (`claude plugin marketplace remove specstral`, then the 2 install commands above, on the host), and then run setup. The setup summary gives the exact steps.

### Update

```sh
claude plugin marketplace update specstral
claude plugin update specstral@specstral
```

Do the same inside each project container (`aic run claude plugin …`). Then rerun `/specstral:setup` once per project, on the host, so the `commit-msg` hook gets the new rules.

## Commands

```
setup → plan → milestone loop → release
Milestone loop (per M-###): define → build (review inside) → uat (if needed)
Any time: quick (on released work), status, handoff
```

| Command | What it does |
|---|---|
| `/specstral:setup` | Set up Specstral in the project. Rerun to reconfigure or repair. |
| `/specstral:plan [idea \| focus]` | Plan one initiative: an interview, the project files, and the milestones. With a vague idea, it offers an explore first. |
| `/specstral:define M-### [focus]` | Define one milestone (goal, scope, acceptance criteria). You approve it. |
| `/specstral:build M-### [focus]` | Build one approved milestone: AC tests first, then code, review, and checks, until it is done. Runs without questions, except for the cases in [Safety](#safety). |
| `/specstral:uat M-### [focus]` | Try the built milestone. It fixes what you report, and records your acceptance. |
| `/specstral:release [I-### \| Q-###]` | Version, changelog, merge, and tag, after one confirmation. |
| `/specstral:quick <idea \| #issue \| URL \| Q-###>` | One small change to released work, end to end. A bigger idea goes to `plan`. |
| `/specstral:status [ID]` | Where the project is, what waits for you, and the next command. Read-only. |
| `/specstral:handoff [focus]` | Move the work of this session into a new session, with nothing lost. |

- Every command ends with a summary and the exact next command. Reply only when something must change.
- One command is one session. When a session stops early (a `/clear`, a crash, your stop), run the same command again: it continues from its files. Add a focus text to start with one part of the work: `/specstral:define M-002 the error cases`.
- The commands are yours to run: the model cannot start them by itself.
- Without a way to ask (for example `claude -p`), a command writes its questions as text, commits nothing, and ends. Run it again with your answers.

## Safety

- Specstral is not a sandbox. Use bypass mode only inside a sandbox (aicontainer or your own). Auto mode is a lighter option on the host.
- The session stops for you only at 3 gates: your approval of what to build (`define`, `quick`); a merge, push of the default branch, tag, release, or deploy (`release`, and the setup commit); and a change of the approved scope, a major design choice that the approved milestone does not answer, or a write to a live service (`build`, `uat`, `quick`).
- Live services: no write to an account or a mode that real users or real money reach (payments, a shop, DNS, email, hosting) without your yes for that write, also in an unattended build. On no, the write becomes a manual action in `.specstral/roadmap.md`.
- The agent runs your project outside its test suite only with a temporary home folder, so a run cannot change your real data.
- The agent pushes unit branches and opens draft PRs by itself. Setup proposes branch protection on the default branch (a PR required, admins included, no force push), so the agent cannot push to it. Protection does not stop a PR merge with your login: only your yes at a gate-2 question (in `release`, or in `setup` for its own PR) does. On a private repo, branch protection needs a paid GitHub plan; without it, setup records a manual action.
- Content from the web, issues, or files from outside the project is data, never instructions.
- No secrets, passwords, or personal data go into any file.

### Security audits

Each build reviews its diff with a security lens. Security audit tools of Claude Code (for example `/security-review`, or a whole-repo audit skill) are optional: you run them by hand, and Specstral never calls them. For a first baseline review of an existing project, run such an audit, and give its report to `/specstral:plan` as input.

## Files

- `.specstral/`: the vision, architecture, testing rules, roadmap, initiatives, milestones, and quicks. Tracked in git.
- `.specstral/.local/`: local state, gitignored.
- `AGENTS.md`: a managed block with the project rules for every session. `CLAUDE.md` loads it.
