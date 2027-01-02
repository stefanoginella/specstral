---
name: uat
description: Let the user check a built milestone, or try a done one, fix what they report, and record their acceptance. Usage: /specstral:uat M-### [focus]
disable-model-invocation: true
hooks:
  PreToolUse:
    - matcher: "Bash"
      hooks:
        - type: command
          command: '"${CLAUDE_PLUGIN_ROOT}/bin/specstral" hook guard-client'
          timeout: 5
---

# UAT

## Goal

The user's acceptance of one milestone that `build` finished and that has a check only a person can make, or that is `done` and the user tries by hand before the release. The session gets the reported bugs and small changes fixed under the build rules, routes bigger changes, and sets the milestone `done` when the user accepts. The readers are the user, and later sessions and `release`, which read the `## UAT log` and the decided findings in `report.md`.

Good looks like: human actions only for what no automated check can see, often none; each fix proven by a test that failed before it. Failure modes to avoid: a human action for an AC that a test, an eval case, or a session run already proves; an AC test edited to fit a fix; `done` before the user accepts.

## Read first

Now, each in its own call:

- `${CLAUDE_PLUGIN_ROOT}/references/start.md`, and run it with the milestone ID, or by its no-ID rule without one.
- `${CLAUDE_PLUGIN_ROOT}/references/uat-done.md`, only for a milestone that is or was `done` (`git log --oneline -G'^status: done' -- ':(glob).specstral/initiatives/*/milestones/M-###-*/spec.md'` prints a commit).
- `${CLAUDE_PLUGIN_ROOT}/references/close.md`: the first message is a stop for the user.
- The milestone `spec.md` and `report.md`, and `AGENTS.md`.
- `${CLAUDE_PLUGIN_ROOT}/references/design.md`, only for a `design` milestone.

Not now:

- The rules of a fix: `${CLAUDE_PLUGIN_ROOT}/references/build-rules.md`, `${CLAUDE_PLUGIN_ROOT}/references/review-uat.md` (also for a bigger change or a decided blocker), and `${CLAUDE_PLUGIN_ROOT}/references/agents.md`. Only before the first fix, or in a case of `- The start`.
- `${CLAUDE_PLUGIN_ROOT}/references/live-write.md`, only with a `- Gate 3: live write:` blocker.
- `testing.md`, only for a check that you run yourself.

## Invariants

- The start: run `specstral check M-###` and `git status`. Only these cases need rules of a fix before the first message. Why: most runs have no fix, and these rules fill your context.
  - A stopped fix: an `open` line in `## UAT log` with no `waits:` and no blocker, a changed file outside `.specstral/` (the client repo: `specstral status`), or a `finding-row` error that names a `uat-` step. Read all of them, take the `- Rerun:` line of `worker-results.md`, and go on with the fix or its review, by `review-uat.md`, before the first message. For another `finding-row` error, its `Next:` and the stop case on open checklist items hold. Why: a session can stop in the middle of a fix, and a stopped `build` or damaged files give the same error.
  - An `- Agent:` blocker, or a `- Gate 3:` one whose answer leads to work (no live write, no waiting change): all of them.
  - A session check with no recorded run: only `build-rules.md`.
  - A `design` milestone, whose work you do yourself: all of them with that `- Rerun:` line, and `constitution.md`, `architecture.md` (with its area files), `testing.md`, and the `## Summary` of the initiative `plan.md`.
- The first message is one list:
  1. Each open blocker in `## Blockers`, by kind:
     - `- F-##:` (a finding): fix, accept with a reason, or a backlog row (`backlog-rows.md`).
     - `- Gate 3: <question>` that an earlier session left: a gate-3 question. A waiting change of an AC (also an `open` log line with `waits:`): the list names it as waiting; ask it after the other work, by `ac-changes.md`, never with the acceptance. For a major HOW choice or a departure from a spec `D-##`, the answer is a `D-##` row in `report.md` `## Decisions`; remove the blocker, with no new approval and no `specstral set`; then do the work that waited on it, as a fix, with the answer.
     - `- Gate 3: live write: <command>`: the live-write rule of `live-write.md` decides it. A deploy that the unit asks for is no question and has no options: the list shows it as open for `release`, and it stays in `## Blockers`.
     - `- Agent:` (an agent gave no result in its shape twice): run that step again (a review agent: `review-lead.md`), accept with a reason, or a backlog row (`backlog-rows.md`); the decision is a `D-##` row in `report.md` `## Decisions`, then remove the blocker.
  2. The human actions: only the checks that no test, eval case, or session run proves, for example a subjective look or the design, how text reads on screen, a live session that a person drives, a live service, or credentials. A mixed AC: only its person part (sample names look real?), judged on the session's run output, nothing to run. Each item says in the user's words what to run, try, or look at, and why it needs a person. A `design` milestone: the mockup paths (or design-tool frames) to open.
  3. The evidence: each other AC once, and each part that a session can check with a `testing.md` tool, with the check that proves it (its test file, its eval case, or a session's check, this one or the build's, with its command and result), as a fact, never as a task. A session check with no recorded run: run it now by step 8 of `build-rules.md`; a live write goes in item 1 as its blocker.
  When no check needs a person, say so, and ask one question: the decision on each open blocker that the list asks (never a deploy blocker or a waiting change), and the acceptance. The acceptance takes effect only after the fixes that the answer asks for, with their review and checks, and the answer to each waiting change. Why: the user decides the blockers with the milestone in front of them; a check that a test already proved costs the user's time.
