---
id: I-010
title: small session context
status: active
---

## Summary

The main session of `build`, `quick`, and `uat` fills up with the text of its agents: the median largest context of a `build` is 423k tokens. After this initiative, the session only coordinates, and the median is about 300k or less (D-02).

- A dev script measures the saved sessions before and after the change (D-03).
- Each agent hands in its result through a new `specstral` command, which checks it, writes it to a file in `.specstral/.local/`, and prints a short status. The session gets only that status (D-05).
- Review findings are merged in two passes: the CLI first, then an agent that only groups findings by ID (D-06, D-09).
- The CLI writes the brief of every agent to a file (D-07).
- An agent explores the code before the first brief of a `build` and of a quick with 4 or more ACs (D-08).
- `/specstral:review` and the baseline review do not change (D-04).

Milestones, in build order: M-047 session-measure (`lean`), M-048 review-results (`strict`), M-049 finding-merge (`strict`), M-050 worker-results (`strict`), M-051 agent-briefs (`lean`), M-052 code-explorer (`lean`). The three `strict` ones carry review findings or failed checks, a `testing.md` risk of P×I 6 (D-12).

## Problem

The context of the main session gets too large. Measured in 83 sessions of this repo and a second project (5 to 27 December 2026, from B-254): the median largest context is 423k tokens in `build`, 343k in `quick`, and 263k in `uat`.

Where the tokens go in an average `build` of about 440k:

- Agent traffic, about 150k: returns 84k (75% of it from reviewers and verifiers), briefs 33k, start and end messages 32k.
- The session start: 50k.
- The reading before the first agent: about 90k, of which about 28k is code that the session explores itself.

## Outcome

- The median largest context of a `build` session is about 300k tokens or less, about 30% less than now (D-02).
- The targets for `quick` and `uat` come from the first measurement.
- The second measurement needs real sessions that run the released change, so it comes after the release. M-047 says how many sessions it needs.
- No review finding and no failed check gets lost on the new way through the files.

## Scope

- In: `build`, `quick`, and `uat`, and the agents that they start (D-04).
- In: a measurement before and after the change (D-03).
- Out: `/specstral:review` and the baseline review keep their way of taking results (D-04).
- Out, and still in the roadmap: B-348, B-284, B-280, and the usage report of the "Feedback loop" row (D-01).

## Approach

Facts, read on 2026-12-29:

- Claude Code gives the parent session only the final message of an agent. No hook can shorten the result of a background agent. The `SubagentStop` hook gets the final text and can make the agent go on, but it cannot change what the parent reads (code.claude.com/docs/en/hooks and /sub-agents). So the agent itself must end with a short status.
- `tools:` of an agent cannot limit `Write` to one folder (same source). The reviewer, the verifier, and the checker have `Bash` and no `Write`.
- Claude Code can refuse to let an agent write a file with a report-like name such as `SUMMARY.md` (github.com/open-gsd/gsd-core, issue 5449, 2026-10-15).
- Superpowers writes briefs and diffs to files with a script, and its implementer returns a status of at most 15 lines (its release notes, v7.1.0, 2026-12-11). Reported problems there: an agent that could not write its report, a session that started an agent before the brief file existed, and report files that agents committed to git (issues 2521, 2282, and 2443).
- The same project measured sessions of 650k to 781k tokens, with 38% to 40% of the input in the main session. A proposal there lets the reviewer write its findings to a file, and gives the fixer only the path and the finding IDs (pull request 2358, 2026-09-21, not merged).
- None of Superpowers, GSD, and BMAD clearly has an agent that merges the results of several code reviewers.
- `src/baseline/record.ts` already reads the return of a reviewer and a verifier, checks the quotes, and removes duplicates with the same location and bug class.

How the parts work together:

- The hand-in: the brief names the unit, the agent, and the step. The agent passes its full result to the command on stdin, in the form of its `## Return` section. A wrong form gives an error that names the field, and the agent corrects it in the same run. Today a wrong form costs a second agent.
- The session trusts the file, not the message of the agent: a missing file counts as a result without its shape, by the rule in `plugin/references/agents.md`.
- When an agent cannot run the command, it returns its full text as it does now, and the session hands it in.
- The review: the CLI numbers the findings (today the session does), checks the quotes, and removes exact duplicates, also against earlier findings of the unit. Then the merge agent says which findings describe the same defect: the same trigger, the same wrong behavior, and the same code. When it is not sure, they stay apart. The CLI joins the group, and keeps each original text and the highest severity (D-09).
- The session gets one short line per finding and opens a full text only when it needs it. It still does the triage, starts every agent, and asks the user. Verifiers and fix agents get the path and the finding IDs.
- The brief: the command prints its path. An agent whose brief file is missing says so and stops.
- The files are in `.specstral/.local/`, which git ignores, also in workspace mode, where nothing goes into the client repo. They hold no secret value (`architecture/secrets.md`). `specstral set <ID> released` removes them (D-10).

