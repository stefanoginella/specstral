# Code map

Before the first brief of a unit, one `explorer` agent reads the code and the project files, and saves a code map in a file (M-052). The session asks the open major HOW choices from it and names the file in the briefs. It reads each other part only at the step that needs it. Why: a `build` session read about 84,000 tokens before its first agent, a large part of it code, project files, and rules that only an agent or a later step needs.

What this file does not name is as in [worker results](worker-results.md) and [review results](review-results.md), for example the exit codes, the reading of fields and entries, the redaction, and the hand-in of a returned text.

## When

| Unit | Explorer |
|---|---|
| A `feature`, `guard`, or `docs` milestone in `build` | one |
| A quick with 4 to 6 ACs, in the session that builds it | one |
| A quick with 1 to 3 ACs | none: the session has read the code for the route (I-010 D-08) |
| A `design` or `spike` milestone | none: the session does the work itself |
| A project with no code yet | none |
| `uat` | none: the agent that makes a fix explores its code |

- Role: the one of the unit, `lean` or `strict` (M-052 D-01). Why: to find an open major choice needs judgment, and each later agent works from the map.
- It starts after `specstral set <ID> building` and ends before the first brief of another agent.

## Verb

- `specstral result add <ID> <step> explorer`: saves one code map, from stdin. An argument after the agent, and `--checks`, are usage errors. `<step>` is `explore-1`, and `explore-2` for a new one.
- Output, one line, which the agent returns as its whole result: `saved: explorer explore-1, files: 4, to ask: 1`. Both numbers always stand there. `files` counts the entries of `files`, `to ask` those of `major HOW choices`.

## Form

The form is the code map part of `plugin/agents/explorer.md` `## Return`. Each field must be there, once; more than one entry stands as `- ` lines below its name:

| Field | Entry |
|---|---|
| `files` | `<path>: <why>`, an existing file to change |
| `new files` | `<path>: <why>` |
| `tests` | `<path>: <what to use>`, an existing test file or helper |
| `docs` | `<path>: <why>`, an existing project doc that the work touches: an area file, a user doc |
| `major HOW choices` | one open choice that fits the definition in that section and has more than one sensible option, with its options and their trade-offs |
| `map` | free text on how the parts work together, given once; its further lines are indented |
| `unknown` | what no file shows, or a behavior that an AC leaves open, with the option that fits the spec best |

- `none`, alone, is a value of each field, and gives no entry. The text of `map` can start with that word.
- The path ends at the first colon with a space after it. It starts at the project root, has no line number, and can stand in backticks. A client file has the workspace prefix.
- A line of `map` that starts with a field name and a colon is that field, as in the other forms.

Refusal: `result-form`, with one line per problem, all of them in one refusal, the wrong paths too:

| Problem | Line |
|---|---|
| A missing field, or one with no value | `docs: missing` |
| A field given twice | `files: given twice` |
| `none` beside an entry | `files: none beside 2 entries` |
| `none` with more text, in each field but `map` | `unknown, entry 1: starts with "none": write only none, or the item` |
| A line that belongs to no field | `line 4: belongs to no field` |
| An entry with no path or no text | `files, entry 1: is not "<path>: <text>"` (also `new files`, `tests`, `docs`) |
| A path that is no file, in `files`, `tests`, or `docs` | `files, entry 2: src/sotre.ts is no file of the project` |
| The same in workspace mode | `files, entry 2: src/store.ts is no file of the project or of the client repo, whose files start with workspace/` |

A folder, an absolute path, and a path that leads out of the project, also through a link, are no file of the project. Why: an agent that starts from a wrong path searches again, and a file of the client repo with no prefix names another file.

## List

`specstral result list <ID> <step>` prints one block per code map, where the blocks of the worker results stand. Each line only when it exists, in this order:

```
results: M-001 explore-1
agent: explorer at 1a2b3c4d5e6f, later commit: no
full text: .specstral/.local/results/M-001/explorer-explore-1.md
file: src/store.ts | save writes the whole file in place
new file: src/lock.ts | the lock for two writers
doc: .specstral/architecture/storage.md | names the data file
major HOW choice: a lock file or a retry for two writers at once: …
unknown: whether the data file can be on a network drive
tests: 2
folder: .specstral/.local/results/M-001/
```

- Major HOW choices stand there in full, on one line each. Each other text over 250 characters is cut, as in the worker results. Why: the session asks the user from this line.
- `tests:` is a number. The list does not show the map text. Why: only the agents need them, and they read the file.

## Files and state

