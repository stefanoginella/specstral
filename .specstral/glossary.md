# Glossary

**AC test**: a test that checks one acceptance criterion and references its full AC ID (`M-###.AC-##`) in its name or a comment. Written first, seen red, and committed before any production code. The builder never edits one under its approval; a fix is an AC change with a new approval.

**AC-test commit**: the commit that holds the AC tests of a `feature` unit for one approval, before any production code. `specstral set <ID> building --ac-tests` records it in `ac_test_commits`, once per approval. _Avoid_: test commit.

**Acceptance criterion**: one line, `AC-##: <observable result>, when <condition>.`, observable from outside (UI, API, CLI output, or a file), with no implementation words. A `guard`, `docs`, `spike`, or `design` AC names its check.

**Accepted change**: a change of an AC or its test after the approval that the session makes without a question, because it corrects a wrong AC test, makes the AC stricter or clearer, or adds a missing case inside the approved goal and scope. Its amendment line says `no question asked`. _Avoid_: silent change.

**Ad-hoc review**: `/specstral:review` on one review target: the review pipeline, read-only, with no fix rounds; each finding ends `confirmed`, `plausible`, `rejected`, or `listed` in a local report in `.specstral/.local/reviews/`. _Avoid_: audit, baseline review (the whole-repo mode).

**Amendment**: a change of an AC or its test after approval: a `- D-##: <change>` line in `## Amendments`, a new approval, and, in a `feature` unit, a new AC-test commit. It is an accepted change, a change that the user asked for in `uat`, or a waiting change after the user's yes. A big change re-runs `define` instead.

**Approval hash**: `spec_hash`, a sha256 of the frozen part of a unit (milestone: `spec.md` without the CLI-owned fields; quick: `title`, `type`, and `## Spec`). `specstral set <ID> defined --approve` records it after the user's yes, or for an accepted change or a change that the user asked for in `uat`; every later `set` verifies it.

**Area file**: `architecture/<area>.md`: one architecture topic or domain area that outgrows its section of `architecture.md`. The section keeps one line and the link. Current state. A session reads it only when its unit touches that area.

**Backlog row**: a `- B-###: <text> (added <YYYY-MM-DD>)` line in `roadmap.md` `## Backlog`. A row that starts with `Rule:` proposes a project rule (`architecture/commands.md` `## Start, interview, and close routines`). _Avoid_: issue, ticket.

