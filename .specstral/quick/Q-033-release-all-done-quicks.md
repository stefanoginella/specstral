---
id: Q-033
title: release all done quicks
type: feature
rigor: lean
status: defined
spec_hash: 2d793ce59659bf7bf141bc5b357a5d279620e759f18e1ef5e3455c1325231dd5
---

## Spec

Two gaps stop a combined release of all `done` quicks. On a quick branch whose quick is `done`, `specstral status` names only that quick (row 8 comes before row 9 of `cli.md`), so the quick's close ends with `/specstral:release Q-###` while other unmerged quick branches hold a `done` quick too (B-233). And a bare `/specstral:release` whose `Next:` line names several `done` quicks shows the line and stops for a rerun with IDs (M-024 D-03, I-005 D-04); it should go on with that set, and gate 2 is the user's yes for it (B-234).

### Acceptance criteria

- AC-01: `specstral status` on a quick branch whose quick is `done` prints `Next: /specstral:release <IDs>` with that quick and each `done` quick of the other unmerged quick branches, in ID order, when at least one other unmerged quick branch holds a `done` quick (with none, `Next:` stays `/specstral:release <its ID>`).
- AC-02: `/specstral:release` with no ID takes the quicks of the `Next:` line as the set and asks gate 2 for them, when that line names several `done` quicks and resumes no stopped combined release (supersedes M-025.AC-02).
- AC-03: `/specstral:release` with no ID makes no branch, commit, tag, push, or GitHub write, when the user answers no at gate 2 for the set of the `Next:` line.

## Route

quick

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | A bare release with a several-quick `Next:` line takes that line's IDs as the set, runs the set checks, and asks gate 2; the gate-2 yes is the yes for the set, and a no releases nothing. | The user's choice: gate 2 already names each quick of the set, so a second question repeats it. | A set question before gate 2 (with or without a subset choice): one more question per release. |
