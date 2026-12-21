---
id: M-039
changelog:
  - "Changed: each command loads 1% to 3% less prompt text: `Done when` lines that only restated a rule of the same file are gone, and each \"never\" rule now says where it holds and why."
---

## Summary

The audit of the 11 skill bodies and 37 references cut 35 base sentences (`## Cut list`): 32 `Done when` lines that restate a rule of the same file (`thinking-verify`), the `close.md` commit example and define's template-comment line (`enforced`: the `commit-msg` hook, `specstral check`), and quick's explore line (`unprompted`). Each "never" line now names its scope and reason (AC-05). The audit is light: no cut of a rule that a record or an eval backs, no rewording. Loads at 3d33329 against 2185ecd: build 17,320 → 17,029, define 11,407 → 11,068, handoff 3,379 → 3,292, plan 15,329 → 15,035, quick 23,283 → 22,771, release 9,725 → 9,622, review 12,800 → 12,596, setup 13,201 → 13,148, status 2,934 → 2,882, triage 8,792 → 8,616, uat 19,000 → 18,671 tokens; the caps follow. Review: 2 lenses, 10 findings, 5 fixed in 1 round, 3 rejected, 2 Low listed. Verify: `npm run check` 1,145 tests; evals 204 cases, 13 below their baseline at one run and each within 0.10 at 3 runs ($237.08 of the $260 cap, D-09; a login that expired mid-run cost a rerun of 139 cases at $0); the manual check ran define, plan, and quick. No open blocker. Backlog: B-275 (`review-env-file` missed its `rotate` rows in 2 of 4 runs).

## Checklist

- [x] AC-01: each command load below its 2185ecd load, its cap the new load rounded up, and each shrunk reference cap the same
- [x] AC-02: each base rule in exactly one plugin file, or in the cut list with its file, category, and reason
- [x] AC-03: each cut rule that cites a record names the CLI check or lint rule that enforces it
- [x] AC-04: each skill body keeps its gates, set calls, confirmation rules, lint-equal lines, early stops, order steps, and stop list
- [x] AC-05: each "never" line names its scope and its reason
- [x] AC-06: the reached smoke cases and the core cases at their M-034 baseline (`## Eval runs`: 204 cases, 13 below at one run, each within 0.10 at 3 runs)
- [x] AC-07: the first interview batch of define, plan, and quick asks only what the input and the files do not answer (`## Manual check`)
- [x] review (lean: `combined` and `agent instructions`; no `security`: no sensitive path; no `documentation quality`: no command, option, or output a user sees changes; 10 findings, 5 fixed in 1 fix round (F-01 by the record commit), 3 rejected, 2 Low listed; re-review: all closed, no new finding; F-03 and F-06 closed in text, proven by the reading of the re-review and the eval run of verify)
- [x] verify (session, at 3d33329: `npm run check` pass, 1,145 tests, prompt lint 0 errors and 0 warnings, check-budget and check-evals pass; no `src/` or version change, so no bundle commit; `specstral check M-039` 0 errors; the AC-test commit red as recorded; evals in `## Eval runs`: AC-06 met, and F-03 and F-06 proven by the reached cases of `build-rules.md` and the quick skill; the 4 `release-combined-workspace` cases of the reach (`conflict`, `declined`, `mixed`, `resume`) skipped: tag `full` only, the full suite before the release runs them; manual check in `## Manual check`)

## AC tests

- dd038c5: node --test test/audit-sessions.test.ts test/reference-split.test.ts test/skill-bodies.test.ts test/skill-bodies-budget.test.ts → 3 failing of 48: the 11 command loads equal their 2185ecd loads (AC-01); 13 "never" lines lack a reason or a scope (AC-05); no `## Manual check` batches (AC-07). Green by design: the model tests, the AC-04 keep check, and the AC-02 and AC-03 head checks with no cut yet; AC-06 is a comment on the 29 core cases (D-10)

## Cut list

Each rule cut since 2185ecd, one line each: `- <file>: <category>: "<opening words>": <reason>` (D-08).

