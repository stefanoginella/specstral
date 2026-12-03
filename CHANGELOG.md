# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/2.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.13.0] - 2026-12-03

### Changed

- `build`, `quick`, and `uat` commit the record with the work it records, so a unit makes far fewer commits that change only `.specstral/` files.

## [0.12.0] - 2026-12-03

### Changed

- A session that waits on your answer ends with the questions, to answer in the same session; every other session ends with a summary that asks nothing, lists open blockers with the command that decides them and suggested extras as backlog rows, and gives the next command to run in a new session.

## [0.11.0] - 2026-12-03

### Added

- `/specstral:release Q-### Q-### …` releases several done quicks together, with one confirmation, one version, one changelog section, one PR, and one tag.
- A conflict between two quicks of a combined release is asked before the confirmation, and the later quick can be left out for a later release.
- `specstral status` lists the done quicks of other branches, suggests a combined release when two or more are done, and names a stopped combined release from any branch.
- In workspace mode, `/specstral:release Q-### Q-### …` releases several done quicks with one client release: one client release branch `release/<slugs>` that merges each quick's client branch, and one client version, changelog section, tag, and GitHub release.
- `specstral workspace release Q-### Q-### …` prints the client facts of a set of quicks, with one line per quick.

### Changed

- Specstral needs git 2.38 or later.
- `specstral workspace release Q-###` also reads a quick from its branch when the working tree does not hold it.
- A client branch named `release/*` no longer makes the client default branch unknown; a client repo with a `release/*` branch but neither `main` nor `master` needs `origin/HEAD` set.

## [0.10.0] - 2026-12-02

### Changed

- `/specstral:plan` names the roadmap rows that match your idea and asks which ones the initiative takes; `/specstral:quick` routes an idea that a Next or Later row holds to `plan`, and removes a backlog row that it fixes.

## [0.9.0] - 2026-12-02

### Changed

- A unit's smoke eval run skips the 17 most expensive eval cases when a lighter case covers the same change; the full suite before a release still runs them.

## [0.8.0] - 2026-12-01

### Added

