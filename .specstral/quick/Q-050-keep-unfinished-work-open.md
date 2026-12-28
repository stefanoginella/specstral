---
id: Q-050
title: keep unfinished build work open
type: feature
rigor: lean
status: defined
spec_hash: a24d5326035d21b7fcde50c193f42788d1d9d73316c50a890356917f6f7d7262
---

## Spec

`build` and `quick` can treat unfinished work as finished in two places. After an `implementer` run, the session closes every checklist item of that run, also an item that the agent reports as not done, so red work reaches the review as closed (B-314). And after the user answers a question about a weaker acceptance criterion, the code that is still to write can end with no review when the session stops first, because the `review` item is already closed (B-346). Both kinds of work stay open until they are really done, the rest of the work goes on, and the user gets one question about an item that the agents cannot finish. Takes B-314 and B-346.

### Acceptance criteria

- AC-01: `build` and `quick` keep an item open, close the other items of that run, and go on with the next group or task, when an `implementer` returns the item as not delivered and at most 2 more tries do not finish it.
- AC-02: `build` and `quick` ask the user one question about an item that is still open, with the failing check and what was tried, after all other work, and a rerun asks that question again and starts no new tries before the answer, when the tries did not finish the item.
- AC-03: `build` and `quick` open the `review` item again at the user's answer, and close it only after a review of the late code, also in a later session, when the answer to a question about a weaker criterion or an unfinished item leaves code to write.

## Route

quick

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | The question about an unfinished item comes after all other work, the review included, and nothing is pushed while its check fails. | It is the rule for a weaker criterion (Q-047): the user answers once, with the facts, and CI sees only green heads. | Stop and ask at once: the rest of the work waits for the user. |
| D-02 | The 2 more tries come right after the run that left the item open, before the next group or task. | Later work can build on the item. | All tries at the end: a later task builds on red code. |
| D-03 | The question offers: try again with a hint from the user, change the criterion, or leave the item open and end. | Each answer has a clear next step, and no answer closes red work. | Close the item with a blocker for `uat` or `release`: unfinished work then counts as done. |
