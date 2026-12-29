# Review results

`specstral result` saves the result of each reviewer and verifier of a unit review in files, and gives the session one short line per finding (I-010 D-05, M-048). It serves the first reviews, the re-reviews, and the `uat` fix reviews of `build`, `quick`, and `uat`. `/specstral:review` and the baseline review do not use it (I-010 D-04). Why: the text of these agents filled the context of the session, and each result with a wrong form cost a second agent.

## Verb

- `specstral result add <ID> <step> reviewer '<lens set>' [--checks F-##,F-##]`: saves the result of one reviewer. `<lens set>` is a lens set or a lens name of `plugin/agents/reviewer.md`. `--checks` names the findings that a re-review answers.
- `specstral result add <ID> <step> verifier <F-##> <any|reproduce|trace|spec>`: saves one vote.
- `specstral result list <ID> <step>`: prints the short lines of one step.
- `<ID>` is a milestone or a quick. `add` needs it `building`, because `check` compares only `building` units with their record; `list` takes any state.
- `<step>` is a lowercase slug that names one review of the unit: `review-1`, `review-2` for the first re-review, `uat-1` for a `uat` fix review.
- `add` reads the result on stdin, in the form of the agent's `## Return` section, then optional last lines `rotate: <credential name> (seen in <file:line or command>)`. Wrapped lines (indented) and Windows line ends are accepted.
- Exit codes: 0 saved or listed; 1 refused, with nothing saved; 2 a usage error.

## Output of add

One line on stdout, which the agent returns as its whole result:

- A reviewer: `saved: F-03, F-04`; `saved: F-04; again: F-03` when a finding came back; `again: F-03` when only such findings came; `saved: no findings`.
- A verifier: `saved: F-03 trace confirmed` (the finding, the method of the command line, the verdict).

A refusal goes to stderr: `result-form: <n> problems, nothing saved:`, one line per problem, then ` Next: <action>`. The problem lines:

| Problem | Line |
|---|---|
| A missing field | `block 2, severity: missing` |
| An invalid value | `block 2, severity: "Hihg" is not Critical, High, Medium, or Low` |
| A field given twice | `block 2, quote: given twice` |
| A long description | `block 1, description: 312 characters, at most 250` |
| A line in a block that belongs to no field | `block 1, line 9: belongs to no field` |
| A line outside the blocks that has no place there | `line 1: belongs to no block` |
| No last lines | `Checked: missing`, `Files not read: missing` |
| No block and no `No findings.` line, or both | `No findings.: missing`, `No findings.: given with 2 blocks` |
| A re-review answer | `answer F-04: missing`, `answer F-09: not in --checks`, `answer F-01: given twice` |
| A vote | `vote, trigger: missing`, `vote, verdict: "yes" is not confirmed, plausible, or refuted`, `vote, method: "2 trace" is not the method reproduce of the command line` |

- Blocks count from 1, and lines from 1 in stdin. A finding of the lens `security` needs its `threat model`; a `plausible` vote needs its `trigger`. A re-review needs no `No findings.` line when it has its answers.
- A vote on a finding that is not saved: `result-finding: F-09 is no saved finding of M-###.` A second vote of the same step, finding, and method: `result-vote: …`, whose `Next:` names the saved line to return. Why: a panel counts each method once.
- A reviewer of the same lens set can save more than once in a step (the extra reviewer of unread files). Why: a finding that it repeats keeps its number, so nothing is lost or counted twice.

## Quotes

- The quote check is the one of `specstral quote` ([CLI](cli.md) `## CLI`): the location, each `file:line` with a quote in the rationale, in the evidence of an answer, and in the evidence and the `other defect:` of a vote; also `<base>:<file>:<line>` and a file of the client repo. A changed secret file: its path with no line, and `secret file` as its quote. The saved location has the line on which the quote was found.
- The first try with a wrong quote: exit 1, nothing saved, `result-quote: <n> quotes not found, nothing saved:`, then one line per quote, `block 1, location: quote not found: src/a.ts:9` (or `block 1, rationale: …`, `answer F-01: …`, `vote, evidence: …`, `vote, other defect: …`). Why: an agent often cites a real defect with a slip in its quote, and it can correct that itself (M-048 D-04).
- The second try of the same agent (step and lens set): the result is saved. A finding whose location quote is still wrong gets its number and the mark `rejected: quote not found: <file:line>`. A wrong quote in a rationale or an answer rejects nothing: the text gets `[quote not found]` after that citation (M-048 D-09). A refusal for the form counts as no try, and a saved result ends the count.
- A vote with a wrong quote is refused at every try. Why: a made-up refutation hides a real finding.

