---
id: Q-046
title: shorter triage questions
type: feature
rigor: lean
status: released
spec_hash: 7ea7fb2eb4959ead26d11e0096b97b2ba32313eec0bbcc36cc8326f6676c65cf
ac_test_commits:
  - 50259030142f3ae9d8ba7b2e153d974cbab2b34d 7ea7fb2eb495
changelog:
  - "Changed: `/specstral:triage` looks facts up first, asks only what you alone know, with no fixed number of questions or web searches, and names each assumption in the proposal."
---

## Spec

The question rules of `/specstral:triage` cost about 1,000 tokens. They set at most 2 batches of questions, at most 3 web searches per open point, and a special form for a session that cannot ask. A few lines replace them: the triage looks facts up first, asks only what the user alone knows, and names each assumption in the proposal. The special form also forbids a question and a reply line at the end of the proposal, which runs do not follow, so that rule leaves too. Two rules stay as they are: a web search never holds private names or text of the project or the input, and nothing is written without a yes. The quick takes B-338 and B-209.

### Acceptance criteria

- AC-01: The triage asks before its proposal only what the user alone knows and the order needs, in as many batches as that takes, and asks nothing before it, when the roadmap, the input, the project files, or a web search give the rest. (supersedes Q-030.AC-01)
- AC-02: The proposal names each assumption in the reason of the row that it changes, and nothing is written, when a point stays open because the user leaves it open or the session has no way to ask.
- AC-03: The question rules that only the triage loads take at most 500 tokens (about 1,000 before), when the budget check counts them.

## Route

quick

## Checklist

- [x] AC-01: asks only what the user alone knows, in as many batches as that takes
- [x] AC-02: each assumption is named in its row's reason, and nothing is written
- [x] AC-03: the question rules take at most 500 tokens
- [x] review: lean, the combined, agent instructions, and documentation quality lenses; 11 findings after dedup, 8 fixed and 3 rejected; one re-review closed every fix and found nothing new
- [x] verify: `npm run check:static` and the full test suite pass at 85bb955 (1,513 tests); CI green on PR #69 at 85bb955; `specstral check Q-046` 0 errors; no `src/` or version change, so no bundle commit; evals $15.35 and the manual check $0.72 of the $20 cap: red $1.50 (q046-red, q046-red2), green $1.55 (q046-green), all 38 reached cases on the final text $12.30 (q046-smoke): 37 at 1.00 (`triage-check` and `triage-input-web-url` prove F-02 and F-07), `triage-merge` 0.92: the judge of `subject-and-body-name-changes` failed a commit message that lists each change (B-297); manual check: `claude -p` running `triage` on a fresh sample in a `mktemp -d` folder with this repo's `plugin/`, with an idea that depends on whether a public app still exports its data: it searched the web with public words only, asked nothing, put the fact with its source and read date in the reason, said to rerun in an interactive session, and left HEAD, branch, and tree unchanged

## AC tests

- 5025903: node --test test/triage-questions-commit.test.ts test/triage-questions-budget.test.ts, and node scripts/eval-suite.ts --out eval-results/q046-red --cap 3 --runs 1 triage-ask triage-left-open triage-open-no-ask → AC-01 red: the text still limits the batches and the web searches; AC-03 red: the rules take about 1,029 tokens; AC-02 green: the old text already names assumptions and writes nothing, so its two new cases guard the behavior ($1.50)

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | Medium | high | no | agent instructions | plugin/references/triage-ask.md:7 | prompt-ambiguity: the duty to put each used fact in the row's reason left; only its form stayed | fixed in 85bb955 (red: no sentence puts a used fact in the reason of its row) |
| F-02 | Medium | medium | no | agent instructions | plugin/references/triage-ask.md:7 | prompt-contradiction: "look a fact up yourself" has no scope, so it can cover the row check that an agent does; also in the spec line | fixed in 85bb955, the spec line in the close commit |
| F-03 | Medium | medium | no | agent instructions | plugin/references/triage-ask.md:9 | prompt-ambiguity: "a new proposal after changes in words asks no new batch" left | rejected: `plugin/skills/triage/SKILL.md` step 5 says "show a new proposal with those changes", and AC-01 allows a question that only the user can answer |
| F-04 | Low | medium | no | agent instructions | plugin/references/triage-ask.md:10 | missing-stop: no line says that a skipped question counts as left open | fixed in 85bb955 |
| F-05 | Low | medium | no | agent instructions | plugin/references/triage-ask.md:9 | prompt-ambiguity: the recommended choice lost its reason | fixed in 85bb955 |
| F-06 | Low | low | no | agent instructions | plugin/references/triage-ask.md:7 | prompt-ambiguity: the ban on an extended search and a `researcher` agent left | rejected: B-338 replaces the search rules with "look facts up first", and `agents.md` does not name the triage as a user of that agent |
| F-07 | Low | medium | no | agent instructions | plugin/references/triage-ask.md:9 | prompt-contradiction: "ask nothing before it" has no exception for the text of an unreadable input | fixed in 85bb955 |
| F-08 | Low | medium | no | agent instructions | plugin/references/triage-ask.md:5 | prompt-ambiguity: no `## Done when`, and the web results rule has no why (also the combined lens) | fixed in 85bb955 |
| F-09 | Medium | medium | no | test quality | evals/triage-ask/case.yaml:34 | missing-ac-test: no case has an open point that a web search settles, and none needs more than one batch | rejected: no run gave a wrong result, and a public fact that the model already knows makes such a case unstable; the manual check at verify covers the web path once |
| F-10 | Low | medium | no | test quality | test/triage-questions-commit.test.ts | deleted-test: the test of two kept rules (a fact's source and date, web results as data) left | fixed in 85bb955 |
| F-11 | Low | medium | no | documentation quality | .specstral/architecture/commands.md:75 | doc-wrong: the text reads as if the question and reply line are required (also the combined lens) | fixed in the close commit |

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | With no way to ask, the proposal may end with its question and reply line; it still writes nothing | Runs do not follow the old rule, and a session cannot tell a host with no ask tool from a question written as text (B-209) | Look for a wording that makes every run leave the question out |
| D-02 | No fixed limit on batches or web searches | The user asked for it in B-338; "only what the user alone knows" and "facts first" already keep both low | Keep the limits of 2 batches and 3 searches |

## Not added

- Keep the triage from starting an agent to read a web page: the manual check saw one such agent, the result was right, and the cost was small

## Learnings

- After a cut of rules, a rule can keep its form and lose its duty: "a fact used has its source" replaced "each used fact goes in the reason", and only the review saw it.
- The eval driver reserves $1 per case under `--cap`, so a cap of $3 starts only 2 cases, although a triage case costs about $0.30.