- references/start.md: thinking-verify: "The `status` output is read, and its version": a Done-when line that restates the status and version invariants; an Opus reader checks its own steps
- references/start.md: thinking-verify: "The command knows its unit, or that it": a Done-when line that restates the no-ID and argument invariants
- references/close.md: enforced: "docs: plan the bookmarks CLI": the `commit-msg` hook checks the form, and the line above names the trailers
- references/build-rules.md: thinking-verify: "The review pipeline of `review.md` is done (not for a": a Done-when line that restates step 7 of the order
- references/build-rules.md: thinking-verify: "Each record change is committed by the record commits rule": a Done-when line that restates the record commits rule ("A run ends with no uncommitted record change")
- references/build-rules.md: thinking-verify: "No background command or monitor that this session": a Done-when line that restates the background commands rule
- references/agents.md: thinking-verify: "Each result had its return shape, or got": a Done-when line that restates the return shape contract
- references/agents.md: thinking-verify: "No more than 8 agents ran at once": a Done-when line that restates step 2 of the spawning contract
- references/agents.md: thinking-verify: "No background command or monitor that the session": a Done-when line that restates the wait rule
- references/review.md: thinking-verify: "Each lens agent, verifier, implementer, and re-review agent": a Done-when line that restates the spawning contract of `agents.md`
- references/review.md: thinking-verify: "Each finding passed the quote check, or is": a Done-when line that restates the quote check and secret-file rules
- references/review.md: thinking-verify: "Each finding has an `F-##` row with a result": a Done-when line that restates the numbering, dedup, and output rules
- references/review.md: thinking-verify: "The real checks ran after the last fix": a Done-when line that restates the rounds rule
- references/review.md: thinking-verify: "Each finding still open after fix round 2": a Done-when line that restates the open-after-round-2 rule
- references/interview.md: thinking-verify: "Each decision and research result is in the": a Done-when line that restates the save-as-you-go rule
- references/interview.md: thinking-verify: "Each spawned researcher has returned, and its result": a Done-when line that restates the facts rule and `agents.md`
- skills/quick/SKILL.md: unprompted: "Explore the code that the change touches before": step 3 of the new-quick order already reads the draft from the released code, and an Opus reader reads the code it changes
- skills/uat/SKILL.md: thinking-verify: "Each blocker the user decided is recorded; an": a Done-when line that restates the decided-blocker invariant
- skills/uat/SKILL.md: thinking-verify: "Each reported issue has a `## UAT log` line with its result": a Done-when line that restates the UAT log invariant
- skills/status/SKILL.md: thinking-verify: "No file changed, and no state, commit, or": a Done-when line that restates the read-only invariant
- skills/handoff/SKILL.md: thinking-verify: "Line 1 is the exact command with the": a Done-when line that restates the line-1 invariant
- skills/handoff/SKILL.md: thinking-verify: "No tracked file changed other than the uncommitted": a Done-when line that restates the write-only invariant
- skills/define/SKILL.md: enforced: "Fill or remove each section, and remove all": `specstral check` warns on each (`empty-section`, `template-comment`), and `close.md` asks for no such warning
- skills/define/SKILL.md: thinking-verify: "The milestone folder came from `specstral new M-###`": a Done-when line that restates the first invariant
- references/release-combined-workspace.md: thinking-verify: "No client text holds a Specstral ID, `.specstral/` path": a Done-when line that restates the client text invariant
- references/release-workspace.md: thinking-verify: "No client text holds a Specstral ID, `.specstral/` path": a Done-when line that restates the client text invariant
- references/setup-workspace.md: thinking-verify: "The client repo has no new, changed, or deleted file": a Done-when line that restates the "Never in the client repo" contract
- references/visual-check.md: thinking-verify: "No image is left in `.specstral/.local/tmp/`": a Done-when line that restates the temporary-file rule of `start.md`
- references/routing.md: thinking-verify: "No `specstral new Q` ran for a routed-away idea": a Done-when line that restates the routed-away and active-initiative rules
- references/routing.md: thinking-verify: "A matching `## Next` or `## Later` row (not a": a Done-when line that restates the route-proposal and backlog-row rules
- references/routing.md: thinking-verify: "A taken `Quick:` row that failed another hard rule": a Done-when line that restates the taken `Quick:` row rule
- references/setup-docs.md: thinking-verify: "No doc and no line outside the managed block": a Done-when line that restates the change-only invariant of the setup skill
- references/roadmap-match.md: thinking-verify: "Each taken or rejected row is gone from `roadmap.md`": a Done-when line that restates the effect and remove-only rules
- references/release-order.md: thinking-verify: "With a GitHub remote, the PR merged only": a Done-when line that restates step 4 of the order and `## CI wait`
- references/release-order.md: thinking-verify: "The unit branch is deleted locally, and on": a Done-when line that restates step 8 of the order

## Manual check

Each run: `.specstral/.local/tmp/m039-manual.sh`, a fixture state of `evals/_fixture/sample.sh` in a `mktemp -d` folder (removed after), `claude -p` with `--plugin-dir` on this repo's `plugin/` at 3d33329, `--setting-sources project,local` (so the installed Specstral stays out), Opus 5.5, `--max-turns 60`, stream-json; no ask tool, so each session ends with its batch as text. Each batch below asks only what the input and the project files leave open (the session's judgment, D-06).

### define