- `explorer-<step>.md` holds the full text, redacted, as the file of a worker result does.
- `state.json`: the result has the key `codeMap`, with the file name and the entries: for each one its kind (the name of its line in the list), its text, and its path as its name. The version stays 1 (M-052 D-05). A state is damaged when a `codeMap` has an unknown kind, a path line with no path, or a file name of another form or one that two results share, when it stands beside a vote, groups, a `work`, or a `lead`, or when a result of an `explorer` has none.

## Flow

The rules of the session: `plugin/references/code-map.md` `## Invariants`; of the agent: `plugin/agents/explorer.md`. The contracts:

- The session asks all open major HOW choices of the list in one batch, before the AC tests, as gate-3 questions ([define, build, and uat](define-build-uat.md) `## build`). The explorer compares the ACs with the spec, the initiative decisions, `architecture.md`, its area files, and `constitution.md`, and reports no choice that one of them answers (M-052 D-04). An implementer still reports a choice that the explorer missed. An `unknown` is a question in that batch only when a wrong guess would change what an AC promises. Why: each question stops an unattended build.
- The explorer marks a file on a sensitive path of `constitution.md` with `sensitive path: ` at the start of its text. In a `lean` quick, the session then asks for the rigor `strict` in the same batch ([release and quick](release-and-quick.md) `## quick`), and after the code it compares the changed files with these paths. Why: the session does not open `constitution.md` before the code.
- The brief of the test writer and of each implementer that the session starts for the unit names the file of the code map. No brief of a `review-lead`, a reviewer, a `merger`, a verifier, or a `checker` names it (M-052 D-02). Why: a reviewer that starts from the map looks where the map looks, and misses what the map missed.
- Two explorers in a row with no result: the session explores the code itself, with no blocker, and the `verify` item and the last summary name it: `explorer skipped: no result twice` (M-052 D-06). Why: the work can go on without the user.
- A rerun of a `building` unit uses the saved code map, also when later commits changed the code (M-052 D-07). A new explorer, in a new step, starts only when a commit after the one of the map changed the goal, the scope, the ACs, or the decisions of the spec, and no amendment explains the change. Why: a new WHAT needs other files. An amendment during the build is no new define. The text decides, not the subject of the commit, because no rule fixes that subject. A unit with no map whose AC tests or code are committed already (an older version started it) gets no explorer: the session explores the code itself.
- Workspace mode: the explorer runs in the project root, and reads the client repo only in the safe read form ([workspace mode](workspace.md) `## Agents`). The code map stays in the root.

## What the session reads

Who needs each part, and when the session of `build`, `quick`, and `uat` reads it. Measured on 2027-01-02 in 20 `build` sessions (means, text length divided by 4): all of it stood in the context before the first agent.

| Part | Tokens | Who needs it | When the session reads it |
|---|---|---|---|
| Code and other files | 27,000 | the explorer, the test writer, the implementers | not before the code of the unit is committed; in `uat`, never |
| Area files of `architecture/` | 10,200 | the explorer, the implementers | after the code, the ones whose facts the unit changed |
| `architecture.md`, `glossary.md` | 2,400 | the explorer, the implementers | after the code, when the unit changed a fact of them |
| `testing.md`, `constitution.md` | 4,900 | the agents, and the one who runs verify | `lean`: at verify; `strict`: only for a fact that the unit changed |
| Initiative `plan.md` | 4,800 | the explorer (the decisions), the draft PR (the summary) | before the draft PR, only its `## Summary` |
| `spec.md`, `report.md` | 6,800 | the session | at the start |
| `start.md`, `build-rules.md`, `agents.md` | 8,300 | the session | at the start; in `uat`, the last two only for a fix or a blocker that needs them |
| `review.md` | 3,300 | the review lead | only for a review that the session runs itself |
| `close.md` | 1,900 | the session | before it closes or stops for the user |
| `test-quality.md` | 1,000 | the test writer, the implementers | only when it writes tests itself |
| Agent files | 1,800 | the agents | only the parts on the brief and the return |

- The rows on code and project files hold for a unit with a code map, and the row on code also in `uat`. In `build` and `quick`, the session can open one of these files for a point of the explorer that is not clear, or for a question of the user. In `uat`, it answers such a question from the spec, the user docs, or a run of the app.
- `uat`, except of a `design` milestone: the first message comes without the rules of a fix, unless an open blocker or a stopped fix needs them. For a session check with no recorded run, the session reads only the lines of `build-rules.md` that the check needs (the verify step, the app run, the check through an MCP, and the form of a check that could not run), never the whole file. The session opens no production code, also for a fix.
