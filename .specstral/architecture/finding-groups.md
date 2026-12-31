# Finding groups

The `merger` agent groups the findings of one review step that describe the same defect in other words, and `specstral result` saves the groups (I-010 D-06 and D-09, M-049). It serves the first reviews, the re-reviews, and the `uat` fix reviews of `build`, `quick`, and `uat`, at both rigors, also in workspace mode. Why: `result add` finds only exact repeats ([review results](review-results.md) `## Numbers and findings that come back`), so each reworded copy cost its own verifiers, or the session compared the texts by hand. "The session" in this file is the one who runs the review ([review lead](review-lead.md) `## Who runs the review`).

## Same defect

- One group: the same trigger, the same wrong behavior, and one code change that fixes them all, also in different files (M-049 D-05). The same mistake in several places is no group. When the `merger` is not sure, the findings stay apart. Why: a wrong group can hide a defect, and a missed one only costs a verifier.
- Only findings that the same step saved first (M-049 D-03), and not a finding that is rejected for its quote. Why: a new report never disappears behind a finding that was rejected or fixed before.
- The rules that the agent follows: `plugin/agents/merger.md` `## Invariants`.

## Verb

- `specstral result add <ID> <step> merger`, with the groups on stdin: one line per group, `group: F-02, F-11, F-24`, or the one line `No groups.`, then optional `rotate:` lines as for the other agents. Blank lines, Windows line ends, one code fence around the whole result, and a value in backticks as a whole are accepted too.
- The main finding of a group is the one with the highest severity, and of equal ones the one with the lowest number. It is set at the save and does not change later, also when a report that comes back raises the severity of another finding. Why: its row then has the right severity with no change, and the verifiers of the group have its file.
- Output, one line: `saved: F-02 with F-11, F-24; F-13 with F-65`, or `saved: no groups`. The groups come in the order of the number of their main finding, and the other findings of a group in the order of their numbers.
- Exit codes as for the other agents. An argument after `merger`, and `--checks`, are usage errors.
- Everything else of `add` holds too: the unit is `building`, no temporary worktree, the lock, the redaction, and the refusals that need a repair of the project.

## Refusals

- `result-form: <n> problems, nothing saved:` (`1 problem`), one line per problem, all problems of the input in one refusal, then ` Next: <action>`. Groups count from 1, and lines from 1 in stdin:

| Problem | Line |
|---|---|
| A line of another form | `line 2: is no "group: F-##, F-##" line` |
| A group with fewer than 2 findings | `group 1: names 1 finding, at least 2` |
| A finding twice in one group | `group 1, F-11: given twice` |
| A finding in two groups | `group 2, F-11: is in group 1 too` |
| A number that is no finding of the unit, or one of another step, also one that only came back in this step | `group 1, F-09: is no finding that the step review-1 saved first` |
| A finding rejected for its quote | `group 1, F-12: is rejected for its quote` |
| No group and no `No groups.` line, or both | `No groups.: missing`, `No groups.: given with 2 groups` (`1 group`) |

- A line that starts with `group:` counts as a group, also when its numbers have another form: then it gets the line of the first row and no other. A finding given twice counts once for the number of findings. A line of another form in an input with no group and no `No groups.` gives both problems. `No groups.` twice: `No groups.: given twice`. A number that breaks two rules gets both lines.
- A step that has a saved `merger` result: `result-merger: the step review-1 has saved groups already, and one merger counts.`, whose `Next:` names the saved line to return. It comes alone, also when the input has other problems. Why: the agent has nothing to correct, because its result is there already.
- A step that has a saved vote, and no saved groups: `result-voted: the step review-1 has a saved vote already, and groups would change what it judged.`, alone too, also for `No groups.`. Its `Next:` tells the agent to return its full result and this error. Why: a vote on F-02 would then also count for a finding whose text its verifier never saw.
- A vote whose `other defect:` starts with a number that is no other finding of the group of the voted main finding (an unknown one, one outside the group, or the voted one itself): the problem line `vote, other defect: F-99 is no other finding of a group of F-01` of a `result-form` refusal, before the quote check. The group is the one that the step of the finding saved, also for a vote in a later step; a vote on a finding that is not the main one starts with no number. A number in lower case (`f-11: `) is a wrong form of the field. Why: with a slip in the number, the named finding would stay in the group, and get no verifier of its own.