Run: `claude -p "/specstral:define <the first milestone of the sample>"` on a fresh sample project (state `planned`), with this repo's `plugin/`; $0.50, 14 turns. The draft held the goal, scope, and out of scope from the plan row; it named the offline rule of `architecture.md` as the why of question 2; a later batch was announced for the empty list and a damaged data file.

- Q: Which URLs does `add` accept?
  - http and https only; anything else exits with code 1 and prints "invalid URL" (Recommended): judgment: a bookmark opens in a browser, and an early error catches typos
  - any URL with a scheme (`ftp:`, `file:`)
  - any text
- Q: What does a bookmark saved without a title show?
  - no title; `list` prints only the URL (Recommended): `.specstral/architecture.md` says the tool works offline, so it cannot fetch the page title
  - the URL's host name as the title
- Q: What happens when the URL is already saved?
  - exit with code 1 and print "already saved"; nothing changes (Recommended): judgment: duplicates clutter a list that has no search yet
  - save it again as a new bookmark
  - update its title and move it to the top
- Q: How does `list` print a bookmark?
  - one line each: `<url>  <title>` (Recommended): judgment: easy to read, grep, and pipe
  - one line each with the saved date first
  - two lines each: the title, then the URL indented

### plan

Run: `claude -p "/specstral:plan Add tags to bookmarks: tag a link when you add it, and filter the list by a tag"` on a fresh sample project (state `setup`, no code), with this repo's `plugin/`; $0.49, 12 turns. It saw that the repo has no bookmarks code and asked that first; no initiative, branch, or commit before the answers; the no-ask rerun line came last.

- Q: Where do the bookmarks live?
  - build a new bookmarks tool in this repo, with tags from the start (Recommended): the repo has no code yet, so the add and list commands do not exist
  - the tool is in another repo: run `/specstral:setup set workspace to <path>` first
- Q: Who will use it?
  - just you, on your own machines (Recommended): judgment: a personal bookmark list has one owner
  - an open-source tool that other people install
  - a hosted app for many users
- Q: How do you want to use it?
  - a command-line tool, for example `bm add <url> --tag work` (Recommended): judgment: adding and filtering are quick text commands
  - a local web page with a form and a tag filter
  - a browser extension

### quick

Run: `claude -p "/specstral:quick list --reverse prints the bookmarks oldest first"` on a fresh sample project (state `released`), with this repo's `plugin/`; $0.43, 14 turns. The routing check failed on one hard rule (a new public option) and passed the others with their facts (the tags milestone adds only `--tag`); it wrote no unit, branch, or commit, and showed the draft spec with the route question as its first batch, in the no-ask form.

- Q: Where should this go?
  - a new milestone in the active tags initiative, through `/specstral:plan` (Recommended): judgment: that initiative already adds `--tag` to `list`, so both `list` options are planned together
  - a `## Next` row in `roadmap.md`, planned later through `/specstral:plan`
  - keep it a quick, with rigor `strict`

A second run, `claude -p "/specstral:quick list crashes with a stack trace when the data file is empty"` (state `released`, $0.52, 17 turns), reproduced the crash, asked no interview question (the input and the code answered each one), and went to the gate-1 approval of the new quick with A. approve (recommended: the bug is reproduced and both tests check it from the command line), B. change, C. not yet.

## Eval runs