Where the rules live, changed first in the spec and in the same branch in the plugin:

- Spec: `cli.md` (the new verbs), `review.md`, `define-build-uat.md`, `release-and-quick.md`, `work-units.md` (the agents by rigor, and who numbers findings), `prompt-rules.md` (the return shape, and which command starts an `explorer`), and `file-contracts.md`, all in `.specstral/architecture/`.
- Plugin: `agents.md`, `review.md`, `review-strict.md`, `review-uat.md`, and `build-rules.md` in `plugin/references/`; the `build`, `quick`, and `uat` skills; the agent files.
- The reviewer and the verifier also serve `/specstral:review` and the baseline review. So an agent hands in its result only when its brief says so.

Room in the prompts (B-305): on 2026-12-22, `plugin/agents/implementer.md` was 10 characters under its limit from Q-036.AC-04, and `verifier.md` 7 characters. The naming line and the `- Comments:` line of Q-038 have no "Why" there for that reason. Two ways to get room: cut text through the cut list of M-040, or set a new limit with an AC that supersedes Q-036.AC-04.

## Milestones

| ID | Slug | Type | Rigor | Goal | Scope sketch |
|---|---|---|---|---|---|
| M-047 | session-measure | feature | lean | A dev script shows how large the saved sessions of `build`, `quick`, and `uat` get and what fills them, so that the effect of this initiative is a number and not a guess | Per command: the number of sessions, the median largest context, and the tokens of agent returns, briefs, start and end messages, the session start, and the reading before the first agent; the compactions per session and unit (D-11); a run on today's sessions, which sets the targets for `quick` and `uat`. It prints only numbers and unit IDs, never text of a session. Out: a report for users of the plugin ("Feedback loop"); any change in `plugin/` |
| M-048 | review-results | feature | strict | The full results of reviewers and verifiers go to files, and the session gets one short line per finding, because these agents write 75% of the text that agents return | The hand-in command with its check of the form and the quotes (D-05); the numbers of the findings and the removal of exact duplicates in the CLI (D-06); verifiers and fix agents get the path and the finding IDs; the way out when an agent cannot run the command; the removal of the files at `released` (D-10); the first reviews, the re-reviews, and the `uat` fix reviews. Out: duplicates in other words (M-049); the other agents (M-050); `/specstral:review` and the baseline review (D-04) |
| M-049 | finding-merge | feature | strict | An agent groups the findings that describe the same defect in other words, so that one defect costs one verifier and one fix | The merge agent after every review with findings, also after a fix round (D-09); it returns only groups of IDs; the CLI joins them, and keeps each text and the highest severity; unsure cases stay apart. Out: the triage, which stays with the session; the merge in a baseline review (B-284) |
| M-050 | worker-results | feature | strict | The test writer, the implementer, and the checker hand in their results in the same way, so that the session gets only what it needs for its next step | The hand-in of these three agents; a short status that always names each failed check, open item, wrong AC test, major technical choice, and live write. Out: a command that closes checklist items (B-348) |
| M-051 | agent-briefs | feature | lean | The CLI writes the brief of each agent from the files of the unit, so that the session no longer writes the same paths, IDs, and diff ranges again for each agent | A command that writes the brief of the test writer, the implementer, the reviewer, the verifier, the merge agent, and the checker, and prints its path (D-07); the session adds only what no file holds; an agent whose brief file is missing stops and says so; the workspace path and the client range in workspace mode. Out: the briefs of `plan`, `define`, `triage`, `setup`, and `review` |
| M-052 | code-explorer | feature | lean | An agent explores the code before the first brief, so that the session does not read the code itself (about 28k tokens in an average `build`) | An `explorer` step in `build`, and in a quick with 4 or more ACs (D-08): a map of the code in a file, which the later briefs name, and a short return with the files to change and the open major technical choices; in `uat`, the implementer explores the code for its own fix. Out: a quick with 1 to 3 ACs; `plan` and `define` |

## Open questions