## State and files

- `state.json`: the result of the agent `merger` has the key `groups`, a list of lists of finding IDs, the main finding first. The version stays 1, and a state without groups stays valid. Why: no released version has written this file before.
- `add` and `list` refuse a state as damaged (`result-files`) when a group names an unknown finding, one of another step, or a rejected one, has fewer than 2 findings, or shares a finding with another group of its step, and when a step has two `merger` results. Why: an ID from the state becomes a file name.
- The file of the main finding (`F-02.md`) also has the line `- group: F-02, F-11, F-24` at its top and, after its own reports, the full text of each other finding under a heading with its number (`# F-11`): its severity, its bug class, and its reports. No confidence stands in it.
- The file of each other finding stays as it is, with only its own text.
- A finding of a group that comes back in a later step gets its new report in its own file, and in the file of the main finding.

## List

`specstral result list <ID> <step>` of a step with a `merger` result:

```
agent: merger at 1a2b3c4d5e6f, later commit: no
finding: F-02 | High | high | correctness | src/store.ts:42 | edge-path: an empty title is saved as "undefined"
finding: F-11 | Medium | high | security | src/store.ts:44 | edge-path: no check of the title | same defect as: F-02
```

- The main finding: the highest confidence of its group, and `pre-existing` only when every finding of the group is. Why: such a finding outside the scope is not fixed, so one wrong mark would hide a defect of the unit.
- Each other finding: its own severity, confidence, and mark, and `same defect as: F-02` as the last field, after a `wrong citation:`. A mark counts only as a field of its own, after ` | `. Why: a description can end with the same words.
- A step with no `merger` result prints the same lines as before.

## Flow

The rules of the session: `plugin/references/review-merge.md` `## Invariants`, a part of `review.md` for a step with 2 or more findings that can be grouped. The contracts:

- One `merger` per step, at the role of the unit (`lean` or `strict`), after every reviewer of the step has ended, also an extra reviewer of unread files, and before the first verifier and the first fix; none when the step saved fewer than 2 findings that are not rejected for their quote (M-049 D-02, D-09). Why: a finding that is saved after the groups is in none of them, and one finding has nothing to be grouped with.
- After the `merger`, the session looks at the list, and not only at the returned line (which lines, and when: `plugin/references/review-merge.md` `## Invariants`). Why: the list is the proof of a save, it holds a credential that the `merger` saw, and it gives the marks of each group.
- The verifiers of the group get the file of the main finding, and the other findings get none. A verifier judges each text, and names one that is another defect than the first text by its number in `other defect:` (the form: `plugin/agents/verifier.md` `## Invariants`). Its verdict is about the other texts: it refutes the group only when its evidence refutes every text that it does not name there. Why: the named text gets its own verifiers, and a real one must not turn a refuted main finding into a fix.
- A finding that a vote names leaves the group, in a panel by one such vote, and gets its own verifiers in the same step, and its own result (M-049 D-06). The marks of the main finding, and the votes that count for it, then come only from the texts that stay. Why: two later steps can still find a wrong group, and a vote can confirm only the text that left.
- `## Findings` keeps a row per finding; the result of each one but the main finding is `the same defect as F-##` (M-049 D-04), and these rows are outside the limit of 5 Low rows. The brief of the fix agent names every finding of the group for one fix, and the re-review answers for each one. A finding of a group that the re-review finds open, or that comes back in a later step, follows the result of the main finding: a fixed one is open again on its own, a rejected one stays rejected.
- With no saved result of the `merger`, the review goes on with every finding on its own, and the `review` item of the record says so at once, so that a rerun knows it; no second `merger` starts (M-049 D-07). Why: nothing is lost without groups, the review only costs more.
- A rerun after a stop uses the saved groups, also when the review goes on in a later step. It starts the `merger` when every reviewer of the step is saved, but no `merger` result, no vote, and no note of a missing `merger` result is there, and no commit came after the saved results. A missing `merger` result makes no step incomplete: which step a rerun goes on in is decided by the reviewers and the verifiers alone ([review results](review-results.md) `## Flow in a review`). Why: else a rerun would start a whole new review in place of the re-review of a fix.
