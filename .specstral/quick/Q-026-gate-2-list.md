---
id: Q-026
title: the gate-2 list
type: feature
rigor: lean
status: defined
spec_hash: 242152fbfdbb032c929d68ec001cb3477c7e3ffa8383a1ceb7d3a14b7fd3eac5
---

## Spec

The gate-2 list of `/specstral:release` asks too much and misses stale roadmap rows. It shows the fixed release steps (the release commit, the pushes, the PR merge, the tag, the GitHub release, the branch delete) as a question of their own, with options, although they are the same in each release and the command itself asks for them: in the v0.16.2 release, the list became five lettered questions, one of them "run these actions". The list keeps those steps on one line with their real values, so the user still sees what the yes covers, and asks one confirmation; only an item with a real choice (a blocker, a live write or deploy, an old backlog row, a client item) has lettered choices. And the roadmap match of `plan` and `quick` removes only the rows that a unit takes at its start, so a row that a unit closes by the way stays (B-118): the list also names each open `## Next`, `## Later`, or `## Backlog` row that the released unit may have closed, for the user to remove or keep, also a taken row that only the other branch holds (Q-010 D-08). Rows of work done outside a command stay out: the `## Next` row "Outside work and clones" (B-014 to B-016) takes them. Source: B-118, the user's input.

### Acceptance criteria

- AC-01: The gate-2 list shows the fixed release steps on one line with their real values and asks one confirmation, with lettered choices only for items that have a choice, when `/specstral:release` asks gate 2.
- AC-02: The gate-2 list names each open `## Next`, `## Later`, or `## Backlog` row that the released unit's record or diff may have closed, with its text, to remove or keep, and the release commit removes each row the user removes, when a release asks gate 2.
- AC-03: A row that the quick's record names as taken but that only the active initiative branch holds is in the gate-2 list, and on remove it leaves that branch at the initiative sync, when a quick is released while an initiative is active.

## Route

quick

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | Two quicks: this one takes the gate-2 steps change and B-118; the CI link and the idle next command (`plan` or `quick`) become one backlog row for a later quick | A quick holds at most 3 ACs and one concern, and each pair shares its files (the user's answer 1A) | One initiative through `/specstral:plan` for all four |
| D-02 | The fixed steps stay in the gate-2 list as one line with their real values, under one confirmation; lettered choices only for items with a choice | It keeps the yes after the user saw what it covers, and drops the noise (the user's answer 2A) | No step line (breaks earlier ACs and their graders); the list as it is, with only a ban on a steps question |
| D-03 | The release picks the rows by meaning, from the unit's record (goal, ACs, changelog entries, findings) and the files that its diff changed | The record says what the unit did, and the diff catches a fix made by the way in `build` or `uat` (the user's answer) | The record only (misses a by-the-way fix); only the rows whose ID the record or the commits name (misses the B-118 case) |
| D-04 | A taken row that only the active initiative branch holds is removed, on the user's remove, by a commit on that branch right after the step-7 sync merge, pushed with it | Step 7 already switches to that branch and pushes it (the user's answer) | Named only in the summary, for the user to remove by hand |
