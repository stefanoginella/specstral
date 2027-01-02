# Architecture

## Target

- Specstral: a Claude Code plugin with a small CLI, for solo developers ([vision](vision.md)).
- v0.1.0: Claude Code plugin only. Target models: Claude 5.5 and later.
- Distribution: a git marketplace (`.claude-plugin/marketplace.json`, `source: "./plugin"`). Private first, public later.

## Stack

- TypeScript on Node ≥ 24 (`package.json` `engines`), type check with `tsc --noEmit`.
- The CLI bundle `plugin/bin/specstral`, built by `scripts/build.ts`: [CLI](architecture/cli.md).

## Structure

| Path | Content |
|---|---|
| `plugin/` | Everything shipped to users: `.claude-plugin/plugin.json`, `skills/`, `agents/`, `hooks/`, `references/`, `templates/`, `bin/` |
| `plugin/bin/specstral` | The built CLI bundle, committed |
| `.claude-plugin/marketplace.json` | Marketplace entry, `source: "./plugin"` |
| `src/` | CLI source (TypeScript) |
| `test/` | CLI and hook unit tests |
| `evals/` | Plugin eval suite and the sample project fixture ([evals](architecture/evals.md)). Why here: `--eval-dir` cannot leave the plugin root, and `plugin/` ships to users |
| `scripts/` | Build, prompt lint, budget checks, the count of backlog rows (`count-backlog-rows.ts`, I-009 D-14), the size of the saved sessions (`measure-sessions.ts`, I-010 D-03); `eval-tools/`, a dev-only plugin that the eval cases load for its `bin/`, and `eval-tools-noask/`, its `bin/git` alone |
| `.specstral/` | The Specstral files of this repo: the product contracts in `architecture/`, the plans, and the tests |
| `README.md` | The user docs entry point: what Specstral is, a walkthrough, install, prerequisites, the commands, safety, sandbox options. The prompt lint checks that it names each command, and that each relative link of it and of `docs/` has its file and heading. Not in `plugin/`. Why: GitHub shows the root README, and a second copy drifts |
| `docs/` | The user reference that the README links to: `commands.md` (every command, setup in detail), `review.md` (ad-hoc and baseline review), `workspace-mode.md`. The prompt lint checks that the row of each command in `commands.md` names each argument and flag of the `Usage:` line of its skill. Each fact in one file: the README summarizes and links, never copies. Why: a short README for new users, and one home per detail |
| `LICENSE` | MIT ([vision](vision.md)) |

- Plugin layout: commands are skills, `skills/<command>/SKILL.md`; the folder name is the command name. Agents ship in `agents/`. Shared reference files ship in `references/`; skills read them through `${CLAUDE_PLUGIN_ROOT}/references/…`. Templates ship in `templates/`.
- The plugin version (SemVer, in `plugin.json` only) is the CLI version.

## Boundaries

- Skills, agents, and references call the CLI (`specstral`, on the PATH from `plugin/bin/`) for every state change; they never import `src/`.
- `src/` reaches users only through the bundle.

## Data storage

- None of its own: the CLI reads and writes the `.specstral/` files and the git state of the user's project: [project files](architecture/project-files.md).
- Workspace mode (optional): also the git state of one client repo at the `workspace:` path of `config.yaml`, where Specstral writes no file of its own: [workspace mode](architecture/workspace.md).

## Access

- None: a local plugin and CLI for one user, with no sign-in.

## Environments

- Platforms: macOS and Linux. Windows only through WSL.
- Prerequisites on the user's machine: Node ≥ 24, git ≥ 2.38 (`git merge-tree --write-tree`, the trial merge of a combined release, M-024 D-06). `gh` for PRs and CI.
- Users install the plugin from the marketplace (`README.md` `## Install`).

## External services

- GitHub, through `gh` and git, with the user's login: the remote, PRs, releases, CI, and the read of one issue as a triage input (`gh issue view`, read only, its text data: [commands](architecture/commands.md) `## triage`, M-032). No test mode: a push to `main`, a tag, or a release waits for the user's yes.
- The npm and PyPI registries (`registry.npmjs.org`, `pypi.org`), read only: `specstral baseline lookup` sends the names of a reviewed project's direct dependencies, only after the user's yes in the baseline question ([checklist](architecture/ai-checklist.md) `## Registry lookup`). No write, so no test mode; the tests use a stub (`SPECSTRAL_NPM_REGISTRY`, `SPECSTRAL_PYPI_REGISTRY`).
- Claude Code (`claude plugin eval`, `claude plugin validate`, `claude plugin details`): the eval runs use the paid API with the user's login. No test mode: each eval run waits for the user's cost cap.

## Background work

- CI (`.github/workflows/check.yml`) runs the free checks of `npm run check` on each PR to `main` and on each push to `main`, on Node 24, one run per head (none for a close commit with the skip marker, Q-041): `npm run check:static` in one job, and `npm test` in 4 parallel shards (`node --test --test-shard`). A tag push runs nothing (Q-015).

## Logs and monitoring

- None: CLI errors go to stderr, and the session reads them. CI results show on GitHub.

## Codex-ready

The Codex port comes after v0.1.0. v0.1.0 keeps it cheap:

