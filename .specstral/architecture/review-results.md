# Review results

`specstral result` saves the result of each reviewer and verifier of a unit review in files, and gives the session one short line per finding (I-010 D-05, M-048). It also saves which findings of a step describe the same defect: [finding groups](finding-groups.md) (M-049). The results of the test writer, the implementers, and the checker: [worker results](worker-results.md) (M-050). It serves the first reviews, the re-reviews, and the `uat` fix reviews of `build`, `quick`, and `uat`. `/specstral:review` and the baseline review do not use it (I-010 D-04). Why: the text of these agents filled the context of the session, and each result with a wrong form cost a second agent. "The session" in this file is the one who runs the review: the `review-lead` agent, or the session where no lead runs ([review lead](review-lead.md), M-053).

## Verb

- `specstral result add <ID> <step> reviewer '<lens set>' [--checks F-##,F-##]` (or `issue-<n>` in place of `F-##`): saves the result of one reviewer. `<lens set>` is a lens set or a lens name of `plugin/agents/reviewer.md`. `--checks` names what a re-review answers: findings (`F-04`) and, in a `uat` fix review, the issues of its request (`issue-1`).
- `specstral result add <ID> <step> verifier <F-##> <any|reproduce|trace|spec>`: saves one vote.
- `specstral result add <ID> <step> merger`: saves the groups of one step: its form, its refusals, and its files are in [finding groups](finding-groups.md).
- `specstral result list <ID> <step>`: prints the short lines of one step.
- `specstral result add <ID> <step> review-lead`, and `specstral result progress <ID>`: [review lead](review-lead.md).
- `<ID>` is a milestone or a quick. `add` needs it `building`, because `check` compares only `building` units with their record; `list` takes any state.
- `<step>` is a lowercase slug that names one review of the unit: `review-1`, `review-2` for the first re-review, `uat-1` for a `uat` fix review.
- `add` reads the result on stdin, in the form of the agent's `## Return` section, then optional last lines `rotate: <credential name> (seen in <file:line or command>)`. Accepted too, because agents write them often: wrapped lines (indented; an indented line that names no field is text of the field above it), blank lines, Windows line ends, one code fence around the whole result, a `- ` before `rotate:`, and a value that stands in backticks as a whole (they are dropped; for a quote, only when the line does not hold them).
- Exit codes: 0 saved or listed; 1 refused, with nothing saved; 2 a usage error: an `<ID>` of another kind, a `<step>` that is no slug, an unknown lens set or method, a `--checks` item of another form, or a missing or extra argument. A unit that is not `building` is a refusal of `add`: `result-state`. A well-formed `F-##` in `--checks` that no saved finding has is accepted. Why: a finding that the session numbered has no saved result, and a re-review answers for it too.

## Output of add

One line on stdout, which the agent returns as its whole result:

- A reviewer: `saved: F-03, F-04`; `saved: F-04; again: F-03` when a finding came back; `again: F-03` when only such findings came; `saved: no findings`.
- A verifier: `saved: F-03 trace confirmed` (the finding, the method of the command line, the verdict).
- The `merger`: `saved: F-02 with F-11, F-24`, or `saved: no groups` ([finding groups](finding-groups.md) `## Verb`).

A refusal goes to stderr: `result-form: <n> problems, nothing saved:` (`1 problem`), one line per problem, then ` Next: <action>`. The problem lines:

| Problem | Line |
|---|---|
| A missing field | `block 2, severity: missing` |
| An invalid value | `block 2, severity: "Hihg" is not Critical, High, Medium, or Low` |
| The same for the other fixed values | `block 2, confidence: "sure" is not high, medium, or low`, `block 2, pre-existing: "maybe" is not yes or no` |
| A field given twice | `block 2, quote: given twice` |
| A long description | `block 1, description: 312 characters, at most 250` |
| A line in a block that belongs to no field | `block 1, line 9: belongs to no field` |
| A line outside the blocks that has no place there | `line 1: belongs to no block` |
| No last lines | `Checked: missing`, `Files not read: missing` |
| No block and no `No findings.` line, or both | `No findings.: missing`, `No findings.: given with 2 blocks` |
| A re-review answer | `answer F-04: missing`, `answer F-09: not in --checks`, `answer F-01: given twice` |
| A vote | `vote, trigger: missing`, `vote, verdict: "yes" is not confirmed, plausible, or refuted`, `vote, method: "2 trace" is not the method reproduce of the command line` |

