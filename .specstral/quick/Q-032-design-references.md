---
id: Q-032
title: design references, with none
type: feature
rigor: lean
status: defined
spec_hash: 3a96b533b37054f0aceabbf47c3542a563fbec08979cc64ed2cfda0edd92256b
---

## Spec

The `define` interview of a first design milestone asks for "references that the user likes" with no help: the user must think of apps or sites alone, and has no clear way to say that they want none. It should recommend 2-3 reference apps or sites that fit the product, each with why, and take "none" as a valid answer; with none, the directions start only from the subject's world, for a more distinct look. Takes B-224.

### Acceptance criteria

- AC-01: The reference question names 2-3 apps or sites that fit the product, each with why it fits, and offers "none" as a choice, when `define` asks for the brief of a first design milestone.
- AC-02: `define` asks no other reference question, the milestone `spec.md` `## Scope` says that there are no references, and the directions are drawn, when the user answers "none" to the reference question.
- AC-03: The milestone `spec.md` `## Scope` names each reference that the user takes, with what the directions take from it, and no design pin names it, when the user takes a reference.

## Route

quick

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | A reference that the user takes, a link included, is a `## Scope` line `- References: <app or site>: <what to take from it>`, a source that a direction may draw on, never copy; "none" is `- References: none.`; the pin list drops "a reference link". | judgment: a pin binds every direction, so 2-3 references as pins would make the directions alike, against "start each direction from a different source" (`plugin/references/design.md`). | A design pin, as a reference link is today: every direction follows each reference. |
