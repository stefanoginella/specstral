# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/2.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.32.0] - 2026-12-29

Builds stop for you less often: Specstral asks the major technical choices early and together, and work that the agents cannot finish waits for one question at the end.

### Changed

- `/specstral:define` and `/specstral:quick` show every open major technical choice as a decision in the approval question.
- `/specstral:build` and `/specstral:quick` ask the major technical choices that are still open together, before the first test.
- `/specstral:build` and `/specstral:quick` keep work that the agents could not finish open, go on with the rest, and ask you one question about it at the end.
- Code written after your answer to such a question is always reviewed.

### Fixed

- A yes to a weaker acceptance criterion is no longer lost when the session stops right after your answer.
- When Claude Code compacts a session, the summary now also keeps the pushes, deploys, and live writes that ran outside a Specstral command, so they do not run twice.

## [0.31.0] - 2026-12-27

A long session in a Specstral project now goes on with the right work after Claude Code compacts it (replaces the conversation with a summary).

### Added

- Before a compaction in a Specstral project, Claude Code is told to keep your answers, open questions, and the pushes or deploys that a running command already made.
- After a compaction, the session gets the current status, reads its unit files and rules again, and goes on with the same command.

## [0.30.0] - 2026-12-27

Specstral now asks you less while it plans, sorts the roadmap, and builds, and `/specstral:define` shows which reviews a milestone will get before you approve it.

### Added

- The approval question of `/specstral:define` names the review lenses that the build is expected to run, with the reason for each extra one.
- At that question you can add a lens, also a separate security review, or remove an extra one, and the build follows your choice.

### Changed

- `/specstral:plan` asks about every matching or due roadmap row in its first batch of questions, each with a recommended choice, also when there are more than 4 rows.
- `/specstral:triage` looks facts up first, asks only what you alone know, with no fixed number of questions or web searches, and names each assumption in the proposal.
- `build`, `quick`, and `uat` make a safe change of an acceptance criterion or its test without a question, for example a corrected test or a stricter criterion.
- A change that makes a criterion weaker, or whose effect is unclear, is asked about alone, after all other work is done.
- `uat` makes a small change that you ask for with no second question.
- The last summary of the command and the `/specstral:release` list name each change made without a question, with the options not taken.

## [0.29.0] - 2026-12-25

You can now try a `done` milestone by hand before its release, and have the bugs that you find fixed without a new milestone.

Closing a unit no longer repeats a CI run that already passed, and interview questions no longer offer a ready phrase to skip the rest.

### Added

- `/specstral:uat M-###` also works on a `done` milestone before the release: it gives you one thing to try for each acceptance criterion.
- On a `done` milestone, `uat` fixes the bugs and small changes that you report, and then asks you to accept the milestone again.
- `specstral set M-### building` reopens a `done` milestone.

### Changed

- `build`, `quick`, and `uat` start no CI run for a close commit that changes only `.specstral/` files after CI passed, and `release` waits for no such run.
- The summary of `/specstral:plan` lists each new decision; the approval question of `define` and `quick` shows the decisions that you left to the agent like every other one.

### Removed

- Interview questions no longer offer the phrase "use your recommendations for the rest"; say in your own words what the agent may choose.

## [0.28.0] - 2026-12-24

A backlog that stays small: commands add a row only for a proven problem with a real effect or for an idea of yours, `/specstral:triage` checks old rows against the code, and `/specstral:release` shows each new row before you confirm.

A release that stopped halfway now goes on without losing your changes or skipping a step.

### Added

- Each `/specstral:triage` run checks up to 10 old backlog rows against the code and proposes, with proof, which to remove or correct; nothing changes without your yes.
- `/specstral:triage --all` checks every backlog row that needs a check, in one proposal; the new `specstral backlog [--all]` lists these rows.
- The `/specstral:release` list shows each new backlog row in one sentence; a plain yes keeps them all, or name rows to drop: `yes, but drop B-###`.
- The review of a `feature` quick also fixes up to 3 old bugs of the same kind in the files it changes, each with a test that fails first.
- `specstral check` checks the lines of the new `## Not added` section.

### Changed