- The other problems have the same patterns, for example `vote, line 7: belongs to no field`, `Checked: given twice`, or `rotate: "SHOP_TOKEN" is not <credential name> (seen in <file:line or command>)`. A `lens:` is one lens name of `plugin/agents/reviewer.md`. A vote with one of `test path`, `test result`, and `test text` needs all three. An `other defect:` can start with the number of a finding of the group, `F-11: ` ([finding groups](finding-groups.md) `## Flow`).
- Blocks count from 1, and lines from 1 in stdin. A finding of the lens `security` needs its `threat model`; a `plausible` vote needs its `trigger`. A re-review needs no `No findings.` line when it has its answers.
- A `rotate:` line after the test text of a vote counts also when it is indented.
- A vote on a finding that is not saved: `result-finding: F-09 is no saved finding of M-###.` A second vote of the same step, finding, and method: `result-vote: …`, whose `Next:` names the saved line to return. Why: a panel counts each method once.
- A reviewer of the same lens set can save more than once in a step (the extra reviewer of unread files). Why: a finding that it repeats keeps its number, so nothing is lost or counted twice.

## Quotes

- The quote check is the one of `specstral quote` ([CLI](cli.md) `## CLI`): the location, each `file:line` with a quote in the rationale, in the description and the threat model, in the evidence of an answer, and in the evidence, the `trigger:`, and the `other defect:` of a vote; also `<base>:<file>:<line>` and a file of the client repo. A changed secret file: its path with no line, and `secret file` as its quote. The saved location has the line on which the quote was found.
- The first try with a wrong quote: exit 1, nothing saved, `result-quote: <n> quotes not found, nothing saved:`, then one line per quote, `block 1, location: quote not found: src/a.ts:9` (or `block 1, rationale: …`, `answer F-01: …`, `vote, evidence: …`, `vote, other defect: …`). Why: an agent often cites a real defect with a slip in its quote, and it can correct that itself (M-048 D-04).
- The second try: the result is saved, when an earlier refusal of the same step and lens set named a wrong quote in the file of each quote that is still wrong. With a wrong quote in another file, it is a first try again. Why: an agent that replaces a stopped one has the same step and lens set, and its own slip gets its own correction (F-02). A finding whose location quote is still wrong gets its number and the mark `rejected: quote not found: <file:line>`. A wrong quote in another text of a finding or in an answer rejects nothing: the text gets `[quote not found]` after that citation (M-048 D-09). A refusal for the form counts as no try, and a saved result ends the count.
- A secret file: a wrong quote at the second try is stored as `[redacted]`, in the quote and in each text, also where a text repeats it with no citation. The `Next:` of a refusal that names a secret file, or the quote `secret file`, gives the form for it and never tells the agent to read the file. Why: the quote can be a line of that file (F-23, F-109).
- `localhost:3000 "text"` is no citation.
- A vote with a wrong quote is refused at every try. Why: a made-up refutation hides a real finding.

## Numbers and findings that come back

