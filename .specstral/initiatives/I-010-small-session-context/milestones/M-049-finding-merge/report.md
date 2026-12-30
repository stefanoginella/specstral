---
id: M-049
---

## Checklist

- [x] T-01: change the product spec in `.specstral/architecture/` and the glossary for the `merger`, the groups, and the flow
- [ ] T-02: add the form of the groups, their place in the state, and `specstral result add <ID> <step> merger` with its refusals
- [ ] T-03: add the groups to the finding files and to `specstral result list`
- [ ] T-04: write `plugin/agents/merger.md`, shorten the other agent descriptions, and add the agent to the size limits and the prompt lint
- [ ] T-05: write `plugin/references/review-merge.md`, and change `review.md`, `review-results.md`, `review-strict.md`, `review-resume.md`, `result-add.md`, `agents.md`, `verifier.md`, and the `config.yaml` template, with the text cuts
- [ ] T-06: update `testing.md` (the risk row), the hub map of the eval cases, and the user docs that describe the review
- [ ] T-07: run the `merger` once on the findings of the first review of M-048, compare its groups with the ones made by hand, and correct its rules when a group is wrong
- [ ] T-08: run the reached and the core eval cases under the user's cost cap, and the manual check of a `build` on a sample project
- [ ] review
- [ ] verify

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-10 | The contract of the groups is in a new area file, `architecture/finding-groups.md`, and `review-results.md` points to it | `review-results.md` has 16,783 characters, over its cap of 12,000 | The new lines in `review-results.md`, as the plan says |
| D-11 | The main finding is set at the save, and a report that comes back later does not change it | The verifiers and the fix already use its file and number | Choose it again at each change, so that a file could change its content after a vote |
