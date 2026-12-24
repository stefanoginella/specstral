# Triage merge

The merge rules of `triage`: two or more related backlog rows folded into one, as the one proposal shows it and the yes applies it. And its due rows. The steps named here are the steps of the triage skill's order.

## Goal

One home per idea: the related rows become one backlog row that keeps what the user recorded, and no other row points at a row that is gone. The readers are the user, who answers the proposal, and the later commands that take the rows. Failure modes to avoid: a merged text that the proposal did not show; a lost `Source:`, due field, or added date; a `## Next` or `## Later` row that names a removed `B-###`, or the kept one twice; a merge that changes a row that the active initiative holds or took.

## Invariants

- A merge folds two or more related backlog rows of one change, none a duplicate of another (a duplicate is a reject), into the row with the lowest ID. The proposal shows the merged text, the kept row, and each row that leaves (`## Output` of the skill: `Merge (keep B-001, remove B-009): B-001: <merged text>`), and for a checked row that is partly done, or whose condition has passed, the change and its proof (`triage-check.md`). Why: the user approves the text as shown, and the lowest ID is the oldest record of the idea.
- On the yes, the kept backlog row holds the merged text, and its ID, due group, and added group stay; each ` Source: <ref>.` of the merged rows stays in the merged text, then the kept row's ` Checked:` date (today when this run checked that row; none when it has none), before the due and added groups. Each other merged row leaves `## Backlog`. Why: the due field and the date keep what the user recorded, a source is the link back to its issue or file, and each checked row that stays holds its date.
- Each `## Next` or `## Later` row that named a removed `B-###` names the kept ID instead, once, never twice. A `B-### to B-###` range that holds a removed ID splits around it by the range-split rule of `<plugin root>/references/roadmap-match.md`, and the row names the kept ID once. Why: a stale ID would point at a row that is gone, and a doubled ID reads as two rows.
- Only rows with the same due field merge, or rows with none: a row with a due field and a row with another due field, or with none, are no merge, and the proposal keeps both. Why: a due field records where the user meant the row to go, and only the user moves it.
- A row that is not due yet, or that only the active initiative branch holds or that it took (triage step 4), is never merged; no merge removes an ID that a taken `## Next` or `## Later` row names, as that row stays as it is on the default branch. Why: the due row waits for its point, and an edit of a taken row would conflict at the initiative's merge or bring the row back.
- A backlog row with a due field (`<plugin root>/references/roadmap-match.md`) is in no proposed row and not in the reject list until its due point comes: its date is today or earlier, by the local date, or its milestone's `spec.md` says `status: done` (read on the branch that holds it). Then it is a row like any other, and it keeps its due field. A `## Next` row that already names a not-due row: the proposed row drops that ID (a `Quick:` row with no ID left leaves), its reason says that the row waits for its due point, and the backlog row stays. Why: the due field records where the user meant the row to go, and only the user moves it, at the `plan` or `define` it waits for.

## Done when

- Each merge was shown with its merged text, its kept row, and each row that leaves; after the yes, the kept row holds the merged text with each source, its due and added groups, and no `## Next` or `## Later` row names a removed ID or the kept one twice.
