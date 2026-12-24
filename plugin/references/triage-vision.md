# Triage vision

The vision rule of `triage`: how the lines of `.specstral/vision.md` (problem, users, outcome) route each input idea and each roadmap row. The session reads this file when the default branch has that file, and reads the vision there, as `roadmap.md` (`git show <default branch>:.specstral/vision.md` when another branch is checked out; triage step 3). An item here is an input idea or a row of `## Next`, `## Later`, or `## Backlog`.

## Goal

Each item's route in the one proposal matches the product that the vision describes, and the reason names the line that decides it. The reader is the user, who answers the proposal. Failure modes to avoid: an item in `## Next` that the vision does not hold yet; a reject that names no vision line; a reject applied before the yes.

## Invariants

- An item fits the vision when every line of the vision stays true and none needs to change: it is routed as before. Why: the vision already holds it, so only the order decides its place.
- An item widens the vision when it needs a new or changed line (a new problem, user group, or outcome) that still holds the old claim while the other lines stay true ("links" becomes "links and code snippets"): it ends in `## Later`, never in `## Next`, as an initiative row with a reason that names the vision change its plan makes. An input idea gets a new `## Later` initiative row; a `## Next` initiative row moves to `## Later`; a `## Later` row stays there, not moved up; a `Quick:` row leaves `## Next`, and a `## Backlog` row joins no `## Next` row: each gets a new `## Later` initiative row that names its backlog rows, unless a `## Later` row names them already (it stays as it is). Why: `plan` writes the vision, so the item waits for the plan that changes it.
- An item goes against the vision when it would make a line false, so the vision would have to drop that line's claim ("in the terminal" for a web page or a phone app): the proposal recommends the reject of that input idea or row, with a reason that names the line it would make false; but a checked `user` or `named` row stays (`triage-check.md` wins). Why: the vision can change, so a misfit is a route signal that the user approves or changes in words, and the named line lets the user check it.
- A row that is not due yet, a waiting row, or a taken row (triage step 4 and the due rule of `triage-merge.md`) stays out of this rule. Why: those rules keep the row as it is.

## Done when

- Each item that widens or goes against the vision has its route and a reason that names the vision line or change in the proposal.
