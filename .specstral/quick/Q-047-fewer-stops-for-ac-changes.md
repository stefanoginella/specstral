---
id: Q-047
title: fewer stops for changes of acceptance criteria
type: feature
rigor: strict
status: defined
spec_hash: 196403c7b0359a188d50b494ba5d7b2b01b6a92cdba02eb6c9c1cd9ce48bacb5
---

## Spec

After the approval, `build`, `quick`, and `uat` stop for every change of an acceptance criterion or its test, also when the change only corrects a wrong test or makes a criterion stricter. Such a stop costs the user's attention and gives no protection. These commands accept a safe change by themselves and name it later, and they ask only about a change that makes a criterion weaker, after the rest of the work. The lock of the AC tests stays. Takes B-343 and B-216.

### Acceptance criteria

- AC-01: `build`, `quick`, and `uat` make a change of an AC or its test without a question, with an amendment that says so, a new approval, and a new AC-test commit, when it corrects a wrong AC test, makes an AC stricter or clearer, or adds a missing case inside the approved goal and scope; with several options, they take the one they recommend.
- AC-02: `build`, `quick`, and `uat` finish all other work first and leave the item of the AC open, then ask about the change alone, with the AC line and the run evidence, when the change, or a part of it, makes an AC weaker or its effect is unclear.
- AC-03: `build`, `quick`, and `uat` still stop and ask, when the work needs a departure from a spec decision, a major HOW choice that no file answers, a live write, or a change so big that it needs a new `define` or, in a quick, breaks a routing rule.
- AC-04: `uat` makes a small change with no second question, when the user asked for that change.
- AC-05: The last summary of the command and the `release` list name each change that was accepted without a question, with the options not taken, when the unit has one.
- AC-06: The review reports a finding, when a change that was accepted without a question makes an AC weaker.

## Route

quick

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | A change without a question uses the same approval command, and its amendment line says that no question was asked | No new CLI interface; the reviewer and the `release` list show each one | A new CLI option that `specstral check` can verify |
| D-02 | A mixed change is split: the strict part is made, the weak part waits; an unclear change counts as weaker | A wrong guess costs one question, never a lost criterion | The whole change waits |
| D-03 | A missing case can be a new AC, inside the approved goal and scope; a quick stays at 6 ACs or fewer | `routing.md` already stops a quick with more than 6 ACs | A case only extends an approved AC |
| D-04 | The `release` list only names an accepted change, with no choice for it | A choice for each one brings back the questions that this quick removes | Keep, or a backlog row, for each one |
| D-05 | A test fix is safe only when the approved AC text already asks for what the corrected test checks; else it counts as a change of the AC | A test that checks less than its AC is a weaker criterion that no line shows | The session judges each test fix with no rule |
| D-06 | While a weaker change waits and its AC test is red, the branch is not pushed | CI sees only green heads (`plugin/references/build-rules.md` step 9) | Push with red CI |