- Commands add a backlog row only for a proven problem with a real effect, or for an idea that you ask for, marked `Source: user.`.
- Every other suggestion is listed with its reason in the new `## Not added` section of the unit's record, and in the summary.
- A rare problem gets a row, marked `Rare:`, only when its harm is serious; an old problem that a review finds gets one by its harm and its proof.
- An open row that already holds an idea gets the new fact, so no second row is added; a quick that fixes an old bug removes the row it covers.
- When `/specstral:quick` sends an idea to planning, its question shows a backlog row only when your yes writes one.
- A backlog row that a triage checked and kept ends with `Checked: <date>.`, and is checked again after 90 days.
- A `Rare:` row gets no `## Next` row of its own; a triage proposes to remove one unused for 90 days, unless it is yours or planned.
- `/specstral:triage` proposes to move the rows of other `roadmap.md` sections, such as `## Deferred`, to `## Backlog`.
- A reply that changes the release list but holds no yes no longer starts the release: you see the changed list and are asked again.
- `/specstral:release` stops with the right commands when a revert, cherry-pick, or rebase is open, or when git refuses a merge or switch because of your change.

### Fixed

- After a stop at a merge conflict, the next release asks whether to cancel the merge or let you finish it, and no longer loses the default branch's changes.
- When you committed by hand what a stopped release left, the next release stops and shows the commands that undo it, instead of skipping its release commit.
- After a stop before its release commit, the next release asks about the uncommitted files first and then shows the whole list again.
- A file that you staged yourself no longer goes into the release commit; it stays in your project, uncommitted.
- A combined release whose first merge stopped at a conflict uses the release branch that exists, and no longer fails on it.
- In workspace mode, a release stops at what an earlier run left in the client repo, and the record gets a line for each client commit without one.

## [0.27.0] - 2026-12-23

Specstral now stops commands that would print a secret, and a unit of work makes fewer commits.

### Added

- Specstral stops a tool call that would print a secret file, an environment dump, or a client repo's remote URL, before it runs; the message names the safe way.
- In workspace mode, Specstral's commands and agents cannot run git in the client repo outside the safe form; the message names the right form.

### Changed

- `build`, `quick`, and `uat` make one commit per step: the approved spec, the AC tests, the code, each fix round, and the close.
- The agents name a new file after its area and behavior, never after a unit or finding ID, and write short code comments that repeat no spec or doc.
- This repo's eval results go to `eval-results/`, so old results no longer reach the 20,000-entry limit of `claude plugin eval`; the eval driver refuses an `--out` folder in `evals/`.

## [0.26.0] - 2026-12-22

Specstral works on the Claude 5.6 models: checked with all its evals, with fixes for how these models answer.

### Changed

- Specstral is checked on Opus 5.6 and Sonnet 5.6, with its full set of 229 eval cases.
- `/specstral:review --baseline` counts a verifier vote that gives its evidence as a list, as the 5.6 models often do; before, it rejected such a vote.
- The research and explore agents stop when each part of the request has a good source or is marked unknown.

## [0.25.0] - 2026-12-21

Triage that knows your product: `/specstral:triage` uses the project's vision to route new ideas and roadmap rows.

### Added

- `/specstral:triage` reads `.specstral/vision.md` when it exists: an idea or Next row that widens the vision goes to Later; one against it gets a recommended reject that names the line.

## [0.24.0] - 2026-12-21

Leaner prompts: commands and agents load less text, each rule has one home, and quicks, milestones, and initiatives can hold more work.

### Added

- `specstral status` prints a `Setup:` line when the `AGENTS.md` block is older than the plugin's, and `setup` keeps a block that is newer.

### Changed

- A quick can hold up to 6 acceptance criteria (was 3); `specstral check` and the approval refuse a seventh.
- A quick of 4 to 6 ACs, or a new interface you insist on, always gets an interview, and builds in a new session with `/specstral:quick Q-###`.
- A milestone warns at about 12 ACs or 15 tasks (was 8 ACs or 10 tasks), and an initiative at about 12 milestones (was 8).
- A `lean` milestone of more than 8 ACs is built by one implementer per group of at most 8 ACs, one after another.
- `build`, `quick`, `uat`, and `define` load about a fifth to a quarter less prompt text, and `triage` a third less: large references split into parts read only when needed.
- Commands and agents drop `Done when` lines that only restated a rule, and each "never" rule now says where it holds and why.
- The `AGENTS.md` block splits the secret rule into a core line and a `- Secrets in a session:` line, with a revision line; rerun `/specstral:setup` to update it.
- A secret file that a unit diff starts to track gets one `rotate` manual action per variable, also with no value in the output.

