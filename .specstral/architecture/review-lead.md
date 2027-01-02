# Review lead

One agent, the `review-lead`, runs a whole unit review with its fix rounds, and hands in a short result (I-010 D-15, M-053). It serves `build` and `quick`, and in `uat` the fix of the reported issues with its review, at both rigors, also in workspace mode. Why: about half of the context of a large session came after the first reviewer started.

What this file does not name is as in [review results](review-results.md) and [worker results](worker-results.md), for example the exit codes, the redaction, and the hand-in of a returned text.

## Who runs the review

- The review rules (`plugin/references/review.md` and its parts) say "you" for the one who runs the review, and never name the lead. They work from the saved results of a step, whoever wrote them. Why: the session of another host, a program, or another tool can then run the same steps.
- A lead runs each unit review, except in a quick whose session makes the change itself (a change of a handful of tool calls) and in a `design` milestone, where the session makes the fixes (M-053 D-01). A `spike` has no review.
- The session starts one lead, and no reviewer, `merger`, verifier, or fix agent of that review. One exception: when the user wants to run the step of an open `Agent:` blocker again, the session runs that one agent itself. Why: its review has ended, and a whole lead for one agent costs more. The lead starts them, and for a safe change of an AC also the `test-writer`. It never edits code or tests. It is the only agent that starts agents. Its files: `plugin/agents/review-lead.md`; the rules of the session: `plugin/references/review-lead.md` `## Invariants`.
- The model and effort of the lead: the role `review_lead` of `config.yaml` ([project files](project-files.md) `## config.yaml`), with `opus high` when the file has no such line (M-053 D-08, D-09). The lead sets the model and effort of each agent that it starts by the role of that agent.
- While a lead runs, only the lead changes `## Findings`, the blockers of the review, and the `review` item of the record, and it writes the amendment of a safe change of an AC in the spec, and the `## AC tests` and `## Client commits` lines of the commits of its agents. For a pre-existing finding that needs a backlog row, it also writes that row in `roadmap.md`, because the result of the finding names its ID. It closes the `review` item after a saved `complete`; the session closes it when the lead ended between the two. Another item stays with the session: a check that fails outside the review shows again in verify, which runs every check. The session commits these changes (M-053 D-11). Why: the rows of one review can be 122, and they would all pass through the session.
- The lead makes each safe change of an AC or its test that a finding needs, by `plugin/references/ac-changes.md`: the amendment with its mark, the approval, the AC-test commit, and a re-review (M-053 D-02). A change that waits for the user is not made: the lead hands it in as a point for the user.

## Agents of an agent

Facts of Claude Code 2.1.358, tested on 2026-12-31 with a small plugin (M-053 T-01):

