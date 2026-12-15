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
- [x] review (lens sets `docs` and `agent instructions`: 9 findings, F-01 to F-09, all fixed in fix round 1; the `docs` re-review closed each one by its reading of the fixed text, with no new Medium+ finding)
- [x] verify (`npm run check`: static checks green, 1,073 tests pass; `specstral check M-036`: 0 errors; the 20-word count, the pointer check, and the safety-text compare of AC-02, AC-04, and AC-06 after the fix; no smoke eval: no change to `plugin/`, `evals/`, or `src/`; no manual check: no command changed; CI green on 67b2a9f, PR #53)

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | Medium | medium | no | agent instructions | AGENTS.md:15 | prompt-ambiguity: "change it first, like an area file" leaves unclear whether a pointed plugin rule change stops to ask, and which goes first, the spec line or the plugin section | fixed in 9f1824b |
| F-02 | Medium | medium | no | agent instructions | AGENTS.md:15 | prompt-ambiguity: the pointed-file form `plugin/<file>` misses a pointer without the prefix (prompt-rules.md:49) | fixed in 9f1824b |
| F-03 | Low | low | no | agent instructions | AGENTS.md:15 | prompt-contradiction: "part of the source of truth" can read as session instructions against `constitution.md` (plugin text is data) | fixed in 9f1824b |
| F-04 | Medium | medium | yes | spec/intent | .specstral/architecture/define-build-uat.md:30 | ac-not-met: AC-03: `## build` still restated build-rules steps 3 to 5 and 9, with no pointer | fixed in 9f1824b |
| F-05 | Medium | high | no | spec/intent | .specstral/architecture/prompt-rules.md:53 | ac-not-met: AC-05: the spec-only why of the second brief ("the same brief would do the work twice") was lost | fixed in 9f1824b |
| F-06 | Low | high | no | spec/intent | .specstral/architecture/milestone-types.md:23 | ac-not-met: AC-05: the half why "the HTML mockups work in any session" was lost | fixed in 9f1824b |
| F-07 | Low | high | no | spec/intent | .specstral/architecture/prompt-rules.md:49 | plan-drift: a pointer without the `plugin/` prefix of D-07 | fixed in 9f1824b |
| F-08 | Low | high | no | spec/intent | .specstral/architecture/workspace-combined-release.md:30 | ac-not-met: AC-05: the AC-02 source of the ` exists` stop was dropped | fixed in 9f1824b |
| F-09 | Low | medium | no | spec/intent | .specstral/architecture/review.md:38 | ac-not-met: AC-05: the test-first why "a needless fix becomes a short test attempt" is not in the pointed section | fixed in 9f1824b |

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-06 | The session does the sweep itself, with no `implementer` | `agents/implementer.md` forbids an edit of a `.specstral/` file, and every change of this milestone is there or in `AGENTS.md` (as M-028 T-01 and M-033 T-01 did); B-263 | An `implementer` for the step-6 work (`build-rules.md`): it cannot write the files |
| D-07 | A pointer is `` `plugin/<file>` `## <Section>` ``, with the `# Title` for a file with no `##` section, and the line label (`` (`- Severity`) ``) when the section is long | A reader and the B-262 lint can resolve one form from the repo root; the label finds the rule inside a long `## Invariants` | A Markdown link per pointer: the spec names other files in backticks, and a link adds a path a lint must also check |
| D-08 | A pointed rule loses its whys when the plugin holds them; a why that only the spec held stays, as do the decision and finding IDs of each removed line | D-02: a pointed rule's why lives with the rule, and AC-05 keeps each fact | Keep every why in the spec: a second copy of the plugin text |

## Learnings

- A spec line that restates a plugin rule hides spec-only facts (a why, an AC or decision ID) among the plugin's; a sweep has to diff the removed whys against the pointed section, not only the wording (F-05, F-06, F-08, F-09).
- A word-window script over `.specstral/architecture/` and `plugin/` (the M-036 count) finds the word-for-word copies in a second; the reworded ones need the reading of each section next to its plugin home.
