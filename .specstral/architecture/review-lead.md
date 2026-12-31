# Review lead

One agent, the `review-lead`, runs a whole unit review with its fix rounds, and hands in a short result (I-010 D-15, M-053). It serves `build` and `quick`, and in `uat` the fix of the reported issues with its review, at both rigors, also in workspace mode. Why: about half of the context of a large session came after the first reviewer started.

What this file does not name is as in [review results](review-results.md) and [worker results](worker-results.md), for example the exit codes, the redaction, and the hand-in of a returned text.

## Who runs the review

- The review rules (`plugin/references/review.md` and its parts) say "you" for the one who runs the review, and never name the lead. They work from the saved results of a step, whoever wrote them. Why: the session of another host, a program, or another tool can then run the same steps.
- A lead runs each unit review, except in a quick whose session makes the change itself (a change of a handful of tool calls) and in a `design` milestone, where the session makes the fixes (M-053 D-01). A `spike` has no review.
- The session starts one lead, and no reviewer, `merger`, verifier, or fix agent of that review. The lead starts them, and for a safe change of an AC also the `test-writer`. It never edits code or tests. It is the only agent that starts agents. Its files: `plugin/agents/review-lead.md`; the rules of the session: `plugin/references/review-lead.md`.
- The model and effort of the lead: the role `review_lead` of `config.yaml` ([project files](project-files.md) `## config.yaml`), with `opus high` when the file has no such line (M-053 D-08, D-09). The lead sets the model and effort of each agent that it starts by the role of that agent.
- While a lead runs, only the lead changes `## Findings`, the blockers of the review, and the `review` item of the record, and it writes the amendment of a safe change of an AC in the spec. The session commits these changes (M-053 D-11). Why: the rows of one review can be 122, and they would all pass through the session.
- The lead makes each safe change of an AC or its test that a finding needs, by `plugin/references/ac-changes.md`: the amendment with its mark, the approval, the AC-test commit, and a re-review (M-053 D-02). A change that waits for the user is not made: the lead hands it in as a point for the user.

## Agents of an agent

Facts of Claude Code 2.1.358, tested on 2026-12-31 with a small plugin (M-053 T-01):

- A headless session: an agent starts 3 agents in one message in the foreground, they run at the same time, and their results come back together. So the lead asks for its agents in the foreground, in groups of at most 8 (M-053 D-12).
- An interactive session starts every agent in the background, also one that an agent starts, and the `Agent` tool of the lead has no parameter for it. Each result then arrives as a message of its own. The lead must not hand back its own result before every agent has ended. Why: its hand-back ends its run.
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
- npm run e2e: no browser here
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
| `not run` | One entry per check that did not run, `<check>: <reason>` |
| `suggestions` | One entry per suggestion |
| `issues` | Optional, only in `uat`: one entry per issue of the brief, `issue-1: <result>`, for example `issue-1: fixed in 3c4d5e6 (red: 1 failing)` |

- Each field but `issues` must be there, once. `none`, alone, is a value of each field but `result`, and gives no entry.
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

The review of a lead: every step with a saved reviewer after the last `complete` result of a lead in this unit, else every one of the unit. A `stopped` result ends no review. Its first review step is the one that was saved first.

A `complete` result:

| Problem | Line |
|---|---|
| No reviewer of the review is saved | `review: no saved reviewer` (then no line on a lens) |
| A lens set of `lenses` with no saved reviewer in the first review step | `lens correctness: no saved reviewer in the step review-1` |
| A lens set that always runs and is not in `lenses` | `lens security: always runs in this review, and is not in lenses` |
| A Medium, High, or Critical saved finding of the unit with no row | `F-05: no row in ## Findings` |
| A row of any severity with an empty result | `F-06: no result in ## Findings` |
| A finding of `fixed` whose row does not say `fixed in` | `F-01: is in fixed, and its row in ## Findings does not say "fixed in"` |
| Too few votes | `F-03: fixed with 1 of 3 votes`, `F-04: rejected with 0 of 1 votes` |
| A finding fixed in a commit with no later review | `F-01: fixed, and no reviewer is saved in a step after review-1` |
| A fix agent with a commit, and no reviewer saved after it | `fix-2: a fix with no review after it` |

