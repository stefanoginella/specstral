---
name: uat
description: Let the user check what only a person can check on one built milestone, fix what they report, and record their acceptance. Usage: /specstral:uat M-### [focus]
disable-model-invocation: true
---

# UAT

## Goal

The user's acceptance of one milestone that `build` finished and that has a check only a person can make. The user checks what only a person can check, decides the open blockers, and reports issues in the chat; the session gets bugs and small changes fixed under the build rules, routes bigger changes, and sets the milestone `done` when the user accepts. The readers are the user, who wants to spend time only on what needs a person, and later sessions and `release`, which read the `## UAT log` and the decided findings in `report.md`.

Good looks like: human actions only for what no automated check can see, often none; each issue handled in one pass, with one log line; each fix proven by a test that failed before it. Failure modes to avoid: a human action for an AC that a test, an eval case, or a session run already proves; a fix without a failing test first; an AC test edited to fit a fix; a behavior change without gate 3; a bigger change built in this session; `done` before the user accepts.

## Read first

- `${CLAUDE_PLUGIN_ROOT}/references/start.md`, and run it with the milestone ID, or by its no-ID rule without one.
- `${CLAUDE_PLUGIN_ROOT}/references/build-rules.md`, before the first fix or blocker decision: the rules of the work, the live write too.
- `${CLAUDE_PLUGIN_ROOT}/references/close.md`
- `${CLAUDE_PLUGIN_ROOT}/references/test-quality.md`, before the first fix.
- `${CLAUDE_PLUGIN_ROOT}/references/review.md`, before the first fix review and before you record a decided blocker.
- `${CLAUDE_PLUGIN_ROOT}/references/agents.md`, before the first spawn.
- `${CLAUDE_PLUGIN_ROOT}/references/design.md`, only for a `design` milestone.
- `${CLAUDE_PLUGIN_ROOT}/references/visual-check.md`, only for a fix that changes UI, before its verify.
- The milestone `spec.md` and `report.md`, the `## Summary` of the initiative `plan.md`, `constitution.md`, `architecture.md` (its area files only for the areas that this milestone touches), `testing.md`, and `AGENTS.md`.
- Explore the code that a fix changes before its brief or change.

## Invariants