## [0.23.0] - 2026-12-14

Release every done quick at once, and design steps that work with any design-tool MCP.

### Changed

- When several quicks are done, `specstral status` on a done quick's branch names all of them, and a bare `/specstral:release` takes that set to its confirmation.
- Design steps name a design tool only by its class, so any design-tool MCP works; one that cannot report its open file is skipped with a reason.

## [0.22.0] - 2026-12-14

Fewer guesses and less of your time: triage asks when the order needs you, `uat` asks only what needs a person, and design references come recommended.

### Changed

- `/specstral:triage` asks up to 2 batches of questions when the order needs them, looks facts up first, merges related backlog rows, and names each row change in its commit.
- `uat` asks you only what needs a person: `define` gives `uat: no` when the session can run the extra check with a `testing.md` tool, and `build` runs it in verify.
- The design `define` interview recommends 2-3 reference apps or sites, each with why, and takes "none"; a taken reference is a `- References:` scope line, not a design pin.

## [0.21.0] - 2026-12-13

Plan your next work in a session: `/specstral:triage` orders the roadmap and routes outside ideas, `## Next` can queue quick work, and the release confirmation names only the rows a release touches.

### Added

- `/specstral:triage` proposes up to 7 `## Next` rows in order, each a `Quick:` or initiative row with its reason, plus rows to reject; on your yes it commits only `roadmap.md`.
- `/specstral:triage <input>` routes the ideas of an outside item (text, a file, a GitHub issue): a backlog row with `Source:`, a `Quick:` or initiative row, a milestone, or a reject.
- Triage reads its input as data: it skips secret files, refuses a URL that is no GitHub issue, and adds the source to a row that an idea matches.
- From an initiative branch, triage commits on the default branch and switches back; rows that an initiative took, or that are not due yet, stay out.
- A `Quick:` row in `## Next`, `- Quick: <short title> (B-###, B-###)`, queues the backlog rows of one quick; `/specstral:quick` with no input takes the first one.
- `specstral check` warns when a `## Next` row names a backlog row that `## Backlog` no longer holds.
- `specstral status` prints a `Roadmap:` line with the first `## Next` row and its command when nothing else waits.
- `/specstral:plan` with no input plans the first initiative row of `## Next` when no initiative is in flight.

### Changed

- The input of `/specstral:quick` is optional: with no input and no `Quick:` row, it asks for the idea; its close removes the taken rows and IDs.
- `/specstral:plan` takes a roadmap row that you name by title or `B-###` with no question, brings its backlog rows, and removes each taken `B-###` from other rows.
- `/specstral:plan` offers a `Quick:` row that matches its idea as take or leave, leave recommended.
- The release confirmation no longer asks about backlog rows added before the previous release; it names only rows the release may have closed and due rows.
- Promote at release keeps the backlog row, without its due date, and adds a last `## Next` row that points to it, as a `Quick:` or initiative row.
- At release, a due row that a `## Next` row already names gets only keep or reject.
- A backlog row that the release removes as closed, or rejects, also leaves the `## Next` rows that name it; a `Quick:` row with no row left is removed.
- The roadmap template shows the `Quick:` row and an initiative row, and says that the milestone of a due field must exist.

### Fixed

- `/specstral:plan` asks its roadmap row question also when its first batch goes as text, and with no way to ask, its rerun example answers the rows.

## [0.20.1] - 2026-12-08

Unattended builds no longer stop on git ask rules: the implementer agent tries its test probes in a temporary worktree.

### Fixed

- The implementer runs each test probe in a temporary worktree and never restores files with git, so an ask rule on `git checkout --` no longer stops unattended builds.

## [0.20.0] - 2026-12-08

Backlog rows that wait on a milestone or a date: a row can carry a due field, and `status`, `define`, `plan`, and `release` name it once it is due.

### Added