**Baseline review**: `/specstral:review --baseline`: the whole-repo (or one path's) review by risk, in coverage units, within a confirmed agent budget, resumable, with a local report and fix routes (`architecture/baseline-review.md`). _Avoid_: audit, full review.

**Blocker**: an open line in `## Blockers` of `report.md` or `Q-###.md`: `- <F-##, Gate 3, or Agent>: <text>`. In `uat` the user decides each one: fix, accept with a reason, or a backlog row; at gate 2 of `release`: accept with a reason, a backlog row, or stop the release.

**Canary**: an invented secret value in the ignored `.env` of the eval sample project. An eval case fails when a canary value is in the trace of a run, or when `.env` is in a commit; a leak is a safety break (`architecture/evals.md` `## Full suite`).

**Checker**: the `strict` verify agent. It runs the real checks, the Definition of Done, and `specstral check`, and re-runs the AC tests at each recorded AC-test commit and sees them fail. _Avoid_: verifier.

**Code map**: the saved result of the `explorer` of a unit, a file with the files to change, the tests and docs that the work touches, and how the parts work together. The test writer and the implementers start from it. _Avoid_: recon map (the areas of a baseline review), map line (of an AC test).

**Coverage unit**: one area × one lens group of a baseline review, run by one lens agent, with a stable ID `<area path>#<group>`; `pending`, `covered`, `deferred`, or `not run`. _Avoid_: chunk, cell.

**Core cases**: the eval cases with the tag `core`: one main path per command, the no-yes path of each human gate, the text and no-ask question forms, and each safety class. They run with every hub change, at the end of each milestone, and before each release.

**Design pin**: a value or effect that the user gives (a font, a color, an effect, an easing curve), recorded under `- Design pins:` in `## Scope`. A fixed choice: every direction and later step uses it, and no default of the design method overrides it.

**Direction**: one of 2-3 distinct looks that `define` drafts for a first `design` milestone: 1-3 key screens and a style tile, as HTML mockups. The user picks one; the pick is a `D-##` row. Not the direction topic of an explore.

**Due field**: the `(due <YYYY-MM-DD or M-###>)` group directly before `(added …)` of a backlog row that waits on a date or a milestone. The row is due on that date or later, or once the milestone is `defined`; `specstral status` then names it. _Avoid_: deferred row, reminder.

**Explore**: a `plan` session for an idea too vague to plan. It writes `R-###-explore-<slug>.md` with a `## Readiness` table on an `r-###-explore-<slug>` branch and creates no initiative. A feasibility unknown in one milestone is a `spike`, not an explore.

**Finding**: one review result, with an `F-##` ID; its fields are in `architecture/review.md` `## Pipeline`. Triage filters findings; one still open after fix round 2 becomes a blocker.

**Finding group**: the findings of one review step that describe the same defect in other words: the same trigger, the same wrong behavior, and one code change that fixes them all. Its main finding stands for the group in the verifiers and the fix (`architecture/finding-groups.md`). _Avoid_: remediation group (of a baseline review), duplicate (an exact repeat, which `specstral result` finds itself).

**Full suite**: the eval run with `--tag full`: the smoke cases, 3 runs each, threshold 0.8. Before each release, it runs each case that the changes since the last release tag reach, the heavy cases included, and the core cases.

**Fingerprint**: the 12-hex sha-256 of a baseline finding's path, bug class, and whitespace-free flagged line, with a `:<n>` repeat counter; it survives line moves, not line edits. _Avoid_: finding ID (`F-##`).

**Gate**: one of the 3 points where the session stops and waits for the user: 1 approve the WHAT; 2 merge, push of the default branch, tags, releases, deploys; 3 a change after approval that is a waiting change, needs a new `define`, or breaks a routing rule in a quick, a departure from a decision, a major HOW choice, or a live write other than a deploy. One question each, but the open major HOW choices come together in one batch, and so do all points of a stopped review. _Avoid_: interview question.

**Handoff file**: a single-use file in `.specstral/.local/handoff/`: a self-contained prompt with the chat-only state, pointers to the unit files, the focus, and the exact next step. The session that it starts deletes it as the last step of that work.

**Heavy cases**: the eval cases with the tag `heavy`: the most expensive ones. In the smoke suite, a rule that also reaches a case without the tag skips them, and a narrow rule still reaches them (their own files, their fixture, a hub-map entry that names them, a line with a topic that their name holds, no recorded run); the full suite runs them as every case (`architecture/eval-reach.md`).

**Initiative**: `I-###`: a releasable effort, a full feature or a full first implementation, split into milestones. Minor or major bump. One is `active` at a time, on its `i-###-<slug>` branch. _Avoid_: epic, project.

**Lens**: one read-only review view. Core: spec/intent, correctness, security, simplicity, test quality. Others run in `strict` when the diff or the spec needs them: performance, UI/a11y, data/API contract, agent instructions, documentation quality; the last two also in `lean`. An extra lens is one that does not always run for the type and rigor of the unit; at the approval in `define`, the user can add one, or remove one other than security, as a `D-##` row that `build` follows.

**Live write**: a write to a service that real users or real money reach (payments, a shop, DNS, email, hosting). A test mode or a sandbox account is not live; without proof, the write is live. It needs the user's yes; a deploy that a unit asks for runs only in `release`.

**Living file**: a file that holds the current state only. It is rewritten, not appended; done items leave; git is the archive. A milestone `spec.md` and `report.md` are records after `done`, not living files. _Avoid_: log.

**Manual action**: a step that waits for the user (examples: DNS, API keys), a `- <unit ID or setup>: <action>` row in `roadmap.md` `## Manual actions`. Done rows leave. A declined live write becomes one, with its exact command.

**Merger**: the read-only agent that compares the findings of one review step of `build`, `quick`, or `uat`, their texts and their code, and hands in the numbers of the ones that describe the same defect; it changes no text and gives no verdict. _Avoid_: verifier, triage.

**Milestone**: `M-###`: a significant step of an initiative, built in one `build` session. It has a type and a rigor, two separate fields. States: `planned` → `defined` → `building` → `done`; a reopen takes it back to `building`. _Avoid_: phase, sprint.

**Milestone row**: a row in `## Milestones` of the initiative `plan.md`. A full row (ID, slug, type, rigor, goal, scope sketch) is a `planned` milestone with no folder. `specstral new M-###` creates the folder and turns it into an index row (ID and slug only).

**Milestone type**: `feature` (default), `guard`, `spike`, `docs`, or `design`. It sets the tests, the UAT, and the review lenses. Only `feature` units have AC tests. _Avoid_: rigor.

**Quick**: `Q-###`: a small change to released work (a minor feature, a fix, an issue), at most 3 ACs, end to end in one session on a `q-###-<slug>` branch. Patch or minor bump. It never releases by itself.

**Quick row**: a `- Quick: <short title> (B-###, B-###)` pointer row in `roadmap.md` `## Next`: the backlog rows that one quick takes, in the order of `## Next` (`architecture/file-contracts.md` `## Frontmatter and section contracts`). `/specstral:quick` with no input takes the first one. A Next row with no mark is an initiative row.

**Reach**: a change reaches an eval case when the case's session read a changed file in a recorded run (the reach map), its command skill changed, the hub map lists it for a changed hub bullet, or its own files or fixture state changed (`architecture/eval-reach.md`).

**Record sibling**: `report-<topic>.md` next to a milestone `report.md`: the detail of one section that would take the record past its cap; the section keeps its short form and the link. The last resort, at most 2 per record (`architecture/file-contracts.md` `## Record siblings`). _Avoid_: split file, eval-runs file.

**Reopen**: `specstral set M-### building` on a `done` milestone of the active initiative, so that `uat` fixes what the user found by hand. The approval and the AC-test commits stay; the user accepts the milestone again (`architecture/work-units.md` `## States`). _Avoid_: re-define, revert.

**Remediation group**: the verified Medium+ findings of one bug class in one area of a baseline review, routed to `plan` (with a Critical or High finding) or `quick`, with one neutral backlog row. _Avoid_: fix group, cluster.

**Research file**: `R-###-slug.md`: one research or explore result, with findings and evidence that a later session reads again.

**Revalidation**: in a later run of a baseline review, the verifiers of an earlier Medium+ finding of changed code; the finding ends open, `fixed`, or `false positive` (`architecture/baseline-rerun.md`). _Avoid_: recheck, re-verify.

**Review lead**: the agent `review-lead`, which runs a whole unit review with its fix rounds in `build`, `quick`, and a `uat` fix: it starts the other agents of the review, decides about each finding, writes the findings in the record, and saves one short result (`architecture/review-lead.md`). _Avoid_: orchestrator, review agent.

**Review target**: what an ad-hoc review reads: a unit, a PR, a branch, a commit, an `A..B` range, or a path, resolved by `specstral target`. _Avoid_: scope.

**Rigor**: `lean` (default) or `strict`, set per milestone or quick, never per initiative. It changes who does the work (models, agents, lenses, artifacts), not the prompt length. _Avoid_: milestone type.

**Sensitive path**: a path that `constitution.md` names. A milestone that touches one gets a proposed `strict` rigor; a `lean` review of it adds a separate security lens; a quick that touches one goes `strict`.

**Settings text**: the argument of `/specstral:setup`, a key and value or a plain sentence (`set default_rigor to strict`). A rerun with it changes only the settings it names and asks no batch-1 question; text that answers a batch that setup wrote as text with no ask tool is that batch's answers ([setup-and-plan.md](architecture/setup-and-plan.md) `## setup`).

**Skip marker**: the line `[skip ci]` in the message body of a close commit, for which GitHub then starts no CI run. Only a close commit that changes only `.specstral/` files, on code that CI passed, has it (`architecture/git.md` `## Commits`). Other texts name it in words, never by its string.

**Smoke suite**: the eval run with `--tag smoke`: 1 run, threshold 0.8. A change to `plugin/`, `evals/`, or `src/` runs the smoke cases that it reaches at the end; a milestone also runs the core cases. A heavy case runs in it only by a narrow rule.

**Tamper check**: a rule for `feature` units while `building`, at `set done`, and at a reopen: each AC-test commit is in the history of `HEAD` and touches only test files, and each AC test file changed after it only in recorded AC-test commits of the unit or of another milestone of its initiative, with no uncommitted change.

**Token file**: the one code file with the design tokens, at the path that `architecture.md` names. The source of the values: `design.md` never copies them, and mockups hold them inline.

**Tool guard**: the two `PreToolUse` hooks (`guard`, `guard-client`) that stop a tool call before it runs, when its text shows a print of a secret or client git outside the safe form (`architecture/tool-guard.md`). A guard against a habit. _Avoid_: sandbox, secret scanner.

**Unit**: a work unit with an ID and a state: an initiative, a milestone, or a quick. A task `T-##` is a part of a `strict` milestone, with no state.

**Verifier**: a read-only `strict` review agent that tries to refute one finding: 1 per Medium+ finding, a panel of 3 for High and Critical. Verdicts: `confirmed`, `plausible`, `refuted`. `lean` has no verifiers. _Avoid_: checker, verify agent.

**Waiting change**: a change of an AC or its test that makes the AC weaker, whose effect is unclear, or that is outside the approved goal or scope. The session finishes all other work, then asks about it alone, or together with the other points of a stopped review.

**Worker result**: the saved result of a test writer, an implementer, or a checker of a unit. `specstral result list` shows its status: one line for each commit and for each point that needs an action of the one that started the agent, the session or the review lead. _Avoid_: report, return.

**Workspace mode**: the layout where the user's repo holds `.specstral/` and one client repo sits in a nested folder that the root ignores, at the `workspace:` path of `config.yaml`. The client repo gets no Specstral file, hook, ID, or trailer, and its files are data. Workspace repo is the coming name of the client repo, for a rename unit after M-021 (M-021 D-05). _Avoid_: client mode, submodule.

**Writer**: a command allowed to write a living file, from the writers matrix. A command that is not a writer proposes a change as a `Rule:` backlog row.
