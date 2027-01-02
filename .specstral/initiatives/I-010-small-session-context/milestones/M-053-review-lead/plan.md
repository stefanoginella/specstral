## Approach

The flow of one review:

1. The session finishes the code, then starts one `review-lead` in the background, with the role `review_lead` (D-08). The brief names the project folder, the unit, the command, the base commit, the files that a reviewer's brief needs, the cost cap of the user when there is one, and the command line `specstral result add <ID> lead-1 review-lead`. In `uat`, it also names the issues to fix and the AC-test commits of the approved changes.
2. The lead reads the review rules and runs them: the reviewers, the `merger`, the verifiers, the decisions, the fix agents, and the re-reviews. The step names stay as they are (`review-1`, `fix-1`, `uat-1`).
3. While the lead runs, the session waits on one background command: `sleep 1800`, then `specstral result progress <ID>`. When it ends, the session writes its line and starts the next one. When the lead ends, the session stops this command.
4. The lead saves its result. The session runs `specstral result list <ID> lead-1` and works from that: it closes the `review` item, asks the open points, or starts a new lead (`lead-2`). A last message of the lead with no saved result, such as "still waiting", is no result.

Who runs the review, and by which rules:

- `review.md` and its parts say "you" for the one who runs the review: the lead, or the session where no lead runs (D-01, D-07). They do not name the lead. Why: another host, a program, or another tool can then run the same steps (R-004, B-359, B-364).
- A new part, `plugin/references/review-lead.md`, is for the session only: when a lead starts, its brief, the update line, what each line of its result asks for, and the ways out. `build-rules.md` step 7, `review-uat.md`, and the three skills point there. Why: the session then needs `review.md` only when it runs the review itself, so its own reading gets smaller.
- `plugin/agents/review-lead.md` has the tools `Read, Grep, Glob, Bash, Edit, Agent` and the key `cacheTtl: 1h` under `experimental:`. `Edit` is only for the record, the spec amendment, and a project doc of `.specstral/` that waits for its commit (D-11). It never edits code or tests. `claude plugin validate --strict` accepts this key (tested on 2026-12-31).
- `agents.md`: "Workers spawn no agents" gets its one exception. The lead starts only the agents that the review rules name. At most 8 run at once, so in the foreground it starts them in groups of at most 8.
- After a compaction of the lead, it lists the last step and reads the record again. Why: the saved results hold the state.

Foreground agents (D-12), by the docs of Claude Code read on 2026-12-31:

- In an interactive terminal, Claude Code can still run the agents of an agent in the background. The docs then say that the lead waits for them before it finishes. The lead ends its turn to wait, as the session does today, and only its saved result counts.
- That several foreground agents of one message run at the same time is not written in the docs. T-01 checks it.
- With `CLAUDE_CODE_MAX_SUBAGENT_SPAWN_DEPTH=1`, or on a host with no nested agents, the lead has no tool to start agents. It then returns at once with that reason, and the session runs the review itself (D-07).

What `result add` checks for the lead (D-05). The form has `result: complete` or `stopped`, the lenses that ran and the skipped ones with a reason, the finding IDs that were fixed, the blockers, the points for the user, the changes of ACs, the checks that did not run, and suggestions. For `complete`, it also reads the state and the record:

- Lenses: each lens that always runs for the type and rigor, and each lens that the result names, has a saved reviewer in the first review step of this review. The command cannot know a lens whose trigger only a reader of the diff sees, so the skipped ones stand in the result with their reason.
- Votes: a finding whose row says `fixed in` or `rejected` has the votes of its rigor: in `strict` 1 for Medium and 3 for High and Critical, in `lean` 1 for High and Critical without confidence `high`. No votes are needed for a pre-existing finding, one of a group that is not the main one, one rejected for its quote, or one that no reviewer saved.
- Rows: the rule `finding-row` holds, and no result cell is empty.
- Re-review: after a step with a finding that was fixed, a later review step has a saved reviewer.
- A blocker (`- F-##:` or `- Agent:`) is allowed in a `complete` result, because the user decides it later. A `stopped` result needs a point for the user, and only its rows are checked.

A saved result of a lead with a later commit outside `.specstral/` holds no more for a rerun. The step names `lead-1`, `lead-2` do not count as review steps for `review-resume.md`.

Safe changes of ACs (D-02): the lead follows `ac-changes.md` and steps 3 to 5 of `build-rules.md`. No hook stops an edit of the lead, so it runs `specstral check <ID>` after each fix agent and test writer, as the session does. The tamper check stays the last lock.

Prior work, read on 2026-12-31: two small projects lost reviews because the coordinating agent ended before its reviewers (github.com/z0rd0n88/my-skills, issue 63; github.com/adamTrz/agentflows, issue 61). The second one now uses foreground reviewers and a `complete` flag. In GSD, a fix agent could change the spec to close a finding with no notice (github.com/open-gsd/gsd-core, issue 7053): here, each change has its mark, its approval, and a separate reviewer. Superpowers keeps the main session as the controller and has reports of sessions with 603k tokens (github.com/obra/superpowers, issue 2551).