- A headless session: an agent starts 3 agents in one message in the foreground, they run at the same time, and their results come back together. So the lead asks for its agents in the foreground, in groups of at most 8 (M-053 D-12).
- An interactive session starts every agent in the background, also one that an agent starts, and the `Agent` tool of the lead has no parameter for it. Each result then arrives as a message of its own. The lead must not hand back its own result before every agent has ended. Why: its hand-back ends its run.
- In an interactive session, an agent that ends its turn while a command of its own still runs in the background counts as stopped. The lead gets the notice `is waiting on its own background work`. When the lead then ends its turn too, and no other agent of it runs, the host orders it to hand back at once, and the review stops in the middle (seen on 2027-01-01 in the interactive check of M-053, with a test run of 4 minutes). So two rules hold: an agent that runs commands, the lead too, runs a long one in the foreground, with a time limit that fits, and never ends its turn while one runs. The host can move a command to the background before its limit (seen after 180 s with a limit of 600 s), and a command of more than 10 minutes has to start there: the agent then waits in the foreground, in short waits, until the command has ended, for at most 45 minutes in total. Then it stops the command and reports it as not run, because a command that hangs would hold the whole review. This limit is shorter than the hour after which the lead counts a missing agent as one with no result. Why: the hour of the lead starts earlier, and it would start a second agent beside the first (M-053 F-71). And after such a notice, when no other agent runs, the lead keeps its turn open by the wait of a headless session, until the list of the step names the agent.
- With `CLAUDE_AUTO_BACKGROUND_TASKS=1`, a headless session moves an agent that was started in the foreground to the background after 2 minutes, a lead and its agents too. A lead that then ends its turn to wait is never started again, and the result of its agent goes to the main session. A headless session stops background work 10 minutes after its last turn. So in a headless session, both keep a turn open: the lead by the `- Waiting` line of `plugin/agents/review-lead.md`, the main session by `plugin/references/review-lead.md`. The brief of the lead says whether the session is interactive.
- With `CLAUDE_CODE_MAX_SUBAGENT_SPAWN_DEPTH=1` the lead has no `Agent` tool.
- The key `cacheTtl: 1h` under `experimental:` of the agent file gives the lead the 1-hour prompt cache; its agents write the 5-minute one. Why: a lead waits often for more than 5 minutes, and each lost cache writes its whole context again (I-010 D-16). When extra usage is paid, the cache lasts 5 minutes, and the lead does nothing special (M-053 D-10).
- The trace of an eval run shows the `Agent` calls of a lead, and the calls inside the agents that it starts only with `CLAUDE_CODE_FORWARD_SUBAGENT_TEXT=1` ([evals](evals.md) `## Run`).

## Verb

- `specstral result add <ID> <step> review-lead`: saves the result of one lead, from stdin. An argument after the agent, and `--checks`, are usage errors.
- `<step>` names one run of a lead: `lead-1`, `lead-2`. It is no review step: a rerun of a review never goes on in it.
- Output, one line, which the lead returns as its whole result: `saved: review-lead lead-1, complete, fixed: 5, blockers: 1, to ask: 0`. All three numbers always stand there: the findings of `fixed`, the entries of `blockers`, and the entries of `to ask`.
- `specstral result progress <ID>`: one line on how far the review is (`## Progress`).

## Form

```
result: complete
lenses: spec/intent, correctness, security, simplicity, test quality
skipped lenses:
- performance: no per-item or I/O loop
- UI/a11y: no UI
fixed: F-01, F-03
blockers:
- F-04: list prints an unsorted list, open after fix round 2
to ask: none
AC changes:
- D-07: AC-02 also refuses an empty title
not run:
- npm run e2e: F-03, no browser here
suggestions: none
```

| Field | Value |
|---|---|
| `result` | `complete`: the review is done, and only blockers are left. `stopped`: a point needs the user before the review can go on |
| `lenses` | The lens sets of the first review step, with a comma between them |
| `skipped lenses` | One entry per skipped lens, `<lens>: <reason>` |
| `fixed` | The IDs of the findings whose row says `fixed in`, with a comma between them |
| `blockers` | One entry per blocker of the review, `F-##: <text>` or `Agent: <agent> (<step>): <text>`, as in `## Blockers` of the record |
| `to ask` | One entry per point that needs the user: the whole question, with the finding or AC, the options, and what each one does |
| `AC changes` | One entry per safe change of an AC or its test, `D-##: <change>` |
| `not run` | One entry per check that did not run, `<check>: <reason>`; the reason of a check that proves a fix starts with the finding |
| `suggestions` | One entry per suggestion |
| `issues` | Optional, only in `uat`: one entry per issue of the brief, `issue-1: <result>`, for example `issue-1: fixed in 3c4d5e6 (red: 1 failing)` |

- Each field but `issues` must be there. `result`, `lenses`, and `fixed` stand there once; each other one can repeat, with an entry per line. `none`, alone, is a value of each field but `result`, and gives no entry.
- `result`, `lenses`, and `fixed` stand on one line. Each other field takes its entries as [worker results](worker-results.md) `## Forms` says, with the optional `rotate:` lines after them.

## Refusals of the form

`result-form`, with one line per problem, all of them in one refusal. The lines of [worker results](worker-results.md) `## Refusals` hold here too: `fixed: missing`, `fixed: given twice`, `blockers: none beside 1 entry`, `blockers, entry 1: starts with "none": write only none, or the item`, and `line 4: belongs to no field`. The others:

