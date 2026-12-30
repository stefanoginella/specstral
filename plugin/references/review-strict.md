# Review: strict

The lenses, the skipped lenses, and the verifiers and panels of a `strict` review, on top of the pipeline of `<plugin root>/references/review.md`: the session of a `strict` unit, or of a `review` run at `strict`, reads it with that core, before the review; `<plugin root>` is the folder that holds this `references/` folder.

## Invariants

- Lenses (a contract), `strict`: 1 `reviewer` per lens, with the lens name as its set. Always the core lenses: `spec/intent`, `correctness`, `security`, `simplicity`, `test quality`. Also each lens whose trigger the diff or the spec meets, by the lens triggers of `<plugin root>/references/review.md`.
  - `strict`: each skipped lens goes in the `review` checklist item with a one-line reason, when you close it: `- [x] review (skipped: performance: no per-item or I/O loop; UI/a11y: no UI)`. A `guard` unit lists `test quality: guard unit, no tests`.
  Why: core lenses catch the common defects, a lens without a trigger costs a context for nothing.
- Verifiers (a contract), `strict`: 1 `verifier` per Medium finding, with the method "any". A panel of 3 per High or Critical finding, one per method: 1 reproduce, 2 trace, 3 spec and constitution. A group of findings gets those of its main finding (`review-merge.md`). Why: three methods fail in different ways.
