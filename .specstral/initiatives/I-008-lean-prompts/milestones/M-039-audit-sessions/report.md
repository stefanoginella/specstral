---
id: M-039
---

## Checklist

- [x] AC-01: each command load below its 2185ecd load, its cap the new load rounded up, and each shrunk reference cap the same
- [x] AC-02: each base rule in exactly one plugin file, or in the cut list with its file, category, and reason
- [x] AC-03: each cut rule that cites a record names the CLI check or lint rule that enforces it
- [x] AC-04: each skill body keeps its gates, set calls, confirmation rules, lint-equal lines, early stops, order steps, and stop list
- [x] AC-05: each "never" line names its scope and its reason
- [ ] AC-06: the reached smoke cases and the core cases at their M-034 baseline
- [ ] AC-07: the first interview batch of define, plan, and quick asks only what the input and the files do not answer
- [ ] review
- [ ] verify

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

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | High | high | no | correctness | test/audit-sessions.test.ts:284 | wrong-result: the cut list and D-08 to D-10 were not committed, so M-039.AC-02 fails at the pushed head | fixed in the record commit after 1928faa |
| F-02 | Medium | medium | no | test quality | test/audit-sessions.test.ts:326 | missing-ac-test: the rule check compares a rule's homes with its base count, not with one | rejected: a lint-equal line has several homes by design (the `- App run:` line in `build-rules.md`, `review-adhoc.md`, and `visual-check.md`, `testing.md` `## Test levels`), so the base count is the AC's "exactly one" per home; no rule gained a home, and a test change is gate 3 |
| F-03 | Medium | medium | no | correctness | plugin/references/build-rules.md:63 | regression: the added scope narrows `--no-verify` to a commit of the unit, and a quick's route-away commit is not one (also agent instructions, Low) | open: fix round 1 |
| F-04 | Medium | medium | no | agent instructions | cf9a286:plugin/references/start.md:33 | prompt-ambiguity: the two cuts leave `start.md` with no `## Done when` | rejected: no trigger: each cut line restates an invariant that stays (`start.md` lines 18 and 21), the prompt lint requires the outline only of skills and agents (`scripts/lint-prompts.ts:41`), and 9 of 37 references have no `## Done when` |
| F-05 | Low | high | no | agent instructions | plugin/references/close.md:34 | prompt-ambiguity: `## Commit example` holds no example after the cut | open: fix round 1 |
| F-06 | Low | medium | no | agent instructions | plugin/skills/quick/SKILL.md:67 | prompt-ambiguity: the added reason says a planned initiative, `routing.md` routes to planning (a milestone or a row too) | open: fix round 1 |
| F-07 | Low | high | no | simplicity | evals/reach-hubs.json:4 | naming: the `start.md` hub bullet names "done when", which is gone | open: fix round 1 |
| F-08 | Low | low | no | spec/intent | plugin/references/release-order.md:26 | constitution-break: the added no-squash reason differs from the why of the spec line that points to `## Order` | rejected: the spec line's Why is the merge route of the step; the added clause is the reason of the no-squash scope (AC-05), and the contract is unchanged |
| F-09 | Low | low | no | correctness | cf9a286:test/skill-bodies.test.ts:508 | regression: the superseded M-038.AC-03 head check also checked that a moved rule lands in a file the skill reads | listed (+1 more Low) |

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-08 | The cut list is the record's `## Cut list`, its detail in the sibling `report-cuts.md` once the record passes its cap: one line per cut base sentence, `- <file>: <category>: "<opening words>": <reason>`; the file is the plugin path (`skills/<name>/SKILL.md`, `references/<file>.md`), the category one of `thinking-verify`, `step-list`, `generic-quality`, `unprompted`, `stale-caution`, `enforced`, and the opening words quote at least the first 6 words of the base sentence, enough to match one sentence of that file; a `Why:` sentence is covered when every other sentence of its item is cut | A test can parse it and match each line to one base sentence, and short quotes keep hundreds of cuts near the record cap | The whole sentence quoted (the list would pass 60,000 chars); a cut list per file in a separate tracked folder (a new kind of record) |
| D-09 | The eval cap of the end-of-build run (AC-06, D-03): $260 | The user's choice at the start of the build: the D-03 estimate ($180–220) plus a few 3-run reruns | $220; $320 |
| D-10 | AC-06 is traced by an `M-039.AC-06` comment on each core case's `case.yaml`, in the AC-test commit; AC-07 by a test that reads the record's `## Manual check` | Eval results are local only (`.gitignore`), so no test can read the run; M-038 D-08 traced its eval AC the same way | A test that reads `evals/results/` (a conditional assertion, and CI has no results) |
