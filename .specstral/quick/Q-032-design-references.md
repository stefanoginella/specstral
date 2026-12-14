---
id: Q-032
title: design references, with none
type: feature
rigor: lean
status: building
spec_hash: c15c716bec3dbe0c35ef58a6ef9d4de8f5ab5771d2e94f49f9606d69520f0cd7
ac_test_commits:
  - 0db1a6744f7e071fff354236ca0e39add8517b4e 3a96b533b370
  - fe9ff4cb12397d43006dc032e83ec5cd919f0d5a c15c716bec3d
---

## Spec

The `define` interview of a first design milestone asks for "references that the user likes" with no help: the user must think of apps or sites alone, and has no clear way to say that they want none. It should recommend 2-3 reference apps or sites that fit the product, each with why, and take "none" as a valid answer; with none, the directions start only from the subject's world, for a more distinct look. Takes B-224.

### Acceptance criteria

- AC-01: The reference question names 2-3 apps or sites that fit the product, each with why it fits, and offers "none" as a choice, when `define` asks for the brief of a first design milestone.
- AC-02: `define` asks no other reference question, the milestone `spec.md` `## Scope` says that there are no references, and the directions are drawn, when the user answers "none" to the reference question.
- AC-03: The milestone `spec.md` `## Scope` names each reference that the user takes, with what the directions take from it, and no design pin names it, when the user takes a reference.

### Amendments

- D-02: The AC-02 and AC-03 eval scaffolds answer the reference question also in a text batch that asks the existing design too (F-05); the ACs do not change.

## Route

quick

## Checklist

- [x] AC-01: the reference question recommends 2-3 apps or sites, each with why, and offers none (6fd08d6)
- [x] AC-02: a none answer: no other reference question, `- References: none.`, directions drawn (6fd08d6, eval case `define-design-references-none`)
- [x] AC-03: a taken reference is a `- References:` scope line, and no pin names it (6fd08d6, eval case `define-design`)
- [ ] review
- [ ] verify

## AC tests

- 0db1a67: node --test test/design-references.test.ts → 3 failing: design.md `## Define` has no 2-3 app or site recommendation with why and none (AC-01), no `- References: none.` line or no-repeat rule (AC-02), no `- References: <app or site>: <what>` line, and the pin list still holds "a reference link" (AC-03)
- fe9ff4c: node --test test/design-references.test.ts → green: an approved fix of the eval scaffolds only (D-02); the code is already in 6fd08d6 and 0a1025c

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | Medium | high | no | agent instructions | plugin/skills/define/SKILL.md:46 | prompt-contradiction: the design scope lines are "a line only for an input that exists", with no `- References:` line, so a none answer may write no `- References: none.` (also documentation quality, `doc-missing`) | fixed in 0a1025c |
| F-02 | Medium | high | no | documentation quality | .specstral/glossary.md:31 | doc-wrong: the design pin entry still lists "a reference link" | fixed in the next commit |
| F-03 | Medium | high | no | agent instructions | plugin/references/design.md:35 | prompt-ambiguity: the reference question is neither single- nor multi-select; "the recommended one first" allows one reference, and "the references that the user takes" expects several | fixed in 0a1025c |
| F-04 | Medium | high | no | correctness | plugin/references/design.md:35 | edge-path: "the first time only" is undefined for the references, and the architecture has no such limit, so an existing design or a later design milestone may get the question with no directions to use it (also agent instructions, Low) | fixed in 0a1025c, and the architecture line in the next commit |
| F-05 | Medium | high | no | test quality | evals/define-design/scaffold.sh:18 | missing-ac-test: in a text batch, the existing-design entry matches first (`scripts/eval-tools/user/server.ts:106`), so the reference question gets no answer; the same order in `evals/define-design-references-none/scaffold.sh:12` | fixed in fe9ff4c (D-02) |
| F-06 | Low | medium | no | documentation quality | plugin/references/design.md:97 | doc-missing: the `define` Done-when items name no `- References:` line (also agent instructions) | fixed in 0a1025c |

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | A reference that the user takes, a link included, is a `## Scope` line `- References: <app or site>: <what to take from it>`, a source that a direction may draw on, never copy; "none" is `- References: none.`; the pin list drops "a reference link". | judgment: a pin binds every direction, so 2-3 references as pins would make the directions alike, against "start each direction from a different source" (`plugin/references/design.md`). | A design pin, as a reference link is today: every direction follows each reference. |