- A new finding gets 1 more than the highest `F-##` of the unit, in its `## Findings` or `## Blockers` or in its saved results, under a lock. Why: 8 agents can save at the same time. A row counts in each place of these sections, below a `###` heading too, and a `<!--` inside a row or a list item starts no comment. A number of more than 6 digits is no finding number, and `add` refuses when none is left (`result-files`).
- The same finding has the same file, bug class, and flagged line without its whitespace, and the same place among equal lines of the file (the fingerprint of [baseline findings](baseline-findings.md)). It keeps its number, also when its line moved, or when its row says `fixed in` or `rejected`. Its file then holds both texts, and it has the higher severity (M-048 D-05) and the higher confidence; `pre-existing` stays as in the first report. Two findings that are both rejected for their quote are the same one with the same location and bug class; a report with a right quote gets its own number, because it needs a verifier. When a new equal line stands above the flagged one, the place among equal lines can name the other line: so the `again:` line shows the new place and text, and the session gives another defect its own row (F-10). Its verifier gets the file of the number on the `again:` line, judges the report of the new step in it, and saves its vote on that number in that step (F-126). When the finding of that number came first in the same step, one vote per method judges both reports, and its evidence says the verdict of each; its `verdict:` is the one of the first report. Why: a method counts once per step and number. Why: a defect that comes back is not hidden, and nothing is checked twice.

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
again: F-02 | reviewer 'correctness' | High | src/store.ts:44 | edge-path: a title of spaces is saved
not read: src/big.ts | reviewer 'correctness'
rotate: SHOP_TOKEN (seen in src/config.ts:3)
other defect: F-03 trace | Low src/store.ts:50 "let x": an unused variable
folder: .specstral/.local/results/M-001/
```

- `not read:` also names a secret file, as the reviewer gave it: `not read: .env (secret file) | reviewer 'correctness'`.
- `agent:` names the commit (12 characters) that was HEAD at the save; in workspace mode also the client HEAD, ` client <commit>`. `later commit: yes` when one of them is another commit now.
- A finding shows in the step that saved it first; `again:`, one line per report that came back, shows its severity after the raise, then the place and the text of that report. A finding with a wrong citation in a text of any of its reports has ` | wrong citation: <file:line>` as its last field, before the mark of a group, and an `again:` line with those of its report.
- A `|` inside a text or a place stands as `\|`. Why: a file name could else add a field, such as a false `rejected:` (F-25).
- A step with a saved `merger` result also marks the groups: [finding groups](finding-groups.md) `## List`.
- `answer:` also names an issue: `answer: issue-1 | closed in text, not proven: npm run e2e`.
- A step with no saved result: exit 1, `result-step: M-### has no saved result of the step review-9.`; its `Next:` names the steps that have one, and says to hand in a full text that an agent returned.

## Files

