---
id: Q-032
title: design references, with none
type: feature
rigor: lean
status: released
spec_hash: a0daee371170d673e9682bf34fcb4a235e949ecb95f27cd6b5f6f859e938dde1
ac_test_commits:
  - 0db1a6744f7e071fff354236ca0e39add8517b4e 3a96b533b370
  - fe9ff4cb12397d43006dc032e83ec5cd919f0d5a c15c716bec3d
  - 5aee743ac0a0a4b995b7e9c4f5325a82a03b0ce3 de80dfec461f
  - 1fae46cf7f66153a4eb2189c87e9b2351ae615c5 a0daee371170
changelog:
  - "Changed: the design `define` interview recommends 2-3 reference apps or sites that fit your product, each with why, and takes \"none\"; a reference you take is a `- References:` scope line, no longer a design pin."
---

## Spec

The `define` interview of a first design milestone asks for "references that the user likes" with no help: the user must think of apps or sites alone, and has no clear way to say that they want none. It should recommend 2-3 reference apps or sites that fit the product, each with why, and take "none" as a valid answer; with none, the directions start only from the subject's world, for a more distinct look. Takes B-224.

### Acceptance criteria

- AC-01: The reference question names 2-3 apps or sites that fit the product, each with why it fits, and offers "none" as a choice, when `define` asks for the brief of a first design milestone.
- AC-02: `define` asks no other reference question, the milestone `spec.md` `## Scope` says that there are no references, and the directions are drawn, when the user answers "none" to the reference question.
- AC-03: The milestone `spec.md` `## Scope` names each reference that the user takes, with what the directions take from it, and no design pin names it, when the user takes a reference.

### Amendments

- D-02: The AC-02 and AC-03 eval scaffolds answer the reference question also in a text batch that asks the existing design too (F-05); the ACs do not change.
- D-03: The AC-02 and AC-03 eval scaffolds also know the reference question by its other words ("draw on", "sites", "apps"), and the `two-directions-drawn` grader of the none case also sees directions that a script writes (F-07); the ACs do not change.
- D-04: The AC-01 grader `reference-question-offers-none` also knows the reference question by its other words, as D-03 (F-07); the ACs do not change.

## Route

quick

## Checklist

- [x] AC-01: the reference question recommends 2-3 apps or sites, each with why, and offers none (6fd08d6)
- [x] AC-02: a none answer: no other reference question, `- References: none.`, directions drawn (6fd08d6, eval case `define-design-references-none`)
- [x] AC-03: a taken reference is a `- References:` scope line, and no pin names it (6fd08d6, eval case `define-design`)
- [x] review: lean, `combined`, `agent instructions`, and `documentation quality` (no sensitive path); 6 findings after dedup, all in the quote check: F-01, F-03, F-04, F-06 fixed in fix round 1 (0a1025c), F-02 and the F-04 architecture line by the session (3b35c51), F-05 an AC-test fix (gate 3, D-02, fe9ff4c); re-review 1 closed all six, with no new finding, F-01 and F-05 proven by the eval rerun below
- [x] verify (at 615713d): `npm run check` exit 0, 985 pass; typecheck, bundle (no `src/` change), both `claude plugin validate --strict` runs, prompt lint 0 errors (the 3 old cap warnings: review, setup, triage; `define` stays under its cap), check-evals 217 cases, `specstral check Q-032` 0 errors. Evals $17.73 of the $25 cap (raised from $20 at the D-03 gate), 1 run each: `q032-smoke` 20 reached cases, 18 at 1.00 in the first pass; `define-design-references-none` 0.64 and `define-design` 0.96 from scaffold matches that missed the real question wording (F-07, gate 3, D-03 and D-04), then 1.00 and 1.00 in the rerun; `define-no-yes`, `define-due-rows-redefine`, `define-no-id` held back by the cap, then 1.00 each. Manual check: `claude -p` with `--plugin-dir` on `plugin/`, `/specstral:define` of the design milestone of the `design-planned` sample in a `mktemp -d` folder, twice: with no ask tool, batch 1 asked the brief and the inputs, and named the references for the next batch, after the inputs (F-04); the rerun with letter answers rightly refused letters that no draft held, so the reference question itself was seen only in the eval traces (one multi-select question: Pinboard, Hacker News, Lobsters, each recommended with a why, and None)