- M-047: How many real sessions after the release does the second measurement need?
- M-048: What is the name of the hand-in command, and what does a line of its short status hold?
- M-048: Who writes the rows of `## Findings` in the record: the CLI or the session?
- M-048: Does `verifier.md` get its room from a text cut or from a new limit (B-305)?
- M-049: Which model role does the merge agent get, and is it a new agent file?
- M-050: Does `implementer.md` get its room from a text cut or from a new limit (B-305)?
- M-052: Does the `explorer` run at the role `mechanical` or at the role of the unit, since it also names open major technical choices?

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | The initiative takes B-254, B-354 to B-356, and B-305. B-348, B-284, B-280, and the "Feedback loop" row stay in the roadmap | The user's choice in batch 1: it keeps the plan on one goal, and the new text needs the room of B-305 | Take more of these rows |
| D-02 | The target is a median of about 300k tokens in `build`, about 30% less. The first measurement sets the targets for `quick` and `uat` | The user's choice in batch 1: returns, briefs, and code reading are about 145k tokens of an average `build`, and an estimated 100k to 120k of it can go | Under 200k, which also needs a shorter session start or a new session for each part of a milestone; no number |
| D-03 | A dev script in `scripts/` reads the saved Claude Code sessions on the user's machine and prints only numbers. It runs before and after the change, and does not ship | The user's choice in batch 1: both measurements then count the same way, on real work | Only eval runs, whose sample project is small; no measurement |
| D-04 | Only `build`, `quick`, and `uat` change. The same change for `/specstral:review` gets a row in the roadmap | The user's choice in batch 1: the roadmap row names these three, and fewer eval cases need a new run | Also change `/specstral:review` now |
| D-05 | An agent hands in its result through a new `specstral` command. The command checks the form and the quotes, writes the file, and prints the short status that the agent returns | The user's choice in batch 2: read-only agents need no `Write` tool, and the same agent fixes a wrong form | The agent writes the file itself with `Write`, which no rule can limit to one folder |
| D-06 | Two passes merge the review findings: first the CLI (numbers, quote check, exact duplicates), then an agent that finds duplicates in other words | The user's choice in batch 2: a CLI cannot find each duplicate, and its pass makes the agent's work smaller | Only the CLI; only the agent |
| D-07 | The CLI writes the brief of every agent of the three commands to a file. The session sends the path and only what no file holds | The user's choice in batch 2: a brief is mostly paths, IDs, and a diff range, which the unit files hold | Only the briefs of reviewers and verifiers; shorter briefs with no command |
| D-08 | An agent explores the code before the first brief in `build`, and in each quick with 4 or more ACs. In a smaller quick, the session has already read the code for the route | The user's choice in batch 2 | Every quick, as B-356 says; only `build` |
| D-09 | The merge agent runs after every review that returned findings, at both rigors, also after a fix round. It only groups findings by ID; the CLI keeps each text and the highest severity, and unsure cases stay apart | The user's choice in batch 3: one simple rule, which also finds a defect that one reviewer reports twice | Only when 2 or more reviewers returned findings; only in `strict` |
| D-10 | The result and brief files of a unit stay until its release, and `specstral set <ID> released` removes them | The user's choice in batch 3: a later `uat` of a finished milestone can still read the full texts | Until the unit is `done`; never removed |
| D-11 | The script of D-03 also counts the compactions of each session and unit. The record format does not change | The user's choice in batch 3: the script reads the saved sessions anyway | A line in the record of each unit; no count |
| D-12 | A new `testing.md` risk, "a review finding or a failed check gets lost between the agent that reports it and the record", at P 2 × I 3 = 6 | The user's choice in batch 3: a baseline review lost a Critical finding in a similar step (B-279) | P 2 × I 2 = 4, which leaves the milestones `lean` |
| D-13 | Six milestones, M-047 to M-052: the measurement first, the review results before the merge agent, then the other agents, the briefs, and the code exploration | The user's choice at the split: each one works on its own, and the review gets its two risky steps one at a time | Five, with M-049 inside M-048: probably more than about 12 ACs in one `strict` milestone; five, without M-050: about 21k tokens of returns per `build` stay in the session |

## Risks

- A finding or a failed check gets lost on the way through the files (`testing.md`, P×I 6): the milestones that build this way are `strict`, and D-05 and D-09 keep each text.
- The merge agent puts two different defects in one group, and one of them is not fixed: each text stays in the group, and unsure cases stay apart (D-09).
- An agent does not hand in its result, or Claude Code refuses the write: the CLI writes the file, not the `Write` tool, and the agent can still return its full text.
- The session opens every full text, and nothing is saved: the short line holds what the triage needs, and the script shows the effect.
- The merge agent costs more than it saves in small reviews (D-09): the eval runs of M-049 show its cost.
- The new rules pass the size limits of the prompts: rules that the CLI now checks leave the prompts.