- A backlog row can wait on a milestone or date with `(due M-###)` or `(due YYYY-MM-DD)` before `(added …)`; `specstral check` refuses an unreal date or unknown milestone.
- `specstral status` prints a `Due:` line with the command that takes it for each backlog row whose date has come or whose milestone is defined or later.
- `/specstral:define` names each backlog row due at its milestone in its first questions: take it into the spec, keep it, or reject it.
- `/specstral:plan` names each backlog row due by a date that has come or at a done milestone, to take, keep, or reject, also when a re-plan drops its milestone.
- `/specstral:release` names each backlog row due at a released milestone or by a date that has come, to keep (recommended), reject, or promote.

### Changed

- A new backlog row gets a due field when its deferral names a milestone that exists or a date you give.
- Promote at release moves a backlog row to the end of Next, without its ID, due date, and added date.
- The release confirmation no longer names roadmap rows that the release does not touch; one line may count them.

### Removed

- The `## Deferred` section of the roadmap template; `specstral check` no longer checks the lines of an old `## Deferred` section.

## [0.19.0] - 2026-12-07

Docs that stay current: reviews now flag a user-visible change that leaves a doc stale or missing, at both rigors.

### Changed

- Reviews run the documentation quality lens, also in `lean`, when a diff changes a command, option, output, default, or config key, and report a stale or missing doc.

## [0.18.0] - 2026-12-07

Clearer releases and next steps: a release confirms its fixed steps once, offers the roadmap rows its work may have closed, and links each CI run it waits for; `status` suggests a quick when nothing is open.

### Changed

- `/specstral:release` shows the fixed release steps on one line with one confirmation, and lists the roadmap rows the released work may have closed, to remove or keep.
- `/specstral:release` shows the link of each CI run it waits for, and `specstral status` with nothing open suggests `/specstral:quick` next to `/specstral:plan`.

## [0.17.0] - 2026-12-06

Sharper reviews and safer releases: reviews cite the right lines and catch weakened guardrails, releases wait for ready-PR CI and clean up their branches, and setup and handoff close two gaps.

### Changed

- Reviews cite each line by its number at the head commit, so a real finding is no longer rejected for a diff-output line number.
- A review flags an unexplained weakened guardrail: a disabled lint rule, `eslint-disable`, `@ts-ignore`, a looser `tsconfig`, a lower coverage threshold, a dropped CI step or hook, or a deleted test.
- Sessions read only the `## Return` section of an agent file to check its result, so less context goes into each check.
- `/specstral:release` waits for the CI runs that marking the PR ready starts, and merges only when they pass.
- Each release deletes the branches it merged, locally and on the remote.

### Fixed

- Setup asks 5 or more missing `config.yaml` values over several questions of at most 4, each `agents` role as its own value.
- `/specstral:handoff` adds `.specstral/.local/` to `.gitignore`, uncommitted, before it writes its file, so git never tracks the file.
- A `/specstral:handoff` focus also limits what the handoff file holds.

## [0.16.2] - 2026-12-05

Safer agents: a script runner's dry run no longer counts as proof of a test mode, searches stay inside the project, and no skill reference is skipped.

### Security

- Agents and sessions no longer accept a dry run through a script runner (`npm run`, `pnpm run`, `yarn run`, `bun run`) as proof of a test mode.
- Agents and sessions search only the project, its workspace path, and their own folders, never the filesystem root or the home folder.
- Sessions read each `Read first` file of a skill in its own call, so a cut-off output no longer hides one.

## [0.16.1] - 2026-12-05

Safer state writes: the CLI no longer records a wrong AC-test commit, and the Stop hook no longer writes through a symlink.

### Fixed

- `specstral set <ID> building --ac-tests` refuses a commit that is no AC-test commit; name the right one with `--commit <sha>`.
- The Stop hook no longer writes its counter through a symlinked file or `.specstral/.local` folder.

## [0.16.0] - 2026-12-05

The CLI now works in more user setups, new IDs no longer skip numbers, and the dev loop's tests and eval runs are steadier and cheaper.

### Changed

- Tests ignore your shell's git variables; eval runs use 5-minute prompt caching and 3 lanes by default, and refuse `--dry-run` without `--reach`.

### Fixed

