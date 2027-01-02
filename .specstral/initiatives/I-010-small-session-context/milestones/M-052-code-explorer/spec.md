---
id: M-052
title: code explorer
type: feature
rigor: lean
uat: no
status: building
spec_hash: dcf7ffad52c6c74aa12a0d7225b269880e6f22c3569967003f08880164c77bb4
---

## Goal

Before its first agent starts, a `build` session already reads about 84,000 tokens, and a quick about 136,000 (medians of the sessions since 0.27.0). A large part of it is code, project files, and plugin rules that only an agent or a later step needs. After this milestone, an `explorer` agent reads the code and hands in a code map in a file, the later briefs name that file, and the session reads each other part only at the step that needs it. It is for users whose sessions get too large or are compacted before the work is done.

## Scope

- An `explorer` step before the first brief: in a `feature`, `guard`, or `docs` milestone of `build`, and in a quick with 4 or more ACs (I-010 D-08). One explorer per unit. A project with no code yet gets none.
- The code map: a file in `.specstral/.local/results/<ID>/`, saved with `specstral result add` (I-010 D-05). The session gets the files to change and the open major technical choices, and asks the user from that text.
- `specstral result add` and `list` for the explorer, with the form of D-05.
- In `uat`, the implementer explores the code for its own fix, and the session reads the rules of a fix only when there is one.
- The table below, kept in the spec of this flow: what the session reads, who needs it, and at which step. The `build`, `quick`, and `uat` skills and the rules that they name follow it.
- The same in workspace mode.
- The spec and the plugin prompts of this flow, changed together (I-010 `## Approach`), with the caps of the prompt sizes.

What the session reads before its first agent, measured on 2027-01-02 in 20 `build` sessions since 0.27.0 (means, text length divided by 4):

| Part | Tokens | Who needs it |
|---|---|---|
| Code and other files | 27,000 | the explorer, the test writer, the implementers |
| Area files of `architecture/` | 10,200 | the explorer, the implementers |
| `architecture.md`, `glossary.md` | 2,400 | the explorer, the implementers |
| `testing.md`, `constitution.md` | 4,900 | the agents, and the one who runs verify |
| Initiative `plan.md` | 4,800 | the explorer (the decisions), and the draft PR (the summary) |
| `spec.md`, `report.md` | 6,800 | the session |
| `build-rules.md`, `start.md`, `agents.md` | 8,300 | the session |
| `review.md` | 3,300 | the review lead, since M-053 |
| `close.md` | 1,900 | the session, only at the close |
| `test-quality.md` | 1,000 | the test writer, the implementers |
| Whole agent files | 1,800 | the agents; the session needs only the tags of the brief |

In a quick, the code is about 14,000 tokens with 1 to 3 ACs (33 sessions), and about 38,000 with 4 to 6 (5 sessions; medians).

## Out of scope

- The session start: the tools and the instructions that Claude Code loads, about 50,000 tokens.
- An explorer in a quick with 1 to 3 ACs, where the session has read the code for the route (I-010 D-08), and in a `design` or `spike` milestone, where the session does the work itself.
- `plan` and `define`.
- Briefs that the CLI writes (I-010 D-18).
- The measurement with real sessions: it comes after the release (I-010 `## Outcome`).

## Acceptance criteria