- The lens sets that always run in the first review step, by type and rigor: `combined` (`lean` `feature`), `guard` (`lean` `guard`), `docs` (`lean` `docs`), the core lenses (`strict` `feature`), the core lenses without `test quality` (`strict` `guard`), `spec/intent` and `documentation quality` (`strict` `docs`). In a first review step whose name starts with `uat-`: `combined`. When an earlier lead of the unit has a `complete` result, and the step is no `uat-` step: none, because only late code is reviewed. The command cannot know a lens whose trigger only a reader of the diff sees, so the skipped ones stand in the result with their reason.
- Votes: they count for a saved finding whose row starts with `fixed in` or `rejected`, by its saved severity: in `strict` 1 for Medium and 3 for High and Critical, in `lean` 1 for High and Critical without confidence `high`. Votes of any step count, and each method once. No votes are needed for a pre-existing finding, a finding of a group that is not its main one, one that is rejected for its quote, and one that no reviewer saved.
- Later review: for a saved finding of any severity whose row says `fixed in <commit>`, a reviewer is saved in a later review step than the last one that reported it. Not for `fixed in the close commit`: a finding on a waiting project doc is no fix round.
- A fix agent is an implementer with a step that starts with `fix-`, saved in this review, whose result names a commit.
- An `Agent:` blocker of `blockers` takes the place of what it names: the lens of a lens line, or the `F-##` of a vote line. Why: a review with an agent that gave no result twice must be able to end, and the user decides that blocker.
- A `- F-##:` or `- Agent:` blocker is allowed in a `complete` result, because the user decides it later.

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
not run: npm run e2e | no browser here
suggestion: a `--json` output for list would help scripts
folder: .specstral/.local/results/M-001/
```

- Each `to ask:` stands there in full, on one line. Every other text over 250 characters is cut, and a `|` in a text stands as `\|`, as in [worker results](worker-results.md) `## List`.
- A step with no lead prints the same lines as before.

## Progress

`specstral result progress <ID>` prints one line and changes no file. The unit can have any state.

- `M-053 review-2: 3 agents saved, 14 findings, 6 votes, last save 12 minutes ago`. The step is the one of the result that was saved last. The agents are those of that step without the verifiers, the findings the ones that the step saved first, and the votes those of that step. One of a kind: `1 agent saved, 1 finding, 1 vote`, `1 minute ago`. Under a minute: `last save less than 1 minute ago`. A longer time stays in minutes, rounded down.
- The time of the last save is the time of the last change of `state.json`, so a refused quote counts too. Why: the line shows whether the review still works, and the stored form needs no new key.
- No saved result: `M-053: nothing saved yet`, with exit code 0.
- An argument after the ID is a usage error. An unknown unit and a damaged state are refused as in `result list`.

## Files and state

- `review-lead-<step>.md` in the folder of the unit holds the full text, redacted, as for the agents of [worker results](worker-results.md) `## Files and state`.
- `state.json`: the entry has the key `lead`, with the file name, the result, the lens sets, the fixed findings, and the entries. The version stays 1. Why: no released version has written this file (M-053 D-13).
- `add`, `list`, `progress`, and `check` take a state as damaged when a `lead` has a value of another form, a file name of another form or one that two results share, or stands beside a vote, groups, or a `work`, and when a result of this agent has no `lead`.

## Flow

The rules of the session: `plugin/references/review-lead.md`; of the lead: `plugin/agents/review-lead.md`. The contracts:

- The brief names the project folder, the unit, the command, the base commit, the files that a reviewer's brief needs, the cost cap of the user when there is one, and the command line that saves the result. In `uat`, also the issues to fix and the AC-test commits of the approved changes.
- While the lead runs in an interactive session, the session shows the line of `result progress` every 30 minutes, from one background command that it stops when the lead has ended (I-010 D-16). Why: the user sees that the work goes on, and the cache of the session stays valid. In a headless session (`claude -p`), the lead runs in the foreground, with no such line (M-053 D-12).
- The list of the lead's step counts, not its last message. A text such as "still waiting" with no saved result is no result.
- A point that needs the user: the lead first finishes every finding that does not depend on the answer, and saves `stopped`. The session asks all open points together, writes each answer in the record, and starts a new lead for the rest (M-053 D-03). When one of the points is a waiting change of an AC, the session runs verify before it asks. Why: one stop costs the user less than several, and a waiting change is asked after all other work.
- A lead that ended with no saved result: when `result progress` shows something new since its start, a new lead goes on from the saved results and starts only the missing agents. When it shows nothing new, or the lead could start no agents, the session runs the rest of the review itself by the same rules (M-053 D-07). Why: the review gets done also with nobody at the screen.
- A saved `complete` result with a later commit outside `.specstral/` counts no more for a rerun. Why: no reviewer of it has read that commit.