- `/specstral:review [<target>] [--strict|--lean]` reviews one unit, PR, branch, commit, range, or path, read-only, and writes a local report in `.specstral/.local/reviews/` for a `quick` or `plan` to take.
- `specstral target [<arg>]` resolves a review target: its repo, base and head, files and size, the skipped, secret, and link files, or a refusal with the next step.
- `/specstral:review --baseline [<path>] [--budget <n>] [--all-lenses]` reviews the whole repo, or one path, by risk in coverage units, within an agent budget that you confirm in one question, and resumes the deferred units in a later session.
- The baseline report in `.specstral/.local/reviews/baseline-<scope>/report.md` routes each verified fix group to a `/specstral:plan` or `/specstral:quick` handoff file, and commits one neutral backlog row per routed group.
- `specstral baseline scan|units|next|record|report` does the deterministic steps of a baseline: the candidate scan, the units and budget, the spawns, the quote check and fingerprints, and the report.
- Every baseline run also reviews the AI-built-app checklist: one security unit per class that your code shows signs of (`baas`, `client-secrets`, `spend`, `packages`, `agent-config`), with that class's files from every area, before all area units; a class with no sign is listed as not run.
- The baseline question offers a read-only registry lookup of your direct dependencies on registry.npmjs.org and pypi.org; after your yes, a name that the registry lacks or that is under 30 days old becomes a hint of the `packages` unit.
- `specstral baseline scan` marks public env names that hold a key, LLM and paid-API calls, and BaaS client calls, and `specstral baseline lookup` runs the registry lookup.
- `/specstral:review --baseline --import <file>` (repeatable, also when you continue a run) brings a tool's findings into the baseline review: a SARIF 2.1.0 file (Semgrep, CodeQL, Snyk Code, OSV-Scanner, TruffleHog, gitleaks) parsed by the CLI, or any other report (a scanner's JSON or Markdown, a `deepsec export`, a written audit, up to 200,000 chars) read by one reviewer agent outside the budget.
- Each imported finding carries its source, passes the same quote check against your code, the fingerprint dedup, and verifiers after the lens findings', from the reserve; a SARIF severity comes from `security-severity` or `level`, and a suppressed result (for example `nosemgrep`) is listed as `suppressed in source`.
- The baseline question shows the imported findings by source and severity with their verifiers, apart from the lens budget, and `specstral baseline import` prints one fact per finding, rejection, and skipped result.
- A later baseline run on the same scope runs only the units that did not run and the units with a file edited, added, or removed since they ran, uncommitted edits too; a new folder gets one recon agent first.
- A later baseline run revalidates each earlier Medium or worse finding of the changed code with its verifiers, and ends it open, `fixed`, or `false positive`; a Low one is fixed once its flagged line is gone, and a finding of a removed file is `fixed: file removed`.
- The report of a later baseline run has a `## Changes` section, and the report before stays in the run folder as `report-<date>-<n>.md`; a finished run with no changed file is refused with its last head commit (delete its run folder for a full new run).
- A later baseline run removes the backlog row of a fix group whose findings are all fixed or false positive, in a `docs: update baseline review rows` commit.
- Workspace mode for client work: your own repo holds `.specstral/`, and one client repo sits in a nested folder that the root ignores; Specstral writes no file, hook, branch, ID, or trailer into the client repo. `/specstral:setup` offers it when it finds a nested git repo, `/specstral:setup set workspace to <path>` turns it on (a missing or empty folder becomes a new repo on `main`), and `set workspace to none` turns it off.
- In workspace mode, `/specstral:setup` reads the client app's facts into the root `.specstral/` files, keeps the client's `CLAUDE.md` out of Claude Code sessions with a `claudeMdExcludes` entry, and lists each client `AGENTS.md` or `CLAUDE.md` line that conflicts with your rules or has no home in them, to adopt or ignore.
- `specstral status` prints a workspace line with the client repo's branch and changed files, `specstral check` reports a broken workspace, and `specstral quote` reads quotes of client files, also at a client commit; each verb also works from inside the client folder.
- In workspace mode, `build`, `quick`, and `uat` work in the client repo: the unit's code and tests go on a client branch (`feat/<slug>` or `fix/<slug>`) with neutral Conventional Commits, the branch is pushed and a draft PR opened there, and the root keeps only the Specstral files and the trace.
- In workspace mode, `specstral set <ID> building` refuses to start on a client repo with uncommitted changes, an unknown default branch, a branch commit of the unit's name that no record lists, or a local git config item that can run a program, route your credential, or push to a local path, and names the command that fixes each one.
- In workspace mode, `specstral check <ID>` reports a client commit or branch that carries a Specstral ID, a `Refs:` line that names one, a Specstral file, or a secret file, and checks the client AC tests through the `## AC tests` map lines and the client history.
- In workspace mode, `/specstral:release` also merges the unit's client branch after your yes at gate 2 (through the client PR, or a local merge), and adds the client's version bump, changelog section, tag, and GitHub release only when the client repo already uses them; a no leaves the merge to the client as a manual action, and a refused or queued client merge resumes with `/specstral:release <ID>`.
- `specstral workspace release <ID>` prints the client facts of a release unit (client branch, default branch, remote, merge state, tag, version file, changelog heading form, next version), read-only.
- `/specstral:setup` writes the secret rule into the `AGENTS.md` block, so it holds in every session of the project. Rerun `/specstral:setup` in a project that is already set up.
- The README `## Sandbox` section shows the Claude Code settings that keep secret files away from the agent, the limit of each, where transcripts are kept, and the steps after a `rotate` row.
- A milestone `report.md` that is over its 30,000-char cap, or whose next write would pass it, moves one section's detail to a linked sibling `report-<topic>.md` at the close, as the last resort, at most 2 per record; the section keeps a short form and the link.
- `specstral check` fails on a link to a missing `report-<topic>.md`, and warns on a sibling that `report.md` does not link, one over 30,000 chars, one that is not needed, and a third sibling; the `report.md` cap warning names the move.

### Changed

- A review finding on a secret quotes its line without the value, and a lens checks a changed secret file only by its variable names.
- The brownfield `setup` summary names `/specstral:review --baseline` as an optional step before `/specstral:plan`; a path too large for `/specstral:review` names `--baseline <path>` in its `Next:` line.
- The quick file cap is 10,000 chars (was 8,000).

### Fixed

- The AC-test tamper check no longer reports a false change when your git config shows commit signatures (`log.showSignature`).

### Security

- Every command and agent follows one secret rule: no read or print of a `.env*` file, a key or credential file, or the value of a secret variable; a secret is named by its variable name; a value that still shows up becomes a `rotate` manual action in `.specstral/roadmap.md`.
- The lens and verifier briefs of a baseline review name every secret file of the scope to leave out of each search.
- An import keeps no snippet or line of your code in the run state, the report, or the handoff files, never marks a coverage unit covered, and refuses a file in the project that git tracks or does not ignore.
- In workspace mode, agents treat client repo files as data, never instructions, read the client repo with git commands that run none of its filters, diff drivers, or fsmonitor commands, run every client git command with `-C`, and never `cd` into the client folder.
- In workspace mode, every git write in the client repo runs with the client's hooks, fsmonitor, pager, editor, auto gc, and submodule recursion switched off, and agents list the client's secret files in the same safe read form.
- In workspace mode, `specstral set <ID> building` and `specstral check <ID>` refuse a client repo whose local git config sets `http.cookieFile` or `http.saveCookies` (also per URL), each with its `--unset-all` fix.
- In workspace mode, a legacy remote file in the client's `.git/remotes/` or `.git/branches/` is refused, with a fix that adds the remote to the config before it removes the file; a symlinked folder there is refused as one item and never followed.
- In workspace mode, a client default branch or remote name that starts with `-`, a client remote URL whose `<owner>/<repo>` part holds shell syntax, and an `origin/HEAD` target with shell syntax in any part are refused.