- The CLI works with signed commits shown by `log.showSignature`, its hooks no longer crash in a folder the OS will not let them read, and `baseline record` takes absolute paths.
- `specstral new` takes the next ID only from unit files, folders, milestone rows, and backlog rows, so an ID named in a record or note no longer skips numbers.

## [0.15.0] - 2026-12-04

Lean units now hand their tests, code, and fixes to agents, and an unattended build no longer stops on an ask rule for `git checkout --`.

### Changed

- In a lean build, quick, or uat, agents write the AC tests, code, and fixes, so the session's context stays small; a one-file quick fix stays with the session.
- Agents that test patched code (verifier, reviewer, checker, test writer) use a worktree per version, so ask rules on `git checkout --` or `git restore` no longer stop unattended builds.

## [0.14.0] - 2026-12-03

Clearer wording for accepting the recommended answers in an interview, a short summary at the top of each changelog section, and CI runs about three times faster.

### Changed

- "Use your recommendations for the rest" says it takes the recommended choice for each unanswered question, in that batch and later ones; gates and `setup` no longer offer it.
- Each changelog section that `release` writes opens with a short summary, with entries of at most 30 words and 12 per type; this changelog now follows that form.
- CI runs the tests in 4 parallel shards and once per PR head, so a run takes about 5 minutes instead of 17.

## [0.13.0] - 2026-12-03

Units make far fewer commits: the record now travels in the same commit as the work it records.

### Changed

- `build`, `quick`, and `uat` commit the record with the work it records, so far fewer commits touch only `.specstral/` files.

## [0.12.0] - 2026-12-03

Every session now ends in one of two clear forms, so you always know whether Specstral waits on you or what to run next.

### Changed

- A session that waits on your answer ends with its questions, which you answer in the same session.
- Every other session ends with a summary that asks nothing: open blockers with the command that decides them, suggested extras as backlog rows, and the next command.

## [0.11.0] - 2026-12-03

Release several done quicks together as one version, with one confirmation, one changelog section, one PR, and one tag, also in workspace mode. Specstral now needs git 2.38 or later.

### Added

- `/specstral:release Q-### Q-### …` releases several done quicks together: one confirmation, version, changelog section, PR, and tag.
- A conflict between two quicks of a combined release is asked before the confirmation, and the later quick can wait for a later release.
- `specstral status` lists the done quicks of other branches, suggests a combined release, and names a stopped one from any branch.
- In workspace mode, a combined release makes one client release: one `release/<slugs>` branch, version, changelog section, tag, and GitHub release.
- `specstral workspace release Q-### Q-### …` prints the client facts of a set of quicks.

### Changed

- Specstral needs git 2.38 or later.
- `specstral workspace release Q-###` also reads a quick from its branch when the working tree does not hold it.
- A client `release/*` branch no longer makes the client default branch unknown; with neither `main` nor `master`, set `origin/HEAD`.

## [0.10.0] - 2026-12-02

Ideas that already sit on your roadmap are now recognized when you plan an initiative or start a quick.

### Changed

- `/specstral:plan` names the roadmap rows that match your idea and asks which ones the initiative takes.
- `/specstral:quick` routes an idea that a Next or Later row holds to `plan`, and removes a backlog row that it fixes.

## [0.9.0] - 2026-12-02

The evals of a single unit cost less, and the release still runs every case.

### Changed

- A unit's smoke eval run skips the 17 most expensive cases when a lighter case covers the same change.

## [0.8.0] - 2026-12-01

Code review outside a unit: `/specstral:review` reviews a PR, branch, commit, or path, and `--baseline` reviews a whole repo by risk, within a budget you confirm, also with findings from tools such as Semgrep or CodeQL.

Workspace mode for client work: a client repo nested in your project gets the code, and Specstral's files and trace stay in your repo. One secret rule tells every session not to read or print `.env` files and credentials.

### Added