| Problem | Line |
|---|---|
| Another result | `result: "done" is not complete or stopped` |
| A name that is no lens set | `lenses: "speed" is no lens set`, `skipped lenses, entry 1: "speed" is no lens set` |
| A skipped lens with no reason | `skipped lenses, entry 1: is not "<lens>: <reason>"` |
| A value that is no finding ID | `fixed: "F1" is no finding ID` |
| A finding twice | `fixed: F-01 is given twice` |
| A blocker of another form | `blockers, entry 1: is not "F-##: <text>" or "Agent: <text>"` |
| A change of another form | `AC changes, entry 1: is not "D-##: <change>"` |
| A check with no reason | `not run, entry 1: is not "<check>: <reason>"` |
| An issue of another form | `issues, entry 1: is not "issue-<n>: <result>"` |
| A result that its points contradict | `result: "complete" beside 1 point to ask` (`2 points`), `result: "stopped" with no point to ask` |

## Checks against the review

After a right form, the command compares the result with the saved results and the record. `result-review: <n> problems, nothing saved:` (`1 problem`), then one line per problem, all of them in one refusal. Why: in another tool, a review agent ended before its reviewers, and the work counted as reviewed with no findings (M-053 D-05).

The review of a lead: every step with a saved reviewer after the last `complete` result of a lead in this unit, else every one of the unit. When the last one of them starts with `uat-`, only its `uat-` steps count. Why: a build review can end with no `complete` result, because the session closed it after a `stopped` one, or ran it itself. A `stopped` result ends no review. Its first review step is the last step with a reviewer for each lens set of `lenses` in which no reviewer answered for a finding; when there is none, the one that was saved first. Why: after a stop in the middle and a later commit, the whole review runs again as the next step, but a re-review answers for the findings that it checks, and it read only the diff of a fix.

A step takes one result of a lead. A second one, of any form: `result-lead: the step lead-1 has a saved result of a lead already, and one counts.`, alone, whose `Next:` names the saved line to return. Why: a lead that lost the output of its save must not run its review again.

A `complete` result:

| Problem | Line |
|---|---|
| No reviewer of the review is saved | `review: no saved reviewer` (then no line on a lens) |
| A lens set of `lenses` with no saved reviewer in the first review step | `lens correctness: no saved reviewer in the step review-1` |
| A lens set that always runs and is not in `lenses` | `lens security: always runs in this review, and is not in lenses` |
| A Medium, High, or Critical saved finding of the unit with no row | `F-05: no row in ## Findings` |
| A row of any severity with an empty result | `F-06: no result in ## Findings` |
| A finding of `fixed` whose row does not say `fixed in` | `F-01: is in fixed, and its row in ## Findings does not say "fixed in"` |
| A row that says `blocker`, and no entry of `blockers` that starts with its number | `F-07: its row says "blocker", and blockers does not name it` |
| A result that ends no finding of its severity | `F-08: its result in ## Findings does not end a High finding` |
| Too few votes | `F-03: fixed with 1 of 3 votes`, `F-04: rejected with 0 of 1 votes` |
| A finding fixed in a commit with no later review | `F-01: fixed, and no reviewer is saved in a step after review-1`; when only other lens sets are saved there: `F-01: fixed, and only security is saved in a step after review-1` |
| A fix agent with a commit, and no re-review saved after it | `fix-2: a fix with no review after it`, or `fix-2: a fix with only security after it` |
| A `test-writer` with a commit, and no re-review saved after it | `tests-2: an AC test with no review after it`, or `tests-2: an AC test with only security after it` |

