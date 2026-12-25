# Define variants

The `define` rules of a `strict` milestone and of a milestone whose type is not `feature`: the session reads this file for such a milestone, before the first write of `spec.md` or `plan.md`. `<plugin root>` is the folder that holds this `references/` folder.

## Goal

A `spec.md` whose ACs name the check that proves each one when the type has no AC tests, and for `strict`, a `plan.md` that the test writer and the implementers build from. The readers are the user, who approves both at gate 1, and the `build` session. Failure modes to avoid: a `guard`, `docs`, `spike`, or `design` AC with no check that `build` can run or read; a value in a `design` AC; a `strict` milestone with no `plan.md`, or a `lean` one that keeps a stale one.

## Invariants

- The AC line of a type other than `feature`, in `spec.md` `## Acceptance criteria`. By type (the `type:` line): `guard`: each AC names the tool check that proves it, for example `Check: npm run lint`; `docs`: each AC names the doc and what a reader finds in it; `spike`: each AC is one question that the research file answers, `- AC-01: The research file answers <question>.`; `design`: each AC names a screen or state that the design shows, `- AC-01: The design shows <screen or state>, when <condition>.`, with widths and states in words (phone width, dark mode), never a value; a value the user gives is a pin. Why: these types have no AC tests, so the AC names its check (`build` reads it), and a value lives in the token file.
- `strict`: also write `plan.md` next to `spec.md`, from the template (`<plugin root>/templates/milestone-plan.md`): `## Approach` (the shape of the solution and the reason for each choice a reader could question; for a major HOW choice, a pointer to its `D-##` row, not a copy), `## Tasks` (`- T-01: <task>`, in build order; one task is one implementer run that ends with green checks, except the AC tests of later tasks; about 15 tasks at most, and gate 1 shows a larger plan with a split, as for the ACs), and `## Test design` (per AC: the test level, the cases, the edge cases, and the risks it protects, by `<plugin root>/references/test-quality.md`). Remove the template comments. A re-define to `lean` deletes `plan.md`. Why: the test writer and the implementers build from it, and a stale plan misleads them.
- The expected review lenses of gate 1. `strict`: also each lens that you expect to be skipped; add `<plugin root>/references/review-strict.md` to the files of the lens-rules command. `design`, `docs`, or `guard`: add `<plugin root>/references/build-types.md` to them. `spike`: only that no review runs, without that command. Why: the rigor and the type set the lenses.

## Done when

- Each AC of a `guard`, `docs`, `spike`, or `design` milestone names its check, its doc, its question, or its screen or state; a `strict` milestone has a `plan.md` with `## Approach`, `## Tasks`, and `## Test design`, and a re-define to `lean` deleted it.