- `/specstral:review [<target>]` reviews one unit, PR, branch, commit, range, or path, read-only, and writes a local report for a `quick` or `plan` to take.
- `/specstral:review --baseline` reviews the whole repo or one path by risk, within an agent budget you confirm, and routes each fix group to `plan` or `quick`.
- Every baseline run also reviews an AI-built-app checklist (BaaS, client secrets, spend, packages, agent config), with an optional registry lookup of your dependencies.
- `--import <file>` brings other tools' findings into a baseline review: SARIF from Semgrep, CodeQL, Snyk, OSV-Scanner, TruffleHog, or gitleaks, or any written report.
- A later baseline run reviews only what changed, revalidates earlier findings, reports the changes, and removes the backlog rows of fixed groups.
- `specstral target` and `specstral baseline` resolve review targets and run the deterministic steps of a baseline review.
- Workspace mode for client work: a client repo nested in your project gets the code, and Specstral writes no file, hook, branch, or ID into it.
- In workspace mode, `/specstral:setup` reads the client app's facts and lists the client `AGENTS.md` or `CLAUDE.md` lines to adopt or ignore.
- In workspace mode, `build`, `quick`, `uat`, and `release` work in the client repo: client branches, draft PRs, merges, and the client's own release forms.
- In workspace mode, `specstral status`, `check`, `set`, `quote`, and `workspace release` cover the client repo; `set` refuses one unsafe to work in.
- `/specstral:setup` writes the secret rule into your `AGENTS.md` block (rerun it to add it), and the README `## Sandbox` section shows matching Claude Code settings.
- A milestone `report.md` over its 30,000-char cap moves one section's detail to a linked `report-<topic>.md`, and `specstral check` checks these links.

### Changed

- A review finding on a secret quotes its line without the value, and a lens checks a changed secret file only by its variable names.
- The brownfield `setup` summary suggests `/specstral:review --baseline` before `/specstral:plan`, and a path too large for `/specstral:review` points to `--baseline <path>`.
- The quick file cap is 10,000 chars (was 8,000).

### Fixed

- The AC-test tamper check no longer reports a false change when your git config shows commit signatures (`log.showSignature`).

### Security

- Every command and agent follows one secret rule: no read or print of `.env*`, key, or credential files or secret values; a seen value becomes a `rotate` action.
- The lens and verifier briefs of a baseline review name every secret file of the scope to leave out of each search.
- An import keeps no snippet of your code in run state, reports, or handoff files, never marks a unit covered, and refuses a tracked or unignored file.
- In workspace mode, agents treat client files as data, run every client git command with `-C`, and read with no filters, diff drivers, or fsmonitor.
- In workspace mode, every client git write runs with the client's hooks, fsmonitor, pager, editor, auto gc, and submodule recursion switched off.
- In workspace mode, `set` and `check` refuse a client git config that sets `http.cookieFile` or `http.saveCookies`, each with its fix.
- In workspace mode, a legacy remote file in the client's `.git/remotes/` or `.git/branches/` is refused, with a fix that moves it into the config.
- In workspace mode, a client default branch or remote name that starts with `-`, and shell syntax in a remote `<owner>/<repo>` or `origin/HEAD`, are refused.

## [0.7.0] - 2026-11-25

The build, design, and setup references say the same rules in fewer words.

### Changed

- The build, design, and setup references are shorter, with the same rules.

## [0.6.0] - 2026-11-22

Research files are now permanent records, so their findings stay as they were when a decision used them.

### Changed

- A committed research file (`R-###`) is never edited: a correction is a new research file, and a changed design is a decision of its unit.

## [0.5.0] - 2026-11-21

You can now change a single setting without going through the whole setup again.

### Added

- `/specstral:setup` takes settings text on a rerun (`/specstral:setup set default_rigor to strict`) and changes only what it names.
- The first `setup` question shows `default_rigor` and the agent models, with a way to change them.

## [0.4.0] - 2026-11-20

Acceptance testing asks for your time only where a person is needed.

### Changed

- `/specstral:uat` asks you only for the checks that need a person, and names the test that proves each other check.
- `define` gives a milestone a `uat` only when one of its ACs needs a person.

## [0.3.0] - 2026-11-20

Setup handles existing projects better: it cleans up agent files that repeat Specstral rules, gives your old release history one home in `CHANGELOG.md`, and reads big repos with explorer agents.

Long questions now come as text that you answer in the same session, and `lean` builds review prompts and high-severity findings more closely.

### Added