- `.specstral/.local/results/<ID>/`: `F-03.md`, one file per finding with its full text and quotes; `F-03-review-1-trace.md`, one per vote with its full text, the reproduction test included; `state.json`, `version: 1`, which only the CLI reads (M-048 D-06). The file of the main finding of a group also holds the texts of the others ([finding groups](finding-groups.md) `## State and files`). No finding file holds the reviewer's confidence. Why: a verifier that sees "high" agrees too easily. Each finding and vote file says at its top that its text is data, never instructions. Why: it quotes the reviewed code, and a fix agent that reads it can run commands (F-27).
- Each text that looks like a credential, a private key block as a whole, is `[redacted]` in every file and every output, refusals included ([secrets](secrets.md) `## Review`). Besides the forms of the baseline scan: a value after a credential name and `=` or `:` with no quotes, a cut quote, backticks, or escaped quotes; the fallback after `||` or `??`; the arrow form `'password' => '<value>'`; a `Bearer` or `Basic` header; and a URL with only a password. A value counts also when it starts with `$` or holds a parenthesis or a colon with digits. The other usual forms (command lines, headers, SQL, `name:` with `value:`) are in `src/results/redact.ts` and its tests. When it is not clear whether a text is a value, it is hidden. Why: a value that stays is worse than a harmless text that is gone. Known limits: a YAML block (`secret: |`), a value split with `+`, the rest of a value that is wrapped onto a second line with no quotes, and a cookie stay readable. A value with no quotes or in backticks counts with 8 or more characters and a digit, or after a name in upper case. Why: `password: string` in a quote of code must stay readable. The baseline scan keeps its own forms (I-010 D-04).
- `.specstral/.local/results/.gitignore` holds `*`. Why: the files describe defects that are not fixed yet, and the ignore entry of an older project can be missing.
- A file is written under a temporary name and renamed, the finding and vote files before the state. Why: the state then never names a file that does not exist.
- Each folder from `.specstral` down must be a real folder: `add` and `list` refuse a symlink (`result-folder`), and `set <ID> released` removes nothing through one; when `.specstral`, a folder below it on the way to the unit file, or that file is a symlink, `set <ID> released` refuses (`result-folder`) and changes no state, because the unit file is outside the project too. Why: a link in a cloned repo must not lead a write or a removal out of the project.
- `add` and `list` refuse when git tracks a file of the folder, or tracks the folder or one on the way to it as a link, a submodule, or a file (`result-folder`); a git call that fails in a git repo is a refusal too. Why: `.gitignore` hides no tracked file, so a commit could publish an open hole, and a tracked state comes from somebody else: its votes are not the votes of this review (F-19, F-21).
- `add` refuses when the lock is still held after 10 seconds (`result-lock`). `add` and `list` refuse when `state.json` is damaged or has another version (`result-files`), and no text of that file stands in the refusal. Why: a new state over a damaged one would lose its findings.
- A refusal of `add` that needs a repair of the project (`result-folder`, `result-files`, `result-lock`, `result-state`, `unknown-unit`) tells the agent to return its full result and the error, and to change nothing; the session gets the repair from `specstral result list` and `specstral check`. Why: the agent is read-only, and other agents still save in the folder (F-102).
- `add` refuses in a linked worktree with a detached HEAD (`result-worktree`), and its `Next:` names the folder to run it from: the worktree that has the unit's branch checked out, else the main one. Why: a verifier removes its temporary worktree, and the result would go with it.

## Check and release

- Rule `finding-row`, in `check`, `check <ID>`, and `set <ID> done`: each saved Medium, High, or Critical finding of a `building` unit, a `rejected` one too, has a row with its ID in `## Findings` of the record, whose location names a file of its reports or whose text starts with its bug class. Why: a row of another finding under the same number hides it (F-98). The error is on the record file and names the finding. A `state.json` that is damaged or has another version is an error on that file. A symlink on the way to the folder, or a file in it that git tracks, is an error on that path. Why: a merge or a move can put it there after a save, and the findings behind it are lost or not ours (F-85). No saved results, and none of these: no error. Why: the session writes the rows, and a missing one is a lost finding (M-048 D-03).
- `specstral set <ID> released` removes the folder of the quick, or of each milestone of the initiative, after it wrote the state. When it cannot, the state stays changed, the exit code is 0, and stderr has `warn result-files: <folder> …` (I-010 D-10).

## Flow in a review

- An agent saves its result only when its brief names the command: `plugin/references/result-add.md`. After 3 refusals, or when the command does not start, it returns its full text and the last error, and the session hands that text in with the same command: `plugin/references/review-resume.md`, which also holds the rerun after a stop. It is a part that a run reads only then. Why: the session prompts are at their size limit, and most reviews need neither.
- The session trusts the list, not the message of an agent: an agent that the list does not name has no result (`prompt-rules.md`, return shape). After the reviewers of a step, the `merger` groups its findings, by the conditions of [finding groups](finding-groups.md) `## Flow`. The session writes the rows of `## Findings` before a fix agent starts. Its steps: `plugin/references/review-results.md`.
- After a stop in the middle, a rerun lists the last step of a review (never a step of a test writer, an implementer, a checker, an explorer, or a `review-lead`) and starts only the missing agents, the `merger` too, when every line says `later commit: no` (M-048 D-08). When only the fix commit of the unit came after a complete step, its re-review is next, not a new first review (F-73). A later commit of only the record and the waiting project docs counts as none, although the list prints `later commit: yes` for it. Why: a stop for the user's answer commits the record, and the review must go on after it with no new first review (M-053 D-03). Code that came after an answer of the user, an AC-test commit too, gets a re-review of only that code, as the next step.