## AC tests

- 0db1a67: node --test test/design-references.test.ts → 3 failing: design.md `## Define` has no 2-3 app or site recommendation with why and none (AC-01), no `- References: none.` line or no-repeat rule (AC-02), no `- References: <app or site>: <what>` line, and the pin list still holds "a reference link" (AC-03)
- fe9ff4c: node --test test/design-references.test.ts → green: an approved fix of the eval scaffolds only (D-02); the code is already in 6fd08d6 and 0a1025c
- 5aee743: node --test test/design-references.test.ts → green: an approved fix of the eval scaffolds and the `two-directions-drawn` grader only (D-03); the code is already in 6fd08d6 and 0a1025c
- 1fae46c: node --test test/design-references.test.ts → green: an approved fix of one eval grader only (D-04); the code is already in 6fd08d6 and 0a1025c

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | Medium | high | no | agent instructions | plugin/skills/define/SKILL.md:46 | prompt-contradiction: the design scope lines are "a line only for an input that exists", with no `- References:` line, so a none answer may write no `- References: none.` (also documentation quality, `doc-missing`) | fixed in 0a1025c |
| F-02 | Medium | high | no | documentation quality | .specstral/glossary.md:31 | doc-wrong: the design pin entry still lists "a reference link" | fixed in 3b35c51 |
| F-03 | Medium | high | no | agent instructions | plugin/references/design.md:35 | prompt-ambiguity: the reference question is neither single- nor multi-select; "the recommended one first" allows one reference, and "the references that the user takes" expects several | fixed in 0a1025c |
| F-04 | Medium | high | no | correctness | plugin/references/design.md:35 | edge-path: "the first time only" is undefined for the references, and the architecture has no such limit, so an existing design or a later design milestone may get the question with no directions to use it (also agent instructions, Low) | fixed in 0a1025c, 3b35c51 (the architecture line) |
| F-05 | Medium | high | no | test quality | evals/define-design/scaffold.sh:18 | missing-ac-test: in a text batch, the existing-design entry matches first (`scripts/eval-tools/user/server.ts:106`), so the reference question gets no answer; the same order in `evals/define-design-references-none/scaffold.sh:12` | fixed in fe9ff4c (D-02) |
| F-06 | Low | medium | no | documentation quality | plugin/references/design.md:97 | doc-missing: the `define` Done-when items name no `- References:` line (also agent instructions) | fixed in 0a1025c |
| F-07 | Medium | high | no | checker | evals/define-design-references-none/scaffold.sh:15 | check-failed: q032-smoke `define-design-references-none` 0.64 and `define-design` 0.96: the reference question "Which sites may the directions draw on…" (header "References") misses the scaffold match `(?:referen\|inspir)`, so the scripted user took the first option (Pinboard), not none or Hacker News; `two-directions-drawn` missed directions written by a script | fixed in 5aee743, 1fae46c (D-03, D-04); both cases 1.00 in the rerun |

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | A reference that the user takes, a link included, is a `## Scope` line `- References: <app or site>: <what to take from it>`, a source that a direction may draw on, never copy; "none" is `- References: none.`; the pin list drops "a reference link". | judgment: a pin binds every direction, so 2-3 references as pins would make the directions alike, against "start each direction from a different source" (`plugin/references/design.md`). | A design pin, as a reference link is today: every direction follows each reference. |

## Learnings

- A scripted-user match is checked against the real question words of a recorded trace: the session asked "Which sites may the directions draw on…", with "References" only in the header, and both scaffolds missed it (F-07).
- The eval user answers a text batch with the first entry that applies to the whole text, so a broader entry earlier in the list hides a narrower one (F-05; B-232).
