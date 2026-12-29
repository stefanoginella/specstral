---
id: M-048
---

## Checklist

- [x] T-01: change the product spec in `.specstral/architecture/` for the new flow, the verb, the stored form, and the check rule
- [ ] T-02: add the reader of the two result forms, which names each problem with its block and its field or line
- [ ] T-03: add the state and the files: folders with no symlink, the lock, the atomic write, the `.gitignore`, the redaction, and the numbers
- [ ] T-04: add `specstral result add` for reviewers, with the quote check, the second try, and the findings that come back
- [ ] T-05: add `specstral result add` for verifiers and for the answers of a re-review
- [ ] T-06: add `specstral result list`
- [ ] T-07: add the check rule `finding-row`, the refusal of `set done`, and the removal at `released`
- [ ] T-08: write the two new references, change `review.md`, `review-strict.md`, `review-uat.md`, `review-adhoc.md`, `agents.md`, and `build-rules.md`, and set the size limits
- [ ] T-09: change `reviewer.md` and `verifier.md`, with the text cut in `reviewer.md`
- [ ] T-10: update `testing.md` (the risk row), the hub map of the eval cases, and the docs that name the old way
- [ ] T-11: run the reached and the core eval cases under the user's cost cap, and the manual check of a `build` on a sample project
- [ ] review
- [ ] verify

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-10 | The output, the refusal lines, and the files of `specstral result` are fixed in the new `architecture/review-results.md`, before the AC tests | The tests and the code need one exact contract, and `cli.md` is far over its size cap | Put the detail in `cli.md`; let the tests set the format |
| D-11 | A second result of the same reviewer in a step is saved too, and a second vote of the same method is refused | The extra reviewer of unread files has the same lens set, and repeated findings keep their numbers; a panel counts each method once | Refuse both, or replace the first one |
