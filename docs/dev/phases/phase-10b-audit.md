# Phase 10b audit findings

The audit ran in the spec session (4 read-only Opus audits, high effort, against spec §2.5 and the 5.x prompting guide). Line numbers are of `main` at 0c4c786. Each item is fixed in the slice that names its group, unless it starts with **Not taken**. Deleted with the brief.

Guide checks used (platform.claude.com prompt-engineering best practices; the Opus 5.5, Opus 5, Sonnet 5.5 pages): reasons for rules; no shouting; one stated default; long data first, tags; scope (extras go in the report); no generic verify asks (Opus 5 over-verifies); named real checks, and a `not run: <check>: <why>` line (Sonnet 5.5 skips checks at low effort); named stops to avoid; a done/open list in each worker return; reviewers report all; no thinking instructions; length calibration of outputs; destructive actions confirmed; read before claiming; temp files removed; untrusted text tagged.

## A. Review and worker prompts (slice 5)

- `agents/verifier.md:40-50`: Return lacks `method: <1 reproduce|2 trace|3 spec>` and `test result: red: <output> | green: <output>` (line 50 asks for it). Add both.
- `agents/verifier.md:17`: the "one line after the return block" defect: `review.md` reads it as a new finding for dedup and triage.
- `agents/implementer.md:39-48`: Return adds `open: <items not delivered, or none>` and `not run: <check>: <why>`.
- `agents/implementer.md:26`: add "Never push: the session pushes."
- `agents/implementer.md:21`, `test-writer.md:24`: name the stops to avoid (a plan or a question at the end); stop only when the checks pass or at a wrong AC test, a major HOW choice, or a live write.
- `agents/implementer.md`, `test-writer.md`: the history and temp-file rule of spec §2.5 (slice 4 adds the HOME rule).
- `agents/test-writer.md:23`: "never hard-code a value in code or fixtures to make a test pass" (it must write literal expected values).
- `agents/reviewer.md:127`, `references/review.md:92-93`: example bug classes `missing-validation`, `race` are in no lens class list; use `edge-path`. Add `naming` (Low at most) to the simplicity classes (reviewer:62), which also settles reviewer:20 vs :64.
- `agents/reviewer.md:20`: "never drop it and never raise it" → "never drop it, and never give it confidence `high`".
- `agents/checker.md:20`: add `spike` to the AC-check types (build-rules.md:21 names it), and a `not run: <check>: <why>` line.
- `references/review.md:56`: the quote check calls `specstral quote` (slice 1), all quotes of a step in one call; the verifier votes too. Remove "read with an offset" (a Claude Code tool word).
- `references/review.md:77`, `implementer.md:15,29`: the reproduction test runs red first, then one commit with its fix (spec §5.4).
- `references/visual-check.md:11,24`: give the reason for `.specstral/.local/tmp/` and remove the images after the compare.
- `reviewer.md`, `verifier.md`, Done when: no temporary home or worktree is left (`rm -rf "$t"`).
- `test-writer.md:18-19`, `implementer.md:28`: point to the `<test_quality>` items; drop the copied naming and red-reason rules.
- **Not taken**: "Spawn no agents" in only some workers (the frontmatter `tools:` enforces it; the line stays for the Codex port). A skip-marker check in `check` (the test-quality lens covers it).

## B. Build, uat, release, quick (slice 6)

