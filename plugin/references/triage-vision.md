# Triage vision

The vision rule of `triage`: how the lines of `.specstral/vision.md` (problem, users, outcome) route each input idea and each roadmap row. The session reads this file when the project has that file, and reads the vision on the default branch, as `roadmap.md` (triage step 3). An item here is an input idea or a row of `## Next`, `## Later`, or `## Backlog`.

## Goal

Each item's route in the one proposal matches the product that the vision describes, and the reason names the line that decides it. The reader is the user, who answers the proposal. Failure modes to avoid: an item kept in `## Next` that the vision does not hold yet; a reject that names no vision line; a reject applied before the yes.

## Invariants

- An item fits the vision when every line of the vision stays true and none needs to change: it is routed as before.
- An item widens the vision when it needs a new or changed line (a new problem, user group, or outcome) while the other lines stay true: an input idea gets an initiative row in `## Later`, and a `## Next` row moves to `## Later` as an initiative row, each with a reason that names the vision change its plan makes. Why: `plan` writes the vision, so the item waits for the plan that changes it.
- An item goes against the vision when it would make a line false: the proposal recommends the reject of that input idea or row, with a reason that names the line it would make false. Why: the vision can change, so a misfit is a route signal that the user approves or changes in words, and the named line lets the user check it.
- A due, waiting, or taken row (triage step 4 and the due rule) stays out of this rule. Why: those rules keep the row as it is.

## Done when

- Each item that widens or goes against the vision has its route and a reason that names the vision line or change in the proposal.
