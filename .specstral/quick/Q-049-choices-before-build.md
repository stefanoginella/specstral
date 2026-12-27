---
id: Q-049
title: major technical choices asked before the build
type: feature
rigor: lean
status: defined
spec_hash: 62cda85e18cc49b516fda58f52469fade713f9ffc2931848f74d03fbf24ef602
---

## Spec

A build can still stop several times for a major technical choice: a new dependency or external service, a change of stored data, or a change of a public interface. The rules to ask these choices early exist, but they have three gaps. `define` runs its interview before the tasks of a `strict` milestone exist, and never checks the tasks after. `define` skips a choice that has only one sensible option, but the build stops for it. `build` looks for choices only in the acceptance criteria, not in the tasks, so each task finds its own. This quick closes the gaps, so the user answers these choices together, before the work that needs them. Takes B-344.

### Acceptance criteria

- AC-01: `define` asks every major technical choice of the milestone that has a real alternative and that the project files do not answer before it asks for the approval, also a choice that only a task of a `strict` plan shows.
- AC-02: The approval question of `define` and `quick` shows each major technical choice that the work needs and that the project files do not answer as a decision, also one with only one sensible option, and the build does not stop for a choice that it showed.
- AC-03: `build` and `quick` ask all major technical choices that are still open in one batch, when they find one: before the first test for all acceptance criteria and tasks, and during the work for all that is not built yet.

## Route

quick

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | A choice with only one sensible option gets no question of its own: it is a decision row that the approval question shows | The user sees it and can object, and the build has its answer | A question for each one, which costs attention and offers no real choice |
| D-02 | A choice that comes up during the work still stops the build, but the session first checks all work that is not built yet and asks everything together | Some choices show only in the code, and one stop is better than one per task | No question after the approval: the session takes the recommended option |