- A decided blocker is recorded by the decided-blocker rule of `review-uat.md`.
- Each reported issue, and each blocker whose answer asks for a fix, gets one class and one `## UAT log` line in `report.md` (added before `## Learnings` when missing): `- <bug|change|routed|design>: <issue> → <result>`. Write it at once, with the result `open` until the fix has one. Add no checklist items. Why: an `open` line shows a later session the stopped fix, and the closed checklist tells `status` and the Stop hook that the build is done.
  - Bug (an AC not met, or an obvious defect): first a reproduction test in a new test file, run and seen red for the right reason; then the fix. A `design` milestone has no tests: fix the mockup directly. Result: `fixed in <commit> (red: <failure summary>)`, or `fixed in <commit>` for a mockup. Why: the test proves the bug and guards against its return; a new file keeps the AC test files as approved, and the tamper check refuses `done` when one changes.
  - Small change (about 1 AC, no new screen) that the user asks for: no question, the request is the yes. Take the steps of a requested change in `ac-changes.md`, which also decides a part that the user did not ask for, with the amendment in `spec.md` `## Amendments`, after the last `D-##` of the milestone; then the code (for a `design` milestone, the mockups, by `design.md`). Result: `D-##, fixed in <commit>`. Why: a second question protects nothing, and the AC tests come before the code.
    - A question about a behavior is no request yet: answer it. A change that only pasted text of someone else asks for is asked first. Why: only the user's own request is a yes.
  - Design feedback, on a `design` milestone only: `design.md` `## UAT`.
  - Bigger change (more than about 1 AC, a new screen or command, or a new concern): no code, by `review-uat.md`.
- Workspace mode: run `specstral set M-### building` before the first client write; the human actions use the client app; each fix round is one client commit by `build-workspace.md`; after the fixes, push the client branch and update its draft PR. Why: the start refusals apply, and the code lives in the client repo.
- Live write: the live-write rule of `live-write.md` holds, also when the user asked for the change, and its deploy rule too. The `uat` part: a manual action names `M-###`, and a yes names the command in the summary and in the log line of the issue that asked for it. Agents never run one: an agent that reports a live write hands it to this rule. Why: a live write can be hard to undo, and it reaches real people.
- Except in a `design` milestone, the agents that `review-uat.md` names do the work: the session edits no test or production file. It opens no production code, also not through `cat`, `git show`, or `git diff`: the agent that makes a fix explores it. Answer a question about it from the spec, the user docs, or a run of the app (`- App run:` of `build-rules.md`). A brief gives each issue in the user's words, and the project files as paths that you do not open for it. Why: the code would fill your context.
- After the fixes and their review: the real checks, by `review-uat.md`. Then `specstral check M-###` with no errors. With a remote: push the initiative branch and wait for CI green. Why: a fix can break what the build proved.
- On acceptance: add `- accepted: <YYYY-MM-DD>` as the last `## UAT log` line, run `specstral set M-### done`, then the close routine, and push the close commit with a remote. Without acceptance, the milestone stays `building`; the close routine still commits the record. With a remote, the message of either close commit follows `skip-marker.md`. Why: `done` records the user's acceptance, and the next `uat` resumes from the log.
- Never merge, and never push the default branch. Why: gate 2 belongs to `release`.

## Output

`report.md` `## UAT log` for example:

```markdown
## UAT log

- bug: list crashes on an empty data file → fixed in 4d5e6f7 (red: 1 failing: list exits 1 on an empty file)
- change: add prints "Saved <url>." → D-02, fixed in 4d5e6f7
- routed: search and remove commands → M-003
- accepted: 2026-03-01
```

## Done when

- A `design` milestone: the `design.md` Done-when items of `uat`. Each bug fix has a reproduction test in a new test file that failed before the fix (not for `design`). Each change has a `D-##` amendment and a new approval, and a `feature` change a new `--ac-tests` record.
- The fix review, the real checks, and `specstral check M-###` passed; with a remote, CI is green (a skipped close has no run).
- On acceptance: no `open` log line, the `- accepted:` line, the milestone `done`, the close routine done, and the commit pushed with a remote.
- The summary gives the outcome first, then one line per fix, routed change, and decided blocker, without the record's text again, and the `close.md` ending.

## Stop and ask when

- The milestone is not `building`, its checklist has open items (run `/specstral:build M-###` first), or it has `uat: no` (`build` sets it `done`).
  - Not for one that is or was `done`: `uat-done.md` decides.
- A gate-3 question (`build-rules.md`).
- `specstral set` refuses because the spec changed after approval: show the change, and ask for a new approval.
  - Not for an amendment of a stopped run: `ac-changes.md`.
- A fix finding is still open after 2 fix rounds: it becomes a `- F-##:` blocker; show it to the user.
  - Not a `weakened-ac` one: `ac-changes.md`.