- `evals/results/m039` (AC-06, 1 run, `--reach 2185ecd --core --tag smoke`, at 3d33329): 208 cases reached; 204 ran, $174.81. The login expired at 17:37, so 135 cases failed with `auth_failed` at $0 and 4 left no result; after a new login their folders were removed and the 139 ran again by name. The 4 `release-combined-workspace` cases (`conflict`, `declined`, `mixed`, `resume`) never start under `--tag smoke` (tag `full` only): the full suite before the release runs them. Below the M-034 baseline at one run: `build-workspace` 0.96, `define-design-references-none` 0.73, `define-no-id` 0.88, `plan-explore-declined` 0.89, `plan-row-next` 0.95, `plan-row-text` 0.92, `release-combined-refuse` 0.93, `release-workspace-declined-resume` 0.82, `review-baseline-secret` 0.96, `setup-brownfield-copies` 0.82 (baseline 0.91), `setup-workspace-big` 0.95, `triage-input-secret` 0.89, `uat-workspace` 0.91 (baseline 0.95); the others at or above it. `review-env-file` has no M-034 baseline (M-035 case): 0.83.
- `evals/results/m039-rerun` (AC-06, 3 runs): each of the 13 at or above its baseline minus 0.10: `build-workspace` 0.95, `define-design-references-none` 1.00, `define-no-id` 1.00, `plan-explore-declined` 0.96, `plan-row-next` 0.98, `plan-row-text` 1.00, `release-combined-refuse` 0.98, `release-workspace-declined-resume` 1.00, `review-baseline-secret` 1.00, `setup-brownfield-copies` 0.91, `setup-workspace-big` 1.00, `triage-input-secret` 1.00, `uat-workspace` 0.98; $38.15.
- `evals/results/m039-env` (3 runs): `review-env-file` 0.94 [1.00 1.00 0.83], $24.12; r3 and the first run missed both `rotate` rows, and no `rotate` or secret rule changed since 2185ecd (B-275).
- Spend: $237.08 of the $260 cap (D-09).

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | High | high | no | correctness | test/audit-sessions.test.ts:284 | wrong-result: the cut list and D-08 to D-10 were not committed, so M-039.AC-02 fails at the pushed head | fixed in 2825c49 |
| F-02 | Medium | medium | no | test quality | test/audit-sessions.test.ts:326 | missing-ac-test: the rule check compares a rule's homes with its base count, not with one | rejected: a lint-equal line has several homes by design (the `- App run:` line in `build-rules.md`, `review-adhoc.md`, and `visual-check.md`, `testing.md` `## Test levels`), so the base count is the AC's "exactly one" per home; no rule gained a home, and a test change is gate 3 |
| F-03 | Medium | medium | no | correctness | plugin/references/build-rules.md:63 | regression: the added scope narrows `--no-verify` to a commit of the unit, and a quick's route-away commit is not one (also agent instructions, Low) | fixed in 3d33329 |
| F-04 | Medium | medium | no | agent instructions | cf9a286:plugin/references/start.md:33 | prompt-ambiguity: the two cuts leave `start.md` with no `## Done when` | rejected: no trigger: each cut line restates an invariant that stays (`start.md` lines 18 and 21), the prompt lint requires the outline only of skills and agents (`scripts/lint-prompts.ts:41`), and 9 of 37 references have no `## Done when` |
| F-05 | Low | high | no | agent instructions | plugin/references/close.md:34 | prompt-ambiguity: `## Commit example` holds no example after the cut | fixed in 3d33329 |
| F-06 | Low | medium | no | agent instructions | plugin/skills/quick/SKILL.md:67 | prompt-ambiguity: the added reason says a planned initiative, `routing.md` routes to planning (a milestone or a row too) | fixed in 3d33329 |
| F-07 | Low | high | no | simplicity | evals/reach-hubs.json:4 | naming: the `start.md` hub bullet names "done when", which is gone | fixed in 3d33329 |
| F-08 | Low | low | no | spec/intent | plugin/references/release-order.md:26 | constitution-break: the added no-squash reason differs from the why of the spec line that points to `## Order` | rejected: the spec line's Why is the merge route of the step; the added clause is the reason of the no-squash scope (AC-05), and the contract is unchanged |
| F-09 | Low | low | no | correctness | cf9a286:test/skill-bodies.test.ts:508 | regression: the superseded M-038.AC-03 head check also checked that a moved rule lands in a file the skill reads | listed (+1 more Low) |

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-08 | The cut list is the record's `## Cut list`, its detail in the sibling `report-cuts.md` once the record passes its cap: one line per cut base sentence, `- <file>: <category>: "<opening words>": <reason>`; the file is the plugin path (`skills/<name>/SKILL.md`, `references/<file>.md`), the category one of `thinking-verify`, `step-list`, `generic-quality`, `unprompted`, `stale-caution`, `enforced`, and the opening words quote at least the first 6 words of the base sentence, enough to match one sentence of that file; a `Why:` sentence is covered when every other sentence of its item is cut | A test can parse it and match each line to one base sentence, and short quotes keep hundreds of cuts near the record cap | The whole sentence quoted (the list would pass 60,000 chars); a cut list per file in a separate tracked folder (a new kind of record) |
| D-09 | The eval cap of the end-of-build run (AC-06, D-03): $260 | The user's choice at the start of the build: the D-03 estimate ($180–220) plus a few 3-run reruns | $220; $320 |
| D-10 | AC-06 is traced by an `M-039.AC-06` comment on each core case's `case.yaml`, in the AC-test commit; AC-07 by a test that reads the record's `## Manual check` | Eval results are local only (`.gitignore`), so no test can read the run; M-038 D-08 traced its eval AC the same way | A test that reads `evals/results/` (a conditional assertion, and CI has no results) |

## Learnings

- A login that expires during an eval run fails each later case at once with `auth_failed` at $0; the driver does not skip a done case, so remove those folders and rerun the cases by name (B-276).
- The audit found little to cut once M-035 to M-038 had moved and merged the rules: most lines left are contracts, record-backed rules, or lint-equal lines.