## Numbers and findings that come back

- A new finding gets 1 more than the highest `F-##` of the unit, in its `## Findings` or `## Blockers` or in its saved results, under a lock. Why: 8 agents can save at the same time.
- The same finding has the same file, bug class, and flagged line without its whitespace, and the same place among equal lines of the file (the fingerprint of [baseline findings](baseline-findings.md)). It keeps its number, also when its line moved, or when its row says `fixed in` or `rejected`. Its file then holds both texts, and it has the higher severity (M-048 D-05). Why: a defect that comes back is not hidden, and nothing is checked twice.

## Output of list

The lines, in this order; each kind only when it exists, in the order in which it was saved:

```
results: M-001 review-1
agent: reviewer 'correctness' at 1a2b3c4d5e6f, later commit: no
agent: verifier F-03 trace at 1a2b3c4d5e6f, later commit: no
finding: F-03 | Medium | high | correctness | src/store.ts:42 | edge-path: an empty title is saved as "undefined"
finding: F-04 | High | low | pre-existing | security | src/serve.ts:18 | injection: a path with ../ reads any file | rejected: quote not found: src/serve.ts:18
vote: F-03 | trace | confirmed | Medium
vote: F-03 | reproduce | confirmed | Medium | test: red
answer: F-01 | closed: npm test passed after the fix
again: F-02 | reviewer 'correctness' | High
not read: src/big.ts | reviewer 'correctness'
rotate: SHOP_TOKEN (seen in src/config.ts:3)
other defect: F-03 trace | Low src/store.ts:50 "let x": an unused variable
folder: .specstral/.local/results/M-001/
```

- `agent:` names the commit (12 characters) that was HEAD at the save; in workspace mode also the client HEAD, ` client <commit>`. `later commit: yes` when one of them is another commit now.
- A finding shows in the step that saved it first; `again:` shows its severity after the raise. A finding with a wrong citation in its rationale ends with ` | wrong citation: <file:line>`.
- A step with no saved result: exit 1, `result-step: M-### has no saved result of the step review-9.`; its `Next:` names the steps that have one.

## Files

- `.specstral/.local/results/<ID>/`: `F-03.md`, one file per finding with its full text and quotes; `F-03-review-1-trace.md`, one per vote with its full text, the reproduction test included; `state.json`, `version: 1`, which only the CLI reads (M-048 D-06). No finding file holds the reviewer's confidence. Why: a verifier that sees "high" agrees too easily.
- Each text that looks like a credential, a private key block as a whole, is `[redacted]` in every file and every output, refusals included ([secrets](secrets.md) `## Review`).
- `.specstral/.local/results/.gitignore` holds `*`. Why: the files describe defects that are not fixed yet, and the ignore entry of an older project can be missing.
- A file is written under a temporary name and renamed, the finding and vote files before the state. Why: the state then never names a file that does not exist.
- Each folder from `.specstral` down must be a real folder: `add` refuses a symlink (`result-folder`), and `set <ID> released` removes nothing through one. Why: a link in a cloned repo must not lead a write or a removal out of the project.
- `add` refuses in a linked worktree with a detached HEAD (`result-worktree`), and its `Next:` names the folder to run it from: the worktree that has the unit's branch checked out, else the main one. Why: a verifier removes its temporary worktree, and the result would go with it.

## Check and release

- Rule `finding-row`, in `check`, `check <ID>`, and `set <ID> done`: each saved Medium, High, or Critical finding of a `building` unit, a `rejected` one too, has a row with its ID in `## Findings` of the record. The error is on the record file and names the finding. A `state.json` that is damaged or has another version is an error on that file. No saved results: no error. Why: the session writes the rows, and a missing one is a lost finding (M-048 D-03).
- `specstral set <ID> released` removes the folder of the quick, or of each milestone of the initiative, after it wrote the state. When it cannot, the state stays changed, the exit code is 0, and stderr has `warn result-files: <folder> …` (I-010 D-10).

## Flow in a review

- An agent saves its result only when its brief names the command: `plugin/references/result-add.md`. After 3 refusals, or when the command does not start, it returns its full text and the last error, and the session hands that text in with the same command.
- The session trusts the list, not the message of an agent: an agent that the list does not name has no result (`prompt-rules.md`, return shape). It writes the rows of `## Findings` before a fix agent starts. Its steps: `plugin/references/review-results.md`.
- After a stop in the middle, a rerun lists the step and starts only the missing agents, when every line says `later commit: no` (M-048 D-08).