- Commands live in `skills/`, never in `commands/`.
- Each command ships both user-only flags: `disable-model-invocation: true` in `SKILL.md`, and `agents/openai.yaml` with `policy.allow_implicit_invocation: false`.
- Core skill frontmatter: `name`, `description`. Claude-only keys are additions, not requirements.
- No Claude-only logic in prompts without a fallback (host-neutral words: [prompt rules](architecture/prompt-rules.md)).
- Command names: `/specstral:<command>` is the v0.1.0 name of a command, in prompts and in CLI output (`Next:` lines, refusals). It is a contract, not a tool name; the Codex port maps it in one pass. Why: the session reads the CLI output, so prose and output must name a command the same way.
- Model names live in `config.yaml`, never in skill text.

## Product contracts

WHAT Specstral is and how it behaves. These files are the source of truth for the product: when one of them and an artifact or prompt disagree, the file wins. Change the file first, then the code.

- A spec pointer names a plugin file and section as the home of a rule's wording (`` `plugin/<file>` `## <Section>` ``; any spec line that names a plugin file as a rule's home counts). That section is part of the source of truth with the area file that points to it: a change of the rule changes the spec line first when its contract or why changes, then the pointed section, in the same branch. The spec keeps the contracts (files, sections, IDs, states, CLI output, gates, safety) and their whys; a new spec line points to a plugin rule instead of restating it (M-036 D-01, I-008 D-03). Why: a session reads the plugin at runtime and the spec does not ship, so only the plugin copy can be the one, and a copy is a second place to edit that drifts.

- Quality, safety, human gates, artifacts and context, extensibility: [principles](architecture/principles.md)
- The prompt-writing rules of every plugin prompt: [prompt rules](architecture/prompt-rules.md)
- The secret rule, the names command, and the `rotate` manual action: [secrets](architecture/secrets.md)
- Hierarchy, units, states, IDs, rigor: [work units](architecture/work-units.md)
- The milestone types and their rules: [milestone types](architecture/milestone-types.md)
- Acceptance criteria and test design: [acceptance and tests](architecture/acceptance-and-tests.md)
- Command conventions, flow, the start, interview, and close routines, `status`, `handoff`: [commands](architecture/commands.md)
- `setup` and `plan`: [setup and plan](architecture/setup-and-plan.md)
- The brownfield doc fates and the line fixes of `setup`: [doc fates](architecture/doc-fates.md)
- `define`, `build`, and `uat`: [define, build, and uat](architecture/define-build-uat.md)
- `release` and `quick`: [release and quick](architecture/release-and-quick.md); the release of several `done` quicks together: [combined release](architecture/combined-release.md)
- Review lenses, selection, pipeline, fixes and rounds: [review](architecture/review.md)
- `specstral result`, the saved results of the reviewers and verifiers of a unit review: [review results](architecture/review-results.md); the groups of findings that describe the same defect: [finding groups](architecture/finding-groups.md); the saved results of the test writer, the implementers, and the checker: [worker results](architecture/worker-results.md); the agent that runs the whole unit review and hands in a short result: [review lead](architecture/review-lead.md); the agent that explores the code before the first brief, and what the session reads at which step: [code map](architecture/code-map.md)
- `/specstral:review`, the read-only review of one target with a local report: [ad-hoc review](architecture/adhoc-review.md)
- `/specstral:review --baseline`, the budgeted, resumable whole-repo review with fix routes: [baseline review](architecture/baseline-review.md); its flow: [baseline flow](architecture/baseline-flow.md); its findings, results, and report: [baseline findings](architecture/baseline-findings.md); its AI-built-app checklist, class units, and registry lookup: [checklist](architecture/ai-checklist.md); its SARIF and free-form findings import: [findings import](architecture/baseline-import.md); a later run on the changed files, with the revalidation of the earlier findings: [baseline rerun](architecture/baseline-rerun.md)
- Branching, commits, versioning, changelog: [git](architecture/git.md)
- The project tree, file jobs, writers, decisions, glossary, `config.yaml`, the `AGENTS.md` block: [project files](architecture/project-files.md)
- Frontmatter and section contracts, size caps: [file contracts](architecture/file-contracts.md)
- The CLI and the hooks: [CLI](architecture/cli.md); the hook that stops a secret print and unsafe client git: [tool guard](architecture/tool-guard.md); the hooks that guide a compaction: [compaction hooks](architecture/compaction-hooks.md)
- Workspace mode: one client repo in a nested folder, its setup, CLI reads, and agent rules: [workspace mode](architecture/workspace.md); `build`, `quick`, and `uat` in the client repo: [workspace flow](architecture/workspace-flow.md); the release in the client repo: [workspace release](architecture/workspace-release.md); the combined release of several quicks in the client repo: [workspace combined release](architecture/workspace-combined-release.md)
- The eval harness of this repo: [evals](architecture/evals.md); the rules for writing and running its cases: [eval authoring](architecture/eval-authoring.md)
- The eval sample project and its states: [eval fixture](architecture/eval-fixture.md)
- Which eval cases a change reaches, and the core cases: [eval reach](architecture/eval-reach.md)
