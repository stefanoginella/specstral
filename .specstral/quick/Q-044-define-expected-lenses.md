---
id: Q-044
title: name the expected review lenses in define
type: feature
rigor: lean
status: defined
spec_hash: ab28effc59ca9368302cdba515ac2bbc626c2c1e55f0a90ebab88c279c92843d
---

## Spec

The approval question of `/specstral:define` shows the rigor of the milestone, but not what that rigor means for the review: `build` picks the review lenses later, from its diff. So the user approves without knowing which reviews the milestone will get, and a lens that the user asks for has no sure effect, because the review rules let `build` run only the lenses that they name. `define` names the expected lenses before the approval, and `build` follows a lens change that the user made there. An extra lens is one that only some diffs need, such as performance or documentation quality. The quick takes B-336.

### Acceptance criteria

- AC-01: The approval question of `define` names each review lens that the build is expected to run, with a reason for each extra lens, and says that the build adds the lenses that its diff needs (`strict`: also names each lens that is expected to be skipped; `spike`: says that no review runs), when it asks the user to approve a milestone.
- AC-02: `define` saves the change as a `D-##` row in `## Decisions` of `spec.md` and shows that row when it asks for the approval again, when the user asks at the approval question to add or remove an extra lens; a lens that always runs for the type and rigor, and the security lens, stay, and `define` says so.
- AC-03: The review of the build runs each lens that a `D-##` row of the spec adds, does not run an extra lens that such a row removes, and picks every other lens from the diff, when the approved spec has such a row.

## Route

quick

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | The user can add or remove an extra lens at the approval, and only that change goes in the spec, as a `D-##` row | The user's choice: `build` already follows the decisions of the spec, so no new section or field is needed | Only show the lenses; write the full expected list in the spec, which is a guess that `build` could take as final |
| D-02 | The lenses that always run for the type and rigor, and the security lens, cannot be removed | The user's choice: they find the common defects, and a sensitive path always needs the security lens | Let the user remove every lens |