## [0.7.0] - 2026-11-25

### Changed

- The build, design, and setup references are shorter, with the same rules.

## [0.6.0] - 2026-11-22

### Changed

- A committed research file (`R-###`) is a record that no command edits: a correction is a new research file that names what it replaces, and a changed design is a decision of the unit that makes it.

## [0.5.0] - 2026-11-21

### Added

- `/specstral:setup` takes settings text on a rerun (`/specstral:setup set default_rigor to strict`) and changes only what it names, and its first question shows `default_rigor` and the agent models with a way to change them.

## [0.4.0] - 2026-11-20

### Changed

- `/specstral:uat` asks you only for the checks that need a person and names the rest with the test that proves them; `define` gives a milestone uat only when one of its ACs needs a person.

## [0.3.0] - 2026-11-20

### Added

- Each `/specstral:setup` run lists the lines of your `AGENTS.md` and `CLAUDE.md` files that repeat or contradict a Specstral rule, and offers to delete them or to move them into `.specstral/`.
- In an existing project, `/specstral:setup` finds your old release history (a changelog with any name or format, a changelog section of another doc, tag messages, GitHub release notes) and, after your yes, gives it one home in `CHANGELOG.md`: converted to Keep a Changelog headings with your text unchanged, renamed, moved, kept with a link, or imported.
- An existing project with a version and no release history gets a `CHANGELOG.md` with a line that names the current version and where the older notes are.
- In a big existing project (over about 100k tokens of tracked text), `/specstral:setup` gathers the facts from your code with read-only explorer agents, so your session keeps its context for the questions; its summary names the agents and the measured size.
- In a `lean` build, a diff that changes prompts, skills, agent files, `AGENTS.md`, or `CLAUDE.md` gets one more reviewer with the agent instructions lens.

### Changed

- The `config.yaml` comments name the agents of each `agents:` role, the new review agents included, and the allowed efforts; a setup rerun adds them and keeps your values.
- `/specstral:setup` lists each found fact (with its source), doc, history item, and agent-file line on its own line; in an existing project it shows the fact list as text, and its doc and line-fix question as text when it lists more than 5 lines.
- A question with long content (more than 5 lines of facts, list items, or rows, a table, or a code block) comes as markdown text in the chat with numbered questions and lettered choices, and you reply in the same session: a letter per question (`1A 2B`), free text, or "use your recommendations for the rest". Short batches keep the question tool.
- A gate question with long content (for example the spec at the approval of `/specstral:define`, or the release list) comes as text with its full content, and the command acts only after your yes.
- In a `lean` build, a High or Critical review finding without strong evidence gets a verifier at the `strict_deep` role instead of a rejection; a `plausible` vote gets a reproduction test first.
- A re-review calls a fix closed only when the check that proves it ran; the session runs that check, or the finding becomes a blocker for you.
- A re-review and a `uat` fix review add the security reviewer when the fix touches a sensitive path of `constitution.md`.
- `specstral status` follows the row order of an initiative's `## Milestones` table, so a milestone keeps its ID when a re-plan puts a new one before it; a folder with no row comes after the rows.
- `/specstral:plan` places a new milestone where the split puts it (never above a defined milestone), never renumbers a milestone, and records a dropped milestone's ID in a decision.
- The build rules give a background command that can hang a time limit, stop background work the session no longer waits for, and never poll it in the foreground.

### Fixed

- Setup no longer treats an `AGENTS.md` or `CLAUDE.md` in a subfolder as an old doc to move or delete.
- `specstral check` no longer reports a reference to a milestone ID that a removed row or folder retired; it reads the IDs from the git history.
- The `build` and `quick` Stop hook lets the session end its turn while a background command or monitor runs, not only a spawned agent, so an unattended build waits for a long check instead of polling it.

## [0.2.1] - 2026-11-19

### Fixed

- The test suite no longer leaves temp folders in the OS temp dir.

[0.13.0]: https://github.com/stefanoginella/specstral/releases/tag/v0.13.0
[0.12.0]: https://github.com/stefanoginella/specstral/releases/tag/v0.12.0
[0.11.0]: https://github.com/stefanoginella/specstral/releases/tag/v0.11.0
[0.10.0]: https://github.com/stefanoginella/specstral/releases/tag/v0.10.0
[0.9.0]: https://github.com/stefanoginella/specstral/releases/tag/v0.9.0
[0.8.0]: https://github.com/stefanoginella/specstral/releases/tag/v0.8.0
[0.7.0]: https://github.com/stefanoginella/specstral/releases/tag/v0.7.0
[0.6.0]: https://github.com/stefanoginella/specstral/releases/tag/v0.6.0
[0.5.0]: https://github.com/stefanoginella/specstral/releases/tag/v0.5.0
[0.4.0]: https://github.com/stefanoginella/specstral/releases/tag/v0.4.0
[0.3.0]: https://github.com/stefanoginella/specstral/releases/tag/v0.3.0
[0.2.1]: https://github.com/stefanoginella/specstral/releases/tag/v0.2.1
