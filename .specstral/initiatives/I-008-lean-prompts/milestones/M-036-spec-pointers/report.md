---
id: M-036
---

## Checklist

- [x] AC-01: the writers, routing, and severity tables are one line each with purpose, why, and pointer (`project-files.md` `## Writers`, `release-and-quick.md` `## quick`, `review.md` `## Pipeline`)
- [x] AC-02: no area file shares a run of 20 or more words with a plugin `.md` file, outside the safety texts (word-window count: 4,159 words in 123 runs at the start, 274 words in 10 runs after, all in `secrets.md`, `principles.md` `## Safety`, and `workspace-flow.md` `## Git in the client repo`)
- [x] AC-03: each reworded restatement is a pointer; each contract's why stays (21 area files swept, plus `architecture.md`; the CLI, eval, and baseline contract files kept their text)
- [x] AC-04: each pointer names a plugin file and a section heading that exist (a pointer check over the spec and `AGENTS.md`: 86 pointers, none bad; the one miss is the `plugin/skills/<command>/SKILL.md` placeholder of `eval-reach.md`)
- [x] AC-05: each fact of a removed line is in the pointed plugin file or the spec; no restated line disagreed with its plugin rule, so no disagreement row (the D-04 lint row is B-262)
- [x] AC-06: the safety texts keep each rule (`secrets.md`, `principles.md` `## Safety`, and `workspace-flow.md` `## Git in the client repo` equal to 22bed83)
- [x] AC-07: `AGENTS.md` `## Product` and `architecture.md` `## Product contracts` name pointed plugin files as source of truth
- [ ] review
- [ ] verify

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-06 | The session does the sweep itself, with no `implementer` | `agents/implementer.md` forbids an edit of a `.specstral/` file, and every change of this milestone is there or in `AGENTS.md` (as M-028 T-01 and M-033 T-01 did); B-263 | An `implementer` for the step-6 work (`build-rules.md`): it cannot write the files |
| D-07 | A pointer is `` `plugin/<file>` `## <Section>` ``, with the `# Title` for a file with no `##` section, and the line label (`` (`- Severity`) ``) when the section is long | A reader and the B-262 lint can resolve one form from the repo root; the label finds the rule inside a long `## Invariants` | A Markdown link per pointer: the spec names other files in backticks, and a link adds a path a lint must also check |
| D-08 | A pointed rule loses its whys when the plugin holds them; a why that only the spec held stays, as do the decision and finding IDs of each removed line | D-02: a pointed rule's why lives with the rule, and AC-05 keeps each fact | Keep every why in the spec: a second copy of the plugin text |