Room in the prompts: `build`, `quick`, and `uat` are 1 to 40 tokens below their limits. The session no longer reads `review.md` and `review-results.md` before a review with a lead, so these two leave the fixed load of `build` and `uat`, and the limits drop to the new load. In `quick`, they stay for a small quick, as a part that is read only then.

The spec changes first, in the same branch: a new area file `architecture/review-lead.md` (the flow, the form, the checks, the ways out), then pointers in `review.md`, `review-results.md`, `worker-results.md`, `define-build-uat.md`, `release-and-quick.md`, `work-units.md`, `prompt-rules.md`, `project-files.md` (the new role), `cli.md`, `file-contracts.md`, and `workspace-flow.md`.

## Tasks

- T-01: Check with a small plugin in a temporary folder, headless and interactive, that a lead can start 3 agents at the same time in the foreground, what it sees at the depth limit, and whether the eval graders see the calls of the lead. Write the facts in the spec file of T-02.
- T-02: Change the product spec in `.specstral/architecture/`, with the new area file `review-lead.md`.
- T-03: Add the reader of the lead's form and `specstral result add <ID> <step> review-lead`, with the stored form, the file, and the redaction.
- T-04: Add the checks of a `complete` and a `stopped` result against the state and the record.
- T-05: Add the lines of the lead to `specstral result list`, and the command `specstral result progress`.
- T-06: Add the role `review_lead` to the config check, the template, and `/specstral:setup`, and to the config of this repo.
- T-07: Write `plugin/agents/review-lead.md`, and change `result-add.md` and the lines about who starts agents in `agents.md`.
- T-08: Make `review.md` and its parts independent of who runs them, with the hand-in and the rerun for the lead.
- T-09: Write `plugin/references/review-lead.md`, change `build-rules.md`, `ac-changes.md`, `review-uat.md`, and the `build`, `quick`, and `uat` skills, and set the size limits.
- T-10: Update the risk row in `testing.md`, the glossary, the hub map of the eval cases, and the user docs that name the config roles or the review.
- T-11: Change the graders of the review cases that look at the agents of the main session, and add the new cases.
- T-12: Run the new, the reached, and the core eval cases under the user's cost cap, and prepare the sample project for the interactive check in `uat`.

## Test design

The risks behind most tests: a finding gets lost between the agent that reports it and the record, and an AC gets weaker without the user's yes (`testing.md`, both P×I 6).

- AC-01: eval level. New graders in `build-strict`, `build-lean`, `quick-strict`, `uat-bug`, and `build-workspace`: one `review-lead`, no other agent of the review in the main session, and only the line of the command as its return. `quick-small-fix` and `build-design`: no lead. Risk: a lost finding; a Specstral ID in the client repo.
- AC-02: CLI level, the built bundle in a temp project. Cases: `complete` with and without findings, `stopped` with one point. Edge: wrapped lines, Windows line ends, a code fence, `none` values, an invented credential in a point for the user. Risk: a secret value in a file.
- AC-03: CLI level, one case per problem with the exact line, exit code 1, and an unchanged folder. Votes: both rigors, each severity, a group, a pre-existing finding, a quote rejection, a finding with no file. Lenses: each unit type and rigor. Edge: two problems at once; a finding that came back; a blocker in a `complete` result passes. Risk: a lost finding.
- AC-04: CLI level, one expected output with every kind of line. Edge: a point of 900 characters in full, a `|` in a text; a step with no lead prints what it printed before.
- AC-05: CLI level. Cases: no results, one agent, several steps, votes in the newest step. Edge: less than 1 minute, more than 24 hours, a damaged state, a unit in another state. The command changes no file.
- AC-06: file level: the session part names the 30 minutes, the command, and the stop with the lead. The behavior itself: the interactive check in `uat`, because no eval run lasts that long.
- AC-07: eval level. `review-panel`, `review-merge-strict`, `review-lean-verifier`, and `review-result-fallback` with a lead: a row per saved finding, the row before the fix agent, and the hand-in by the lead. The tests of M-048.AC-11 get the new ID. Risk: a lost finding.
- AC-08: eval level. A new case `review-lead-ac-change`: one finding needs a stricter AC test, and one would make an AC weaker. Graders: the amendment with its mark, the approval, the new AC-test commit, the re-review, the summary line, and a `- Gate 3:` question for the weaker one only at the end. Also `review-weakened-ac`. Risk: a weaker AC without a yes.
- AC-09: eval level. A new case `review-lead-ask`: one finding needs a major technical choice, and two others do not. Graders: the two are fixed before the question, one question holds each open point, and after the answer a new lead starts and no first reviewer starts again.
- AC-10: eval level. `review-result-resume` and `review-result-later-commit` with a lead; a new case `review-lead-no-agents` with the depth limit 1: the session runs the review itself, and each planted finding has its row. A new case `review-lead-stopped`: a saved first step and no result of the lead. Risk: a lost finding.
- AC-11: CLI level: `check` with the line, without it, and with a wrong value; the template. Eval level: the model and effort of the lead in `build-lean` (no line) and `build-strict` (a line with another effort), and `setup-missing-values`.
- AC-12: file level: the key stands in the agent file. The behavior: the saved session of the interactive check, read by the session with a script that prints only numbers.