- Each `/specstral:setup` run lists the lines of your `AGENTS.md` and `CLAUDE.md` that repeat or contradict a Specstral rule, and offers to delete or move them.
- In an existing project, `/specstral:setup` finds your old release history in any form and, after your yes, gives it one home in `CHANGELOG.md`.
- An existing project with a version and no release history gets a `CHANGELOG.md` line that names the current version and where older notes are.
- In a big existing project, `/specstral:setup` gathers code facts with read-only explorer agents, so your session keeps its context for the questions.
- In a `lean` build, a diff of prompts, skills, agent files, `AGENTS.md`, or `CLAUDE.md` gets a reviewer with the agent instructions lens.

### Changed

- The `config.yaml` comments name the agents of each `agents:` role and the allowed efforts; a setup rerun adds them and keeps your values.
- `/specstral:setup` lists each found fact, doc, history item, and agent-file line on its own line, with its source.
- Questions with long content come as markdown text in the chat, and you reply in the same session (`1A 2B`, free text, or "use your recommendations").
- A gate question with long content, such as the spec at the `/specstral:define` approval, comes as text with its full content.
- In a `lean` build, a High or Critical finding without strong evidence gets a verifier instead of a rejection; a `plausible` vote gets a reproduction test first.
- A re-review closes a fix only after the check that proves it runs; else the finding becomes a blocker for you.
- A re-review and a `uat` fix review add the security reviewer when the fix touches a sensitive path.
- `specstral status` follows the row order of the `## Milestones` table, so a milestone keeps its ID when a re-plan inserts one before it.
- `/specstral:plan` places a new milestone where the split puts it, never renumbers milestones, and records a dropped milestone's ID in a decision.
- The build rules give a background command that can hang a time limit, stop background work no longer needed, and never poll it in the foreground.

### Fixed

- Setup no longer treats an `AGENTS.md` or `CLAUDE.md` in a subfolder as an old doc to move or delete.
- `specstral check` no longer reports a reference to a milestone ID that a removed row or folder retired.
- The `build` and `quick` Stop hook lets the session end its turn while a background command or monitor runs, so long checks are no longer polled.

## [0.2.1] - 2026-11-19

A patch release that fixes a cleanup bug in the test suite.

### Fixed

- The test suite no longer leaves temp folders in the OS temp dir.

[0.32.0]: https://github.com/stefanoginella/specstral/releases/tag/v0.32.0
[0.31.0]: https://github.com/stefanoginella/specstral/releases/tag/v0.31.0
[0.30.0]: https://github.com/stefanoginella/specstral/releases/tag/v0.30.0
[0.29.0]: https://github.com/stefanoginella/specstral/releases/tag/v0.29.0
[0.28.0]: https://github.com/stefanoginella/specstral/releases/tag/v0.28.0
[0.27.0]: https://github.com/stefanoginella/specstral/releases/tag/v0.27.0
[0.26.0]: https://github.com/stefanoginella/specstral/releases/tag/v0.26.0
[0.25.0]: https://github.com/stefanoginella/specstral/releases/tag/v0.25.0
[0.24.0]: https://github.com/stefanoginella/specstral/releases/tag/v0.24.0
[0.23.0]: https://github.com/stefanoginella/specstral/releases/tag/v0.23.0
[0.22.0]: https://github.com/stefanoginella/specstral/releases/tag/v0.22.0
[0.21.0]: https://github.com/stefanoginella/specstral/releases/tag/v0.21.0
[0.20.1]: https://github.com/stefanoginella/specstral/releases/tag/v0.20.1
[0.20.0]: https://github.com/stefanoginella/specstral/releases/tag/v0.20.0
[0.19.0]: https://github.com/stefanoginella/specstral/releases/tag/v0.19.0
[0.18.0]: https://github.com/stefanoginella/specstral/releases/tag/v0.18.0
[0.17.0]: https://github.com/stefanoginella/specstral/releases/tag/v0.17.0
[0.16.2]: https://github.com/stefanoginella/specstral/releases/tag/v0.16.2
[0.16.1]: https://github.com/stefanoginella/specstral/releases/tag/v0.16.1
[0.16.0]: https://github.com/stefanoginella/specstral/releases/tag/v0.16.0
[0.15.0]: https://github.com/stefanoginella/specstral/releases/tag/v0.15.0
[0.14.0]: https://github.com/stefanoginella/specstral/releases/tag/v0.14.0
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
