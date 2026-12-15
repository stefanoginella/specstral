# Unit types

The rules of the `guard`, `docs`, `design`, and `spike` unit types, on top of `<plugin root>/references/review.md`: the session of such a unit reads it with that core, before the step that needs it; `<plugin root>` is the folder that holds this `references/` folder.

## Invariants

- Lenses of a unit type (a contract), by the review pipeline of `<plugin root>/references/review.md`:
  - A `design` milestone: only the `spec/intent` and `UI/a11y` lenses. `lean`: 1 `reviewer` with the lens set `design`; `strict`: 1 `reviewer` per lens, with verifiers. Its re-reviews and `uat` fix reviews: 1 `reviewer` with the lens set `design`. Why: mockups and a token file give the other lenses nothing to check.
  - A `docs` unit (milestone or quick): only the `spec/intent` and `documentation quality` lenses, also when the diff touches a sensitive path. `lean`: 1 `reviewer` with the lens set `docs`, plus the `agent instructions` reviewer of `<plugin root>/references/review.md`; `strict`: 1 `reviewer` per lens, with verifiers. Its re-reviews: 1 `reviewer` with the lens set `docs`. Why: the set `combined` has no documentation quality, and docs give correctness, simplicity, and test quality nothing to check.
  - A `guard` unit (milestone or quick): `lean`: 1 `reviewer` with the lens set `guard` (`combined` without `test quality`), plus the `security` reviewer when the diff touches a sensitive path; `strict`: the core lenses without `test quality`, plus each lens whose trigger the diff meets. Its re-reviews: 1 `reviewer` with the lens set `guard`. Why: a guard unit has no tests to check.
