---
id: M-053
---

## Checklist

- [x] T-01: check with a small plugin, headless and interactive, that a lead can start 3 agents at the same time in the foreground, what it sees at the depth limit, and whether the eval graders see the calls of the lead
- [x] T-02: change the product spec in `.specstral/architecture/`, with the new area file `review-lead.md`
- [ ] T-03: add the reader of the lead's form and `specstral result add <ID> <step> review-lead`, with the stored form, the file, and the redaction
- [ ] T-04: add the checks of a `complete` and a `stopped` result against the state and the record
- [ ] T-05: add the lines of the lead to `specstral result list`, and the command `specstral result progress`
- [ ] T-06: add the role `review_lead` to the config check, the template, `/specstral:setup`, and the config of this repo
- [ ] T-07: write `plugin/agents/review-lead.md`, and change `result-add.md` and the lines about who starts agents in `agents.md`
- [ ] T-08: make `review.md` and its parts independent of who runs them, with the hand-in and the rerun for the lead
- [ ] T-09: write `plugin/references/review-lead.md`, change `build-rules.md`, `ac-changes.md`, `review-uat.md`, and the `build`, `quick`, and `uat` skills, and set the size limits
- [ ] T-10: update the risk row in `testing.md`, the glossary, the hub map of the eval cases, and the user docs that name the config roles or the review
- [ ] T-11: change the graders of the review cases that look at the agents of the main session, and add the new cases
- [ ] T-12: run the new, the reached, and the core eval cases under the user's cost cap, and prepare the sample project for the interactive check in `uat`
- [ ] review
- [ ] verify

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-14 | All paid Claude runs of this build have a limit of $150: the T-01 check, about 20 cases of this change before the review and again after its fixes, and the core cases once. The other reached cases run before the release | The three milestones before it used $76 to $124, and this change starts more agents per case (the choice of the user) | $90, each case only after the review; $300, every reached case once |
