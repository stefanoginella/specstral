---
id: M-053
title: review lead
type: feature
rigor: strict
uat: yes
status: building
spec_hash: ee3ab8f70b57321116ddb3db1001b99be5ef676d5380b136de28a4db4fb6b795
---

## Goal

In a large session, about half of the context comes after the first reviewer starts: the session starts each reviewer, verifier, and fix agent, reads their short results, and decides about each finding. After this milestone, one agent, the review lead, does all of this and hands in a short result. The main session of `build`, `quick`, and `uat` only starts the lead, shows that it still works, and asks the user what only the user can decide. It is for users whose sessions get too large or are compacted in the middle of a review, with the same care for each finding.

## Scope

- A new agent `review-lead`. In `build` and `quick`, it runs the review with its fix rounds. In `uat`, it runs the fix of the reported issues with its review.
- It starts the reviewers, the `merger`, the verifiers, the fix agents, and for a safe change of an AC the test writer. It decides about each finding and writes the findings, their blockers, and the `review` item in the record of the unit.
- `specstral result add`, `list`, and the new `progress` for the lead.
- The points that need the user, a lead that stops, and a host or a setting that lets an agent start no agents.
- The new setting `review_lead` in `config.yaml`, also in `/specstral:setup`.
- The 1-hour prompt cache of the lead, and the line that the session shows every 30 minutes (I-010 D-16).
- The review rules stay separate from who runs them, and work from the saved result of a step, whoever wrote it. Why: the session of another host (R-004), a program (B-359), or another tool (B-364, B-365) can run a step later.
- The same in workspace mode.
- One measured `strict` review in an interactive session: the largest context of the session and of the lead, in the report.
- The spec and the plugin prompts of this flow, changed together (I-010 `## Approach`).

## Out of scope

- A quick whose session makes the change itself, and a `design` milestone: there the session runs the review, as today (D-01). A `spike` has no review.
- `/specstral:review` and the baseline review (B-369, D-04).
- The AC tests, the code before the first review, and verify with its fix loop: the session starts these agents, as today.
- A lead for a whole `build` (B-255).
- Steps in other tools, and the ports to other hosts.
- Briefs that the CLI writes (M-051), and what the session reads before its first agent (M-052).

## Acceptance criteria