- The lens sets that always run in the first review step, by type and rigor: `combined` (`lean` `feature`), `guard` (`lean` `guard`), `docs` (`lean` `docs`), the core lenses (`strict` `feature`), the core lenses without `test quality` (`strict` `guard`), `spec/intent` and `documentation quality` (`strict` `docs`). In a first review step whose name starts with `uat-`: `combined`, or `guard` or `docs` in a unit of that type. When the step is no `uat-` step, and an earlier lead of the unit has a `complete` result or an earlier step has a reviewer for each set that always runs: none, because only late code is reviewed. The command cannot know a lens whose trigger only a reader of the diff sees, so the skipped ones stand in the result with their reason.
- The result of a row starts at the first cell from the result column on that starts with a word of a result, so a `|` that is not escaped hides none.
- The two lines on the result of a row, and the votes: only for a finding of Medium or higher that a reviewer of this review reported, and not for a pre-existing one or one of a group that is not its main one. Why: the user can have decided an older one, also with no votes. A result that ends a finding starts with `fixed in`, `rejected`, or `blocker`; for a Medium one also with `listed`; and with `accepted` or `listed, B-###` when the user can have decided it: after a `stopped` result in this review, or when an earlier review reported it first. Why: only the user accepts a finding, and a High one that is only listed would close with nobody told. For `listed`, a finding with all its votes has the highest severity of the votes that did not refute it. Why: the triage goes by that one.
- Votes: they count for a finding whose row starts with `fixed in` or `rejected`, by its saved severity: in `strict` 1 for Medium and 3 for High and Critical, in `lean` 1 for High and Critical without confidence `high`. Votes of any step count, and each method once. For a rejected finding, only the severity of its reports up to the step of its last vote counts (with no vote: those of its first step). Why: a rejected finding that comes back stays rejected, and nothing is checked twice. No votes are needed for a pre-existing finding, a finding of a group that is not its main one (one that the `other defect:` of a vote took out of its group needs its own, [finding groups](finding-groups.md) `## Flow`), one that is rejected for its quote, and one that no reviewer saved.
- Re-review: a step is one when it has a saved reviewer with the lens set `combined` (also `docs` in a `docs` unit, and `guard` in a `guard` unit), or one for each lens set that always runs in the first review step. Another lens set, such as `security`, only comes in addition. Why: the `security` reviewer of a fix does not check whether the fix closes the other findings (M-053 F-65).
- Later review: for a saved finding of any severity whose row says `fixed in <commit>`, a re-review is saved in a later review step than the last one that reported it. After the commit of a fix agent or a `test-writer`, the reviewers of a re-review are saved too. A report of another defect does not count. It is one when the text of another row ends with `(again: F-01)`, and a reviewer of that step answered `closed` for the finding, or no reviewer of that step answered for it and every report that came back has such a row. Not for `fixed in the close commit`: a finding on a waiting project doc is no fix round.
- A fix agent is an implementer with a step that starts with `fix-`, saved in this review, whose result names a commit.
- An `Agent:` blocker takes the place of no reviewer and of no vote. When a reviewer or a verifier gave no result twice, the lead saves `stopped`, with a point that offers to run it again or to go on without it. When the user goes on without a reviewer, no lead can save `complete`, so the session does what is left and closes the review (`## Flow`). Why: a `complete` result is the proof that each agent of the review ran (M-053 D-05).
- A `- F-##:` or `- Agent:` blocker is allowed in a `complete` result, because the user decides it later, for example that of a fix agent.

A `stopped` result: only `no row in ## Findings`, and `F-01: is in fixed, …`. An empty result of a row is right there: the finding waits for the answer.

## List

`specstral result list <ID> <step>` of a step with the result of a lead, each line only when it exists, in this order:

```
results: M-001 lead-1
agent: review-lead at 1a2b3c4d5e6f, later commit: no
full text: .specstral/.local/results/M-001/review-lead-lead-1.md
result: stopped
issue: issue-1 | fixed in 3c4d5e6 (red: 1 failing)
blocker: F-04: list prints an unsorted list, open after fix round 2
to ask: F-06: a lock file, or a retry for two writers at once? …
AC change: D-07: AC-02 also refuses an empty title
not run: npm run e2e | F-03, no browser here
suggestion: a `--json` output for list would help scripts
rotate: PAYMENTS_KEY (seen in src/pay.ts:12)
folder: .specstral/.local/results/M-001/
```