- AC-01: The session starts one `explorer` with the model and effort of the role of the unit, and its code map is saved, before the first brief of another agent, when a `build` of a `feature`, `guard`, or `docs` milestone or the build of a quick with 4 or more ACs starts; it starts none in a quick with 1 to 3 ACs, in a `design` or `spike` milestone, and in a project with no code yet.
- AC-02: `specstral result add <ID> <step> explorer` saves the code map and prints one line with the numbers of files to change and of points for the user (`saved: explorer explore-1, files: 4, to ask: 1`), when stdin has the form of its `## Return` section.
- AC-03: `specstral result add <ID> <step> explorer` exits with code 1, saves nothing, and names each problem with its field or line, when a field is missing or given twice, a line belongs to no field, `none` stands beside an entry, or a path that the map calls an existing file is in neither the project nor, in workspace mode, the client repo.
- AC-04: `specstral result list <ID> <step>` prints the path of the code map, one line for each file to change, new file, project doc that the work touches, and unknown, and each open major technical choice in full with its options, when the step has a saved result of an explorer.
- AC-05: The session asks the user all open major technical choices that the explorer reports together, before the AC tests, and asks none that the spec, the initiative decisions, `architecture.md`, its area files, or `constitution.md` already answer.
- AC-06: The brief of the test writer and of each implementer that the session starts for the unit names the file of the code map, and no brief of a review lead, reviewer, `merger`, verifier, or checker names it, when the unit has a code map.
- AC-07: The session opens no code file, no `architecture.md` or area file, and no `glossary.md`, `constitution.md`, `testing.md`, or initiative `plan.md` before the code of the unit is committed, when the unit has a code map; it may open one of these files for a point of the explorer that is unclear, or for a question of the user.
- AC-08: The session opens `test-quality.md` only when it writes tests itself, `close.md` only before it closes or stops for the user, and of an agent file only the parts on the brief and the return, when `build`, `quick`, or `uat` runs.
- AC-09: In `uat`, the session opens no production code, also for a fix, and its first message comes without the rules of a fix, when the milestone is no `design` milestone and no open blocker or stopped review needs these rules.
- AC-10: The session explores the code itself, the unit goes on with no blocker, and the last summary names the missing explorer, when two explorers in a row give no result.
- AC-11: A rerun starts no new explorer and its briefs name the saved code map, when the unit is `building` and has one; it starts a new explorer in a new step, when the unit was defined again since the map was saved.
- AC-12: In workspace mode, the explorer reads the client repo only in the safe read form, the code map names client files with the workspace prefix, and the client repo gets no file and no change from it.

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | The `explorer` of a `build` or a quick runs at the role of the unit, `lean` or `strict` | The user's choice in batch 1: to find an open major technical choice needs judgment, each later agent works from the map, and until now the main session read this code on Opus too | `mechanical` (Sonnet): cheaper, but it misses an open choice more easily |
| D-02 | The test writer and the implementers get the map. The review lead, the reviewers, the verifiers, and the checker do not | The user's choice in batch 1: a reviewer that starts from the map looks where the map looks, and misses what the map missed | Also the review agents |
| D-03 | The eval runs prove the smaller reading by the files that the session opens (AC-07 to AC-09). The report gives the sizes before and after | The user's choice in batch 1: one run shows it clearly, and token counts vary too much between single runs (`testing.md` `## Rules`) | Also a token limit in the eval runs: about 3 runs per case before and after |
| D-04 | The explorer compares the ACs with the architecture files, the constitution, and the initiative decisions, and reports each open major technical choice with its options. The session does not read these files for it, and opens one only when a point is unclear | The user's choice in batch 2: these files are about 17,000 tokens of an average `build`, and an implementer still reports a choice that the explorer missed | The session reads them too: safer against a question that a file already answers, but most of the tokens stay |
| D-05 | The explorer saves its result with `specstral result add <ID> explore-1 explorer`. Its form: `files` (an existing file to change, and why), `new files`, `tests` (the test files and helpers to use), `docs` (the area files and user docs that the work touches), `major HOW choices` (with the options), `map` (how the parts work together, free text), and `unknown`. In `state.json`, the entry gets a new optional part, and the `version` stays 1 | I-010 D-05 decides the way: the explorer has no `Write` tool, and the command checks the form. No released version has written this file yet | none: one sensible option |
| D-06 | When two explorers in a row give no result, the session explores the code itself | The work can go on without the user, as in `setup`. Shown at gate 1 | An `Agent:` blocker, as for the other agents: it waits for the user although nothing is lost |
| D-07 | A rerun uses the saved code map, also when later commits changed the code | The implementers still read the code around their change, and the list shows that the map is older. Shown at gate 1 | A new explorer in each rerun: more cost for a small gain |
