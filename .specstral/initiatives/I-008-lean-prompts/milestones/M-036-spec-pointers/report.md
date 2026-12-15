---
id: M-036
---

## Checklist

- [x] AC-01: the writers, routing, and severity tables are one line each with purpose, why, and pointer (`project-files.md` `## Writers`, `release-and-quick.md` `## quick`, `review.md` `## Pipeline`)
- [ ] AC-02: no area file shares a run of 20 or more words with a plugin `.md` file, outside the safety texts
- [ ] AC-03: each reworded restatement is a pointer; each contract's why stays
- [ ] AC-04: each pointer names a plugin file and a section heading that exist
- [ ] AC-05: each fact of a removed line is in the pointed plugin file or the spec; disagreements stay, with a backlog row
- [ ] AC-06: the safety texts keep each rule
- [ ] AC-07: `AGENTS.md` `## Product` and `architecture.md` `## Product contracts` name pointed plugin files as source of truth
- [ ] review
- [ ] verify

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-06 | The session does the sweep itself, with no `implementer` | `agents/implementer.md` forbids an edit of a `.specstral/` file, and every change of this milestone is there or in `AGENTS.md` (as M-028 T-01 and M-033 T-01 did) | An `implementer` for the step-6 work (`build-rules.md`): it cannot write the files |