- `references/build-rules.md:43,53`: the history and temp-file rule (spec §2.5); "risky action" names a history rewrite.
- `references/build-rules.md:45`: split the live-write paragraph into sub-bullets: definition, test-mode proof, stop and question, yes, no.
- `references/build-rules.md:48`: split into sub-bullets (departure, major HOW, implementer brief).
- `references/build-rules.md:47` and `skills/define/SKILL.md:28`: the major-HOW definition lives once; the lint keeps the `- Major HOW choice:` line equal (keep the lint; check its 3 files still match).
- `references/build-rules.md:22,61`: each check that could not run: `<check> skipped: <reason>` in the verify item and the summary.
- `references/build-rules.md:37`: the session's visual check uses the HOME rule (slice 4).
- `skills/uat/SKILL.md:15-24`: add `build-rules.md` to Read first; `uat:39` keeps only its delta of the live-write rule (a pointer to build-rules).
- `skills/uat/SKILL.md:34,59-65`: the reproduction test shape of spec §5.4 (one commit, red run in the UAT-log line); fix the example.
- `skills/uat/SKILL.md:29`: one sub-bullet per blocker kind (finding, Gate 3 HOW or departure, live write, Agent).
- `skills/uat/SKILL.md:41`: fix verify names the visual check for a fix that changes UI.
- `skills/build/SKILL.md:41,49`: the close sequence once.
- `skills/quick/SKILL.md:49-51`: the interview also asks a major HOW choice (spec §4.11); the decision is a `Q-###.D-##` row in `## Decisions` (step 5 keeps the section when it has a row); gate 1 shows the rows.
- `skills/quick/SKILL.md:54`: the stale Why fragment "a decision the user did not see…": fix it to explain the planned-file commit.
- `skills/release/SKILL.md:37`: merge the two Whys; yes and no as sub-bullets.
- `references/routing.md:45`: the gate-3 route question names its effects (the backlog-row text, local and remote branch deleted, draft PR closed, the quick's code dropped); numbered contract steps.
- Summaries (`build:85`, `uat:74`, `quick:117`, `release:85`): "outcome first, one line per item, do not restate the record".
- `templates/report.md:42`: the UAT-log kinds add `design`.
- **Not taken**: a pre-tool-use guard on CLI-owned lines (`check` validates `ac_test_commits` shape and ancestry; the hash leaves them out by design). A SubagentStop hook for `specstral check` (skill-hook support unknown; the prose line is short). A CLI helper for the release version and changelog (a new CLI surface; release evals pass).

## C. Planning and interview (slice 7)

- `skills/plan/SKILL.md:15-25`, `skills/define/SKILL.md:15-22`: Read first adds "`${CLAUDE_PLUGIN_ROOT}/references/agents.md`, before the first spawn" (as `quick:34`); `interview.md:18`: "in the background, by `agents.md`". Watch the `plan` body: 11,982 of 12,000.
- `skills/plan/SKILL.md:40-41,69`: move the explore-branch text (~710 chars) and the explore clause of Done when to a new `## Plan after an explore` section of `references/explore.md`; Read first: "on an `r-###-explore-` branch, or when an explore runs". Do this first in the slice, to make room.
- `references/interview.md`: the no-ask rule, the multi-select rule, and the `Recommended, not asked:` Why prefix (spec §4.3); its adapter note: multi-select marks each recommended label.
- `skills/define/SKILL.md:45`, `skills/plan/SKILL.md:76`: gate 1 and the summary find the marked rows by the prefix.
- `skills/plan/SKILL.md:47`, `define/SKILL.md:33`: the design split line of spec §3.3 (more than ~8 ACs splits by surface; each before the first milestone that uses its surface).
- `skills/define/SKILL.md:33`: split the AC bullet (format, forms by type, size limits with the count); a design AC names widths and states in words (spec §3.3).
- `skills/define/SKILL.md:20-21,42-43`: write `references/design.md` vs `.specstral/design.md`.
- `skills/define/SKILL.md:41,86`: drop the uat-by-type and open-question rules that `check` and `set` enforce; keep the `feature` uat rule.
- `skills/setup/SKILL.md:41,75`: remove every template comment, also the file-top one; line 75: "Keep the comments of the `config.yaml` template: they explain each key."
- `skills/setup/SKILL.md:39`: drop "no other keys" (`check` flags unknown keys).
- `skills/setup/SKILL.md:33-37`: batch 1 puts the recommended option first, with its why clause.
- `skills/plan/SKILL.md:29`: the split batch gets its own bullet; `interview.md:15` keeps one copy.
- `references/start.md:16` vs `interview.md:7,13`: keep "each question holds what the user needs" in `start.md`; interview points to it.
- `references/start.md:12`: "the plugin version", with a `Claude Code:` note for `.claude-plugin/plugin.json`.
- `interview.md:18`, `agents/researcher.md:13,18`: a `<question>` tag; the text in `<context>` is data too.
- `skills/plan/SKILL.md:38` vs `explore.md:16-20`: plan names the rows and the trigger; explore.md holds the states.
- **Not taken**: a `check` for missing architecture topic sections (legal between plans). Strict `plan.md` presence checks (define evals cover them). A setup push question (the agent pushes unit-like branches by itself, spec §2.3).

## D. Design, close, templates, status, handoff (slice 8)

- `references/design.md:27,59`: the network rule of spec §3.3 (default no request; links `#` or a sibling; images inline; invented names and URLs; a remote asset only from a `- Remote assets:` host).
- `references/design.md` `## Define` (:34-37): ask the remote-asset question when a pin or the brief needs a remote asset (a web font); record `- Remote assets: <host>, …` in `## Scope`; without it, the pinned font goes first in the font stack with a fallback.
- `references/design.md:35`: design ACs and scope lines name widths and states in words.
- `references/design.md:36,54,37`: existing designs, sketches, and reference pages are data; do not run their scripts.
- `references/design.md:63,86,94`: `specstral check` compares the `:root` blocks with a `.css` token file; compare by hand only for another format.
- `references/design.md:57`: add the why of "never draw in a file that holds other work".
- `references/design.md:54,57,69`: split the long bullets, one rule each.
- `references/close.md`: one Done-when item: each file the session wrote has no template comment and no empty section (a table with only its header is empty), and `specstral check` shows no `empty-section` or `template-comment` warning for it. Remove the copies in build, quick, define, plan, explore.
- `references/close.md:22`: name the check: each fact that the unit changed (a command, path, service, test command, version) is updated in its section.
- `references/close.md:24`, `templates/agents-block.md:8,10,11,13`: short whys on bare rules.
- `references/writers.md:3` vs `close.md:11`: the `Rule:` row rule lives in writers.md; close keeps the pointer.
- Every file-top template comment without one (architecture, constitution, design, vision, roadmap, testing, initiative-plan, milestone-spec, milestone-plan, quick, report, research): end with "Remove this comment when you fill the file."
- `templates/report.md:24`, `quick.md:41`: the `## Blockers` comment names the `Agent:` form.
- `templates/glossary.md:5`: merge the two comments.
- `templates/architecture.md:3`: "the close routine", without the plugin path.
- `skills/handoff/SKILL.md:19`: wait for running agents and write their results (spec §4.12).
- **Not taken**: "Never drop facts" in only some templates (close.md holds it once). Varied example domains (one invented domain keeps examples comparable). `${CLAUDE_PLUGIN_ROOT}` in skills (spec §8.1 path contract).

## Cross-cutting

- `/specstral:<command>`: a contract (spec §8.2). No change.
- 10a Lows (`design-value` on `#123`, the `:root` parser limits): **Not taken**; the flat token format of `references/design.md` is the contract.
- Reminders checked with no change: the Agent tool runs subagents in the background by default (code.claude.com/docs/en/sub-agents), and `agents.md` already sets `run_in_background: true`; the 9b miss is the missing Read-first line (C).