- AC-01: In `build`, `quick`, and a `uat` fix, also in workspace mode, the main session starts one `review-lead` and no reviewer, `merger`, verifier, or fix agent of that review, and gets only the line of `result add` from it; each test writer, implementer, and checker also returns only that line, and the one that started it, the session or the lead, lists its step before the next step; no lead starts in a quick whose session makes the change itself and in a `design` milestone (supersedes M-050.AC-09).
- AC-02: `specstral result add <ID> <step> review-lead` saves the result of the lead and prints one line with its result and the numbers of fixed findings, blockers, and points for the user (`saved: review-lead lead-1, complete, fixed: 5, blockers: 1, to ask: 0`), when stdin has the form of its `## Return` section.
- AC-03: `specstral result add <ID> <step> review-lead` exits with code 1, saves nothing, and names each problem, when the form is wrong; when a `complete` result has a lens with no saved reviewer, a finding that was fixed or rejected without the votes that its severity needs, a saved finding of Medium or higher with no row or no result in `## Findings`, or a fix with no later review step; or when a `stopped` result names no point for the user.
- AC-04: `specstral result list <ID> <step>` prints the result of the lead, one line for each blocker, change of an AC, check that did not run, and suggestion, and each point for the user in full, when the step has a saved result of a lead.
- AC-05: `specstral result progress <ID>` prints one line with the newest step of the unit, its saved agents, findings, and votes, and the minutes since the last save (`M-053 review-2: 3 agents saved, 14 findings, 6 votes, last save 12 minutes ago`), or says that nothing is saved yet.
- AC-06: The session shows the line of `result progress` every 30 minutes while the lead runs, and no such line after the lead has ended, when the session is interactive.
- AC-07: Each saved finding of Medium or higher has a row in `## Findings` with its result, before the fix agent for it starts for a finding to fix, and the findings of an agent that returned its full text are handed in too, when a lead runs the review (supersedes M-048.AC-11).
- AC-08: A finding that needs a safe change of an AC or its test gets the amendment with its mark, the new approval, the AC-test commit, and a re-review from the lead, and the last summary of the session names the change; a change that makes an AC weaker is not made and is asked after all other work.
- AC-09: The lead finishes each finding that does not depend on an answer of the user, the session then asks all open points together, and after the answer a new lead does only the rest, when a point needs the user.
- AC-10: A new lead goes on from the saved results and starts only the missing agents, when a lead ended with no saved result but saved something new; the session finishes the review itself and no finding gets lost, when the lead saved nothing new or cannot start agents.
- AC-11: The lead runs with the model and effort of `review_lead` in `config.yaml`, or with `opus high` when the file has no such line; `specstral check` accepts the line and gives no error without it; and `/specstral:setup` writes it in a new project and offers it in an old one.
- AC-12: The saved session of a real `strict` review shows that the lead writes its prompt cache for 1 hour, when no extra usage is paid and no setting of the user changes the cache time.

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | Every review in `build`, `quick`, and `uat` gets a lead, but not one where the session makes the fixes itself: a quick with a change of a handful of tool calls, and a `design` milestone | The user's choice in batch 1. Measured on 2026-12-31 in the saved sessions: after the first reviewer starts, the session grows by a median of about 87,000 tokens in a `lean` build or quick (54 sessions), and by about 256,000 in a `strict` build (32 sessions) | Only `strict` units; every review with no exception |
| D-02 | The lead makes the safe changes of an AC or its test that a finding needs, by the rules of `ac-changes.md`: the amendment, the approval command, the test writer, and the re-review | The user's choice in batch 1: 7 of the 10 such changes in M-049 and M-050 came from review findings, and a separate reviewer still checks each one | The lead hands them back, and only the session runs the approval command |
| D-03 | At a point that needs the user, the lead finishes every finding that does not depend on the answer. Then the session asks all open points together, and a new lead does the rest | The user's choice in batch 1: one stop costs the user less than several | Stop at the first such point |
| D-04 | B-369 stays in the backlog with its due field | The user's choice in batch 1: I-010 D-04 leaves `/specstral:review` out | Take it, which changes the scope of I-010; reject it |
| D-05 | The lead saves its result with `specstral result add <ID> <step> review-lead`, and the command refuses a `complete` result while a step of the review is missing | The user's choice in batch 2. In another tool, a review agent ended before its reviewers, and the work counted as reviewed with 0 findings (github.com/adamTrz/agentflows, issue 61, 2026-12-03) | Check only the form; trust the last message of the lead |
| D-06 | The new command `specstral result progress <ID>` prints the line of the 30-minute update | The user's choice in batch 2: the session copies one line and reads no file, and the time of the last save shows a lead that hangs | `result list`, which prints every finding; a fixed text |
| D-07 | A new lead starts as long as the last one saved something new. Else the session does the rest of the review itself | The user's choice in batch 2: the review gets done also with nobody at the screen | One new lead, then an `Agent:` blocker |
| D-08 | A new role `review_lead` in `config.yaml`, one value for both rigors, with the start value `opus high` | The user's choice in batches 2 and 3: the lead makes the decisions that the user's own session made | The role of the unit; always `strict`; one value per rigor |
| D-09 | A project with no `review_lead` line uses the start value, and the next `/specstral:setup` offers to add the line | The user's choice in batch 3: no build stops because of an update | The role of the unit; stop and ask for `setup` |
| D-10 | The lead does nothing special when extra usage is paid and its cache lasts only 5 minutes | The user's choice in batch 3: the docs name no way for an agent to see it, and an update of its own adds text to its context | An update every 4 minutes in the lead |
| D-11 | While a lead runs, only the lead changes `## Findings`, the blockers of the review, and the `review` item of the record. The session commits these changes | The user's choice in batch 3: the first review of M-048 had 122 findings, whose rows would pass through the session | The session writes the rows |
| D-12 | The lead asks for its agents in the foreground in every session, not only in a headless one (I-010 `## Approach`). In a headless session, the main session starts the lead in the foreground too, with no update line | One way for all, so the eval runs, which are headless, test what users get. A headless session stops background agents 10 minutes after its last turn (code.claude.com/docs/en/headless, read 2026-12-31). Shown at gate 1 | Background agents in an interactive session, a second way that no eval run can test |
| D-13 | The result of the lead is a new optional part of an entry in `state.json`, whose `version` stays 1 | No released version has written this file, so no old file exists. Shown at gate 1 | none: one sensible option |
