---
id: Q-046
title: shorter triage questions
type: feature
rigor: lean
status: defined
spec_hash: 7ea7fb2eb4959ead26d11e0096b97b2ba32313eec0bbcc36cc8326f6676c65cf
---

## Spec

The question rules of `/specstral:triage` cost about 1,000 tokens. They set at most 2 batches of questions, at most 3 web searches per open point, and a special form for a session that cannot ask. A few lines replace them: the triage looks facts up first, asks only what the user alone knows, and names each assumption in the proposal. The special form also forbids a question and a reply line at the end of the proposal, which runs do not follow, so that rule leaves too. Two rules stay as they are: a web search never holds private names or text of the project or the input, and nothing is written without a yes. The quick takes B-338 and B-209.

### Acceptance criteria

- AC-01: The triage asks before its proposal only what the user alone knows and the order needs, in as many batches as that takes, and asks nothing before it, when the roadmap, the input, the project files, or a web search give the rest. (supersedes Q-030.AC-01)
- AC-02: The proposal names each assumption in the reason of the row that it changes, and nothing is written, when a point stays open because the user leaves it open or the session has no way to ask.
- AC-03: The question rules that only the triage loads take at most 500 tokens (about 1,000 before), when the budget check counts them.

## Route

quick

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | With no way to ask, the proposal may end with its question and reply line; it still writes nothing | Runs do not follow the old rule, and a session cannot tell a host with no ask tool from a question written as text (B-209) | Look for a wording that makes every run leave the question out |
| D-02 | No fixed limit on batches or web searches | The user asked for it in B-338; "only what the user alone knows" and "facts first" already keep both low | Keep the limits of 2 batches and 3 searches |