- Each `to ask:` stands there in full, on one line. Every other text over 250 characters is cut, and a `|` in a text stands as `\|`, as in [worker results](worker-results.md) `## List`.
- Each `rotate:` and `suggestion:` of an agent of the review also stands there, once, although the lead does not name it: of each result that was saved between the first reviewer or fix agent of this review and the lead. Why: a lead that a stop or a compaction ended loses these lines, and the user must learn of a seen credential.
- A step with no lead prints the same lines as before.

## Progress

`specstral result progress <ID>` prints one line and changes no file. The unit can have any state.

- `M-053 review-2: 3 agents saved, 14 findings, 6 votes, last save 12 minutes ago`. The step is the one of the result that was saved last. The agents are those of that step without the verifiers, the findings the ones that the step saved first, and the votes those of that step. One of a kind: `1 agent saved, 1 finding, 1 vote`, `1 minute ago`. Under a minute: `last save less than 1 minute ago`. A longer time stays in minutes, rounded down.
- The time of the last save is the time of the last change of `state.json`, so a refused quote counts too. Why: the line shows whether the review still works, and the stored form needs no new key.
- No saved result: `M-053: nothing saved yet`, with exit code 0.
- An argument after the ID is a usage error. An unknown unit and a damaged state are refused as in `result list`.

## Files and state

- `review-lead-<step>.md` in the folder of the unit holds the full text, redacted, as for the agents of [worker results](worker-results.md) `## Files and state`. A step has one such file, because it takes one result.
- `state.json`: the entry has the key `lead`, with the file name, the result, the lens sets, the fixed findings, and the entries. The version stays 1. Why: no released version has written this file (M-053 D-13).
- `add`, `list`, `progress`, and `check` take a state as damaged when a `lead` has a value of another form, a file name of another form or one that two results share, or stands beside a vote, groups, or a `work`, and when a result of this agent has no `lead`.

## Flow

The rules of the session: `plugin/references/review-lead.md` `## Invariants`; of the lead: `plugin/agents/review-lead.md`. The contracts:

- The brief names the project folder, the unit, the command, the base commit, for a later lead what is left, the files that a reviewer's brief needs, the cost cap of the user when there is one, and the command line that saves the result. In `uat`, also the issues to fix and the AC-test commits of the approved changes.
- While the lead runs in an interactive session, the session shows the line of `result progress`, unchanged, every 30 minutes, from one background command that it stops when the lead has ended (I-010 D-16). Why: the user sees that the work goes on, and the cache of the session stays valid. In a headless session (`claude -p`), the lead runs in the foreground, with no such line (M-053 D-12).
- The list of the lead's step counts, not its last message. A text such as "still waiting" with no saved result is no result.
- A point that needs the user: the lead first finishes every finding that does not depend on the answer, and saves `stopped`. The session asks all open points together, writes each answer in the record, and starts a new lead for the rest (M-053 D-03); when no answer leaves a fix or a re-review, the session closes the review itself, and when the user goes on without a missing reviewer, it also does the rest itself (M-053 D-23). When one of the points is a waiting change of an AC, the session runs verify before it asks. Why: one stop costs the user less than several, and a waiting change is asked after all other work.
- The changes of ACs: before its commit, the session compares the new amendments of the spec with the `AC change:` lines. One of the lead that has no such line, or a mark other than `no question asked`, waits for the user. Why: only the session can get a yes, and a reviewer does not judge a change with the mark of one.
- A lead that ended with no saved result: when `result progress` shows something new since its start (another step, or more agents, findings, or votes; the minutes do not count), a new lead goes on from the saved results and starts only the missing agents. When it shows nothing new, or the lead could start no agents, the session runs the rest of the review itself by the same rules (M-053 D-07). Why: the review gets done also with nobody at the screen.
- A saved `complete` result with a later commit outside `.specstral/` counts no more for a rerun. Why: no reviewer of it has read that commit.
