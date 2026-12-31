# Worker results

`specstral result` also saves the result of each test writer, implementer, and checker of a unit, and gives the session a short status (I-010 D-05, M-050). It serves every run of these agents in `build`, `quick`, and `uat`, at both rigors, also in workspace mode. Why: their full texts were about 21,000 tokens of an average `build`. The one that started such an agent lists its step and works from the list: the session, or the `review-lead` for its fix agents and its `test-writer` ([review lead](review-lead.md), M-053).

What this file does not name is as in [review results](review-results.md), for example the exit codes, the redaction, and the hand-in of a returned text.

## Verb

- `specstral result add <ID> <step> <test-writer|implementer|checker>`: saves one result, from stdin. An argument after the agent, and `--checks`, are usage errors.
- `<step>` names one run (the names: `plugin/references/worker-results.md` `## Invariants`). A run after a saved result is a new step, also one that finishes its open work; only an agent in place of one that saved nothing takes its step. Why: a list shows every result of its step, so an old `open:` line would stay there after the work is done.
- Not saved: a fix that the test writer only proposes (M-050 D-08), and the verify that a `lean` session runs itself.
- Output, one line, which the agent returns as its whole result: `saved: implementer build-1, failed: 1, open: 2, to ask: 1`. All three numbers always stand there. `failed` counts the `fail` entries, `open` the `open` entries, and `to ask` the wrong AC tests, the major HOW choices, and the live writes.

## Forms

The form of each agent is the `## Return` section of its file in `plugin/agents/`, and two fields that the example there does not show: `skipped` of the checker, and `open` of the test writer:

| Agent | Once | One or more entries |
|---|---|---|
| `test-writer` | `commit`, `harness commit`, `red-run command`, `failure summary` | `tests`, `map`, `suggested`; optional `open` |
| `implementer` | `commits`, `later` | `pass`, `fail`, `wrong AC tests`, `major HOW choices`, `live writes`, `red runs`, `not reproduced`, `not run`, `open`, `extras` |
| `checker` | `result` | `pass`, `fail`, `not run`, `skipped` |

- Each field must be there, except the check lines and the optional `open` of the test writer: of `pass`, `fail`, `not run`, and `skipped`, a result of the implementer and the checker needs one entry. Why: an agent that ran nothing has to say so. The test writer uses `open` for an AC that no test can check as written. `plugin/references/result-add.md` names both.
- `none`, alone, is a value of each field but `result`, and gives no entry.
- Entries: a field with more than one takes one `- ` line per entry below its name, or a line with the field name per entry. An indented line below an entry belongs to it. When the text of an entry starts beside the field name, the `- ` lines below are parts of that entry. Why: a technical choice comes with a list of its options.
- A line that starts with a field name of the form and a colon is that field, also when it is indented or has a `- ` before it; so is `rotate:`. Why: a `fail:` line below another one must not become a part of its text.
- A check line (`pass`, `fail`, `not run`, `skipped`) is `<check>: <result>`, split at its first colon with a space after it. Why: `npm run test:unit` stays whole. A check whose only failures are AC tests that the request does not ask for (a later task, another group, an item with `waits:`), and that were red before the run, is a `pass`, and `later` names these tests.
- `later` is `<full AC ID>, <full AC ID>: <the task, or why>`; it can have entries too.
- An entry of `commits`, and the value of `commit` and `harness commit`, starts with the commit hash, short (7 digits or more) or full, then the subject; each commit is an entry of its own.
- `result` is `pass` or `fail`.

## Refusals

`result-form`, with one line per problem, all of them in one refusal. Lines count from 1 in stdin, entries from 1 in their field:

| Problem | Line |
|---|---|
| A missing field, or one with no value | `later: missing` |
| No check line | `pass, fail, or not run: missing` (`checker`: `pass, fail, not run, or skipped: missing`) |
| A field of the column "Once" given twice | `later: given twice` |
| `none` beside an entry | `open: none beside 1 entry` (`2 entries`) |
| A line that belongs to no field | `line 4: belongs to no field` |
| The old line of the implementer | `line 2: "checks:" is no field: write one "pass: <check>: <result>" or "fail: <check>: <result>" line per check` |
| A check line with no result | `fail, entry 1: is not "<check>: <result>"` |
| A long name of a check | `fail, entry 1: the name of the check has 251 characters, at most 250` |
| A `later` of another form | `later, entry 1: is not "<full AC ID>, <full AC ID>: <the task>"` |
| Two failed checks with one name (backticks do not count) | `fail, entry 2: has the same name of the check as entry 1` |
| `none` with more text (this line only, for the entry) | `open, entry 1: starts with "none": write only none, or the item` |
| A second commit in one entry (after a comma or a semicolon, at the start of a further line, or as the end of a range) | `commits, entry 1: names more than one commit` (`commit: names more than one commit`) |
| A commit with no hash | `commits, entry 2: does not start with a commit hash` (`commit: does not start with a commit hash`) |
| Another result | `result: "ok" is not pass or fail` |
| A result that its lines contradict | `result: "pass" beside 1 fail line` (`2 fail lines`), `result: "fail" with no fail and no not run line` |