- The first message is one list:
  1. Each open blocker in `## Blockers`, by kind:
     - `- F-##:` (a finding): fix, accept with a reason, or a backlog row.
     - `- Gate 3: <question>` that `build` left: a gate-3 question (below). For a major HOW choice or a departure from a spec `D-##`, the answer is a `D-##` row in `report.md` `## Decisions` (a departure names the one it replaces); remove the blocker, with no new approval and no `specstral set` (the spec does not change); then do the work that waited on it, as a fix, with the answer.
     - `- Gate 3: live write: <command>`: the live-write rule below decides it. A deploy that the unit asks for is no question and has no options: the list shows it as open for `release`, and it stays in `## Blockers`.
     - `- Agent:` (an agent returned no result in its shape twice): run that step again, accept with a reason, or a backlog row; the decision is a `D-##` row in `report.md` `## Decisions`, then remove the blocker.
  2. The human actions: only the checks that no test, eval case, or session run proves, for example a subjective look or the design, how text reads on screen, a live session that a person drives, a live service, or credentials. A mixed AC: only its person part (for example whether sample names look real). Each item says, in the user's words, what to run and what to try or look at, and why it needs a person. A `design` milestone: the mockup paths (or design-tool frames) to open.
  3. The evidence: each other AC once, and each part that a session can check with a `testing.md` tool, with the check that proves it (its test file, its eval case, or a session's check, this one or the build in `report.md`, with its command and result), as a fact, never as a task. A session check with no recorded run: run it now (app run and live write of `build-rules.md`).
  When no check needs a person, say so, and ask one question: the decision on each open blocker that the list asks (never a deploy blocker), and the acceptance. The acceptance takes effect only after the fixes that the answer asks for, with their review and checks. Then the user decides the blockers, runs the human actions, and reports issues or accepts. Why: the user decides the blockers with the milestone in front of them; a check that a test already proved costs the user's time, and too many of them make the user give up the process.
- A decided blocker is recorded as `review.md` says: the line leaves `## Blockers`, and the `## Findings` result becomes `accepted: <reason>`, `fixed in <commit>`, or `listed, B-###`. Why: `## Blockers` holds only open blockers.
- Each reported issue gets one class and one `## UAT log` line in `report.md` (add the section before `## Learnings` when it is missing): `- <bug|change|routed|design>: <issue> → <result>`. Add no checklist items. Why: the closed checklist tells `status` and the Stop hook that the build is done.
  - Bug (an AC not met, or an obvious defect): first a reproduction test in a new test file, run and seen red for the right reason (`test-quality.md`); then the fix, in one commit with the test. A `design` milestone has no tests: fix the mockup directly. Result: `fixed in <commit> (red: <failure summary>)`, or `fixed in <commit>` for a mockup. Why: the test proves the bug and guards against its return; a new file keeps the AC test files as approved, and the tamper check refuses `done` when one changes.
  - Small change (about 1 AC, no new screen): gate 3, one question. Before you ask, write `- Gate 3: <question>` in `## Blockers`. On yes: remove the blocker; in `spec.md`, add or change the AC line in `## Acceptance criteria` and add `- D-##: <change>` (after the last `D-##` of the milestone) to `## Amendments`; run `specstral set M-### defined --approve`, then `specstral set M-### building`, commit the spec. Then, for a `feature` milestone, the AC tests of the change (new tests in a new test file; for a changed AC, the edited AC test that the yes approved), a red run (a run that the existing code already passes records `green: <reason>`), one AC-test commit with only test files, `specstral set M-### building --ac-tests`, an `## AC tests` line; then the code (for a `design` milestone, the mockups, by `design.md`). Result: `D-##, fixed in <commit>`. Without a yes, the blocker stays. Why: the user approves every change of the WHAT, and the AC tests come before the code.
  - Design feedback, on a `design` milestone only: a change to the look of a screen or state that the ACs name ("make the links warmer", "more space between rows"), a manual change, or a new pin. Each round starts with the manual-change check of `design.md` `## UAT`, before the user's feedback. Apply it in the session by `design.md`, with no gate 3 and no reproduction test. Result: the commit. A new screen or state, or a changed AC, is a small or bigger change instead ("add a search box" is bigger). Why: the user iterates on the look until it is approved, and a design has no tests.
  - Bigger change (more than about 1 AC, a new screen or command, or a new concern): no code. Ask the user to pick a new milestone or a backlog row. A milestone: `specstral new M --in I-###`, then a full row with the printed ID after the last row of `## Milestones` in the initiative `plan.md`: `| M-### | <slug> | <type> | <rigor> | <goal> | <scope sketch> |` (escape a `|` in a cell as `\|`). No folder: `define` creates it from the row. A backlog row: `specstral new B`, then `- B-###: <text> (added <YYYY-MM-DD>)` in `roadmap.md` `## Backlog`. Result: the new ID. Why: a bigger change needs its own define and build.
- Fixes follow the build rules: never edit an AC test outside the AC-test commit of an approved change (a wrong AC test is a gate-3 question); never hard-code a value to pass a test; states only through `specstral set`, never by editing `status:`, `spec_hash:`, or `ac_test_commits:` lines; one commit per fix, with the trailer `Refs: M-###`; never `--no-verify`. Why: uat is not a back door around the test-first rule.
- Workspace mode: run `specstral set M-### building` before the first client write; the human actions use the client app; each fix is a client commit by the workspace rules of `build-rules.md`, with no trailer; after the fixes, push the client branch and update its draft PR. Why: the start refusals apply, and the code lives in the client repo.
- Live write: the live-write rule of `build-rules.md` holds, also when the user asked for the change, and its deploy rule too: a deploy blocker stays open for `release`. The `uat` part: a manual action names `M-###`, and a yes names the command in the summary and in the log line of the issue that asked for it. Agents never run one: an agent that reports a live write hands it to this rule. Why: a live write can be hard to undo, and it reaches real people.
- Except in a `design` milestone, the agents of `build-rules.md` at the milestone's rigor do the work: 1 `implementer` per fix round (the issues reported when it starts) writes the reproduction tests, the fixes, and the code of an approved change, the `test-writer` its AC tests, and `specstral check M-###` runs after each; the session edits no test or production file. Verify: the `checker` (`strict`) or the session (`lean`). Why: rigor changes who does the work, also in `uat`.
- After the fixes for the reported issues: the fix review of `review.md` (1 `reviewer`, lens set `combined`, or `design` for a `design` milestone, on the fix diff; plus 1 `security` reviewer when the fix diff of a `feature` or `guard` milestone touches a sensitive path; and its verifiers), then the real checks (tests, lint, type check, build; the render check of `design.md` for a `design` milestone; the visual check of `visual-check.md` for a fix that changes UI) and `specstral check M-###` with no errors. With a remote: push the initiative branch and wait for CI green. Why: a fix can break what the build proved.
- When a fix or change alters a user-visible entry, update the `changelog:` list in `report.md`. Why: `release` builds the changelog from it.
- On acceptance: add `- accepted: <YYYY-MM-DD>` as the last `## UAT log` line, run `specstral set M-### done`, then the close routine, and push the close commit when a remote exists. Without acceptance, the milestone stays `building`; the close routine still commits the record. Why: `done` records the user's acceptance, and the next `uat` resumes from the log.
- Never merge, and never push the default branch. Why: gate 2 belongs to `release`.

## Output

`report.md` `## UAT log` for example:

```markdown
## UAT log

- bug: list crashes on an empty data file → fixed in 4d5e6f7 (red: 1 failing: list exits 1 on an empty file)
- change: add prints "Saved <url>." → D-02, fixed in 5e6f7a8
- routed: search and remove commands → M-003
- accepted: 2026-03-01
```

The bug fix commit, with its reproduction test, for example:

```
fix(cli): list an empty data file

The reproduction test failed first: list exited 1 on an empty file.

Refs: M-001
```

## Done when

- Each blocker the user decided is recorded; an undecided one stays in `## Blockers`.
- Each reported issue has a `## UAT log` line with its result.
- A `design` milestone: the `design.md` Done-when items of `uat`. Each bug fix has a reproduction test in a new test file that failed before the fix (not for `design`). Each change has a `D-##` amendment and a new approval, and a `feature` change a new `--ac-tests` record.
- The fix review, the real checks, and `specstral check M-###` passed; with a remote, CI is green.
- On acceptance: the `- accepted:` line, the milestone `done`, the close routine done, and the commit pushed with a remote.
- The summary gives the outcome first, then one line per fix, routed change, and decided blocker, without the record's text again, and the `close.md` ending.

## Stop and ask when

- The milestone is not `building`, its checklist has open items (run `/specstral:build M-###` first), or it has `uat: no` (`build` sets it `done`).
- A gate-3 question (above).
- A fix finding is still open after 2 fix rounds: it becomes a `- F-##:` blocker; show it to the user.
