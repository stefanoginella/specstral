# Roadmap

## Next

- Whole-repo review: review an existing app (the target case: a client's AI-built app) and keep the client's repo free of Specstral files. In order: workspace mode (with B-026), the ad-hoc `/specstral:review`, the baseline whole-repo review with the external findings import and its markdown report, the baseline rerun, the AI-built-app checklist (R-001 `## Details`, R-005). The old M-007 to M-009, `strict` (I-003 D-08).
- Outside work and clones: work outside a command stays traced and safe. `status` and `release` find outside commits, `quick` adopts a PR, duplicate IDs are found and repaired (B-014 to B-016, B-018 to B-022).

## Later

- Extend slots (R-001).
- Feedback loop (R-001).
- ADRs (R-001).
- Glossary check (R-001).
- Inbox, `/specstral:inbox` (R-001).
- Branching modes `per-milestone` and `trunk` (R-001).
- CalVer (R-001).
- Packs (R-001); workspace mode is in the whole-repo review row.
- Core types `content` and `ops` (R-001).
- Codex plugin (R-001).

## Backlog

- B-001: Deploy marker on the `Gate 3: live write:` line (a contract change): today `uat` and `release` tell a deploy that the unit asks for only by the unit spec (seen in `uat-live-write` run 1 of the v0.1.0 release suite). (added 2026-11-15)
- B-002: `plan` hardening, if the variance comes back: step 2 keeps the frontmatter that `specstral new I` wrote; a `Done when` check that the rows show the IDs that `specstral new M --in` printed. (added 2026-11-15)
- B-003: Pause rule: a user who asked the session to wait made the model write a `- Pause:` line in `## Blockers` (not a contract line) to end the Stop-hook loop (seen in the v0.1.0 manual check M8). (added 2026-11-15)
- B-004: Rejected Lows of the v0.1.0 review: the pronoun "remove it" in the `build-rules.md` Deploy bullet; the `deploy-blocker-last` grader counts `2>&1` as a write and does not see `perl -pi`. (added 2026-11-15)
- B-009: Run the 8 `quick-*` smoke cases with the next change that reaches them: setup removed a spec citation from `plugin/skills/quick/SKILL.md` and from CLI hints, with no eval run. (added 2026-11-15)
- B-011: Rename or merge `architecture/acceptance-and-tests.md` (product AC and test rules): its name reads like `testing.md` (this repo's tests). Options: `ac-and-test-rules.md`, or merge into `define-build-uat.md`. (added 2026-11-15)
- B-012: Watch cross-area changes after the spec split into area files: a change that touches 4+ area files means the split is wrong. (added 2026-11-15)
- B-013: Area-file cap (12,000 chars): measure before a change. Many reads of 3+ area files per unit: files too small; big files read for one line: lower the cap. (added 2026-11-15)
- B-014: `status` warns about outside commits: commits on the default branch since the last release that are not from `setup` or a release merge. Today only a rule forbids them (`git.md` `## Branching`), and nothing detects them. (added 2026-11-15)
- B-015: `release` lists the outside commits on the default branch (B-014) in the gate-2 list and asks for their changelog entries, so the bump and the notes include them. Today they go out with no entry, because bumps come from units. (added 2026-11-15)
- B-016: Adopt path for outside work: `quick` accepts an existing branch or PR (for example, of an open-source contributor), writes the `Q-###` record, reviews its diff, and releases it. Today such a PR has no unit, no review, and no changelog entry. (added 2026-11-15)
- B-018: Duplicate IDs between clones: the skills run `git fetch` before `specstral new` (the scan reads remote-tracking refs), and the project CI runs `specstral check` on each PR. Today two clones can take the same ID before they push. (added 2026-11-15)
- B-019: `specstral renumber <ID>`: moves a duplicate global ID to the next free ID. Easy for a `B` row. A unit with commits keeps its old ID in the `Refs:` trailers, so decide that rule first. Today no verb repairs a duplicate. (added 2026-11-15)
- B-020: ID scan speed: the history scan of `specstral new` (`git log --all --patch`) grows with the commits that change `.specstral/`, and fails above 256 MB of output. Options: `-U0`, a cache of the scanned ref tips, a streamed read. Measure before a change. (added 2026-11-15)
- B-021: `cli.md` ID allocation text: say that the scan reads the history of all refs (the code does; the text says "all refs"), and add why there is no tracked counter file: it is per branch, so parallel branches take the same ID and conflict at merge. (added 2026-11-15)
- B-022: `AGENTS.md` block route line (a contract change): for a product change asked outside a command, the agent names the route first (`quick`, `plan`, or a backlog row), one time; on the user's "do it directly", it obeys. Soft rule; B-014 to B-016 catch the rest. (added 2026-11-15)
- B-025: ID scan false positives (a contract change to `cli.md`): the scan counts each ID in the text of `.specstral/`, so sample IDs use up real ones. `evals.md` names the milestone and initiative IDs with the numbers 001 and 002 as eval fixtures, so this repo's first IDs were I-003 and M-003. Fix: count only defined IDs (folder and file names, the first cell of a table row, the front matter `id:` line), in the files and in the history scan. (added 2026-11-15)
- B-026: Setup in workspace mode (R-001): the doc-conflict check of `setup` (M-003) skips `AGENTS.md` and `CLAUDE.md` files that git ignores, so the rules of a nested deliverables repo that the root repo ignores get no copy or conflict check. Decide how workspace mode checks them. (added 2026-11-16)
- B-027: Token budget per command (R-002): `check-budget.ts` caps only the always-on cost. Add a cap for each command's SKILL.md + always-read references (today `build` 13.3k, `uat` 14.7k, `quick` 18.3k). The feedback loop (R-001) gives the real numbers. (added 2026-11-18)
- B-028: Load references by step, not by command (R-002): `build` reads `review.md` and `test-quality.md` before code exists. Option: the CLI names the reference of the current step. Keep the invariants near the top of the skill (compaction). (added 2026-11-18)
- B-029: Lighter `quick` (R-002): it loads the most prompt of all commands (18.3k), on the path for the smallest work. Find the references that a quick of 3 ACs or fewer needs. (added 2026-11-18)
- B-030: Docs read back (R-002): a normal feature (3 milestones, lean) takes 9 sessions and about 180-240k framework tokens; 45-65k of it is project docs read again. Measure which files each command needs. (added 2026-11-18)
- B-031: Before the Codex port (R-001, R-002): list the rules that only a Claude Code hook enforces (AC-test edits, the Stop hook), and move what can move to `specstral check` or a git hook. (added 2026-11-18)
- B-032: Rule: at each new model release, try to delete prose from the skills and references, then run the evals. Why: the other tools get smaller with better models (R-002). (added 2026-11-18)
- B-033: `/specstral:research` command: a research question outside a unit has no command. It would spawn `researcher` agents, write an `R-###` file, and propose backlog rows. Seen: R-002 came from a plain session. (added 2026-11-18)
- B-034: User-run deploy in `release` (R-003): today `release` runs the deploy itself, so a deploy that needs the user's terminal (a passphrase, a hardware key) fails one time and stops the release before the tag. Add a planned path: show the exact command (a CI deploy: the SHA and the workflow URL), wait, and ask for the result. Yes: the tag. (added 2026-11-18)
- B-035: Deploy environments (R-003, a contract change): today Specstral knows one deploy. Read an optional `.deploy.yml` (keys `guard`, `branch`, `command`, `ci`, `workflow`, `watch`); `release` deploys the entry `production`, else asks at gate 2; `setup` writes a pointer in `## Environments`. Decide: a `branch` that is not the default branch (proposal: no deploy, a manual action). (added 2026-11-18)
- B-036: Preview deploy of a unit branch (R-003, a rule change to `principles.md` `## Safety`): decide if `build` or `uat` can deploy the unit branch to a test environment (with proof of test mode) for the user to accept or reject. Today the deploy rule names only a deploy to a live service, and the text is not clear for a preview. A host can block the preview: fall back to the user-run path of B-034. (added 2026-11-18)
- B-037: Deploy file changes in the gate-2 list (R-003): `release` lists the changes to `.deploy.yml` and to its `watch` files since the last tag, so the user sees a changed deploy command before the yes. Without the file: the deploy script that `## Environments` names. (added 2026-11-18)
- B-038: Learnings read by later milestones: no command reads the `## Learnings` of an earlier `report.md`, so a later milestone of the same initiative can repeat a mistake (a `Rule:` row is applied only at the next `plan`). `build` reads the `## Learnings` of each earlier milestone report of its initiative; also `define` for `strict`, which writes the task plan. (added 2026-11-18)
- B-039: Learnings triage in `release`: `release` reads only the `changelog:` list, `## Blockers`, and `## Findings` of a unit record, so a learning that is not a `Rule:` row is never read after its unit. `release` reads the `## Learnings` of the unit and writes each one that is a project rule as a `Rule:` row, which `plan` applies. No initiative report: it would be a second place for these facts. Decide: a gate-2 item, or the session's own choice shown in the list. (added 2026-11-18)
- B-040: Rule: test each new eval grader pattern with `node -e "new RegExp('<pattern>')"` before the AC-test commit (`testing.md` `## Rules`); JavaScript refuses inline flags such as `(?i)`, and such a grader fails in every run (M-004 F-13). (added 2026-11-18)
- B-041: The `no-history-question` judge of setup-changelog-unchanged and setup-changelog-kac reads the version-scheme `none` option ("dated changelog headings") as a history question: add the D-15 line of setup-changelog-baseline (M-004 uat: unchanged-5 failed 2 of 3 runs on it, case mean 0.94) (added 2026-11-19)
- B-042: Rule: tests create temp folders only through `tempDir()` of `test/helpers.ts`, never with a direct `mkdtempSync`; a lint or a test could check it. Why: a direct one leaks folders on each run (Q-003). (added 2026-11-19)
- B-043: Copilot CLI port, after Codex (R-004): Copilot CLI reads the Claude Code plugin layout and its `agentStop` and `preToolUse` hooks follow the Claude Code rules. Work: plugin-wide hooks (B-046), the vendored CLI (R-001), a model and effort map, evals through `copilot -p`. Check first: does `${CLAUDE_PLUGIN_ROOT}` expand in skill text? (added 2026-11-19)
- B-044: OpenCode spike (R-004): test on an installed version how a TypeScript plugin can force a continuation at the end of a turn (V2 has no `Stop` hook), if parallel spawns work, and how the commands look without a `specstral:` namespace. Then decide on a port. (added 2026-11-19)
- B-045: Antigravity CLI spike (R-004): run `agy plugin import claude` on the released plugin and list what is lost (skill hooks, `bin/`, model profiles); test if hooks fire inside agents. An agent can choose only a model tier, so decide if a two-tier map is good enough for `strict`. (added 2026-11-19)
- B-046: Host-neutral hooks (R-004, extends B-031): only Claude Code scopes a hook to one skill. On other hosts `specstral hook stop` and `specstral hook pre-tool-use` are plugin-wide, so they need to know if `build` or `quick` runs (for example a marker in `.specstral/.local/`) and if an agent runs (a host input per host). (added 2026-11-19)
- B-047: The `text-batch-2` judge of setup-no-ask-docs votes FAIL 3 times in each of 3 runs on batch-2 text that meets its criteria, while `claude -p --model claude-haiku-5-5` with the same criteria and text gives PASS: find what the harness judge sees differently (M-005 uat: case mean 0.80, `evals/results/m005/setup-no-ask-docs-3`) (added 2026-11-19)
- B-048: Characterization tests before a rewrite: tests that pin an app's current behavior, so a cleanup or rewrite of an untested app (for example an AI-built client app) can show that it changed nothing by accident. Today AC tests describe only new behavior. They belong to `define` and `build` (a rewrite unit), not to the whole-repo review (I-003 D-08). (added 2026-11-19)
- B-049: `plan` row removal (a contract change): `architecture/setup-and-plan.md` `## plan` and the plan skill name only a dropped `design` milestone as a row removal. Say how a re-plan removes a `planned` full row of any type: delete it with an initiative `D-##`, and never reuse its ID (the scan counts history). Seen: I-003 D-08 removed M-007 to M-009. (added 2026-11-19)
- B-050: The eval fixture tests leak temp folders: the `uat`, `strict-review`, `strict-review-clean`, and `quick-done` test files make a `bookmarks-*` folder with `mkdtempSync` in the system temp folder and never remove it, so each eval run leaves folders on the user's machine (737 found and deleted in the M-006 uat). Remove them in the tests, and clean up after an eval run. (added 2026-11-19)
- B-051: `## Findings` results drift from the defined forms: a session adds free text after the commit (`fixed in 40724ba: npm test runs…`), and `specstral check` does not flag it (M-006 uat manual run; also the 0.90 of review-unproven). Decide: a `check` rule for the result forms, or a clearer line in `review.md`. (added 2026-11-19)
- B-052: the Stop hook allows the stop while a background command or monitor runs, like a spawned agent, and the session ends its turn to wait for it instead of polling (`agents.md`, `prompt-rules.md`, `cli.md` `## Hooks`, `src/hooks/stop.ts`; a sensitive path, so rigor `strict`). Evidence: the M-006 build, where the hook blocked the stop twice during the 60-case eval run, and the session then polled in the foreground for about 25 minutes. → a new I-003 milestone (Does not change unreleased initiative work) (added 2026-11-19)
- B-053: Milestone ID lifecycle (a contract change, with B-049): milestone order is the row order of `## Milestones`, not the ID order (`cli.md` `status`, `setup-and-plan.md` `## plan`); `plan` gives a new milestone the next free ID, places its row, and never renumbers; `check` counts an ID that was a folder or a row in the history as known (retired, not broken). Evidence: the plan of I-003 M-006 moved 3 `planned` rows to M-007 to M-009, so M-006 meant adhoc-review and then review-gaps; after I-003 D-08 removed those rows, `specstral check` reports 12 broken references to M-007 to M-009. → a new I-003 milestone (Does not change unreleased initiative work) (added 2026-11-19)

## Deferred

- Rerun `/specstral:setup` on this repo to remove the copies and conflicts in `AGENTS.md` and `CLAUDE.md` (I-003 D-05) (due at the I-003 release)

## Manual actions

- setup: When the repo is public, protect `main` on GitHub (no direct or forced push, PR only, admins included): rerun /specstral:setup.