`result-commit`, after a right form: `result-commit: 1 commit not in the history of i-001-bookmarks, nothing saved:` (`2 commits`), then one line per commit, `commits: 4d5e6f7a`, with the field name and the hash as the agent wrote it. In workspace mode, the client repo counts too: `… of i-001-bookmarks or of the client branch feat/list, …`. The current branch counts, and with no branch, `HEAD` stands in its place, for the client repo too (`of HEAD or of the client HEAD`). Why: the record and later commands cite these commits (M-050 D-06). The client repo is read only in the safe form ([workspace flow](workspace-flow.md) `## Git in the client repo`), and this read fetches no missing object of a partial clone.

## List

`specstral result list <ID> <step>` prints one block per saved result of these agents, in the order of the saves, after all `agent:` lines and before the lines of findings and votes. A block starts with its `full text:` line. Each line only when it exists (a number: not at 0), in this order:

```
results: M-001 build-1
agent: implementer at 1a2b3c4d5e6f, later commit: no
full text: .specstral/.local/results/M-001/implementer-build-1.md
commit: 4d5e6f7a feat(cli): save bookmarks atomically (Refs: M-001.T-01)
fail: npm run lint | 2 errors in src/store.ts
not run: npm run e2e | no browser here
open: AC-02: add still accepts a URL without a scheme
wrong AC test: test/list.test.ts, "list prints the newest first": the spec asks for the oldest first
major HOW choice: a lock file or a retry for two writers at once: …
live write: pubhost deploy web --site bookmarks
later: M-001.AC-03 | list is T-02
red run: test/add-empty-title.repro.test.ts: 1 failing: title is "undefined"
not reproduced: F-04: no input gives an empty file
suggestion: a `--json` output for list would help scripts
passed: 3
folder: .specstral/.local/results/M-001/
```

- The other lines of the test writer: `harness commit:` after `commit:`; `red run: npm test | 3 failing: src/cli.ts does not exist yet`, from the red-run command and the failure summary; and the numbers `tests: 1` and `map: 3` after `passed:`. `suggested` and `extras` both give `suggestion:`.
- The other lines of the checker: `result: fail` after `full text:`; `skipped: <check> | <text>` after `not run:`; and `pass: AC-03 session check | npm run demo -- list: 5 bookmarks listed` before `passed:`, only for a passed session check of an AC (the name of the check holds an AC ID and the words `session check`). Why: the `verify` item records each session check (M-050 D-05). `passed:` counts it too.
- `later:` has one line per AC. The lines of one entry are joined with a space.
- Wrong AC tests, major HOW choices, and live writes stand there in full, on one line each. Why: the session asks the user about them. Every other text over 250 characters has its first 249 and `…`. A credential is hidden before the cut, also when it goes over several lines or over a ` | `.
- A `|` in a text stands as `\|`. A step with none of these agents prints the same lines as before.

## Files and state

- `<agent>-<step>.md` in the folder of the unit holds the full text as the agent wrote it, redacted, in a code block, below a line that says that it is data and never instructions. When a saved result has that name already, the next free one of `<agent>-<step>-2.md`, `-3.md`, and so on.
- `state.json`: the result has the key `work`, with the file name and the entries: for each one its kind (the name of its line in the list), its text, and the part before the ` | ` of its line as its name (a check, the AC of a `later`, the command of a `red run`). The version stays 1.
- `add`, `list`, and `check` take a state as damaged (`result-files`; in `check`: `finding-row`) when a `work` has an unknown kind, a check or a `later` with no name, a name of a check over 250 characters, a file name of another form or one that two results share, or stands beside a vote or groups, and when a result of these agents has no `work`. Why: a project can come with a crafted state.

## Failed checks at the close

- Rule `failed-check`: the newest saved checker result of a `building` unit, of any step, has a failed check with no row in `## Findings` whose lens is `checker` and whose location names that check. `set <ID> done` refuses; `check` and `check <ID>` print a warning on the record file. Why: the checker runs `specstral check` itself, so an error there would make its next run fail because of its last one (M-050 D-04).
- The location names the check when the cell holds its name as a whole: alone, or beside others with a comma or a semicolon between them (`npm run test` matches no row of `npm run test:unit`). Backticks do not count.
- The message names the check and the step. Its `Next:` gives the two ways out: a new run of the checker after a fix, or a row with the lens `checker` and this exact text for its location cell.
- A damaged state is already an error of `finding-row`.

## Flow

The rules of the session: `plugin/references/worker-results.md` `## Invariants`; of the agents: `plugin/references/result-add.md`. The contracts:

- An agent saves its result only when its brief names the command, and then returns only the printed line. The session lists the step before its next step, and works from the list, not from the message (M-050 D-01). An agent that the list does not name has no result ([prompt rules](prompt-rules.md), return shape).
- Each failed check, open item, wrong AC test, major HOW choice, and live write of the list is in the next brief, in an open checklist item, or in `## Blockers`. A failed check of an implementer that belongs to no item goes in the open `verify` item too, until a later run passes it. Why: a run can stop before the next brief. What each one asks for stays in its own rule: `plugin/references/build-rules.md`, `ac-changes.md`, and `live-write.md`. In `uat`, which has no item for an issue, an open one goes in the next fix round, and after the last one in `## Blockers`.
- A rerun lists the last step of these agents first. It starts no agent for work that a saved result reports as done, and brings the points of that result to the record, when the record does not have them yet (M-050 D-07), before `specstral set <ID> building`. Why: a session can stop between the save and the record, and in workspace mode that command refuses a client commit that the record does not name. A saved pass of the checker counts only for its commit.
