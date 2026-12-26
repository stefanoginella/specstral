# Changes of ACs and AC tests

For `build`, `quick`, and `uat`, on top of `<plugin root>/references/build-rules.md`: read it when a change of an AC or its test comes up after the approval, or when the spec's amendments hold `no question asked`. `<plugin root>` is the folder that holds this `references/` folder.

## Goal

A safe change of an AC or its test costs the user no question, and the spec shows it. Failure modes to avoid: a question about a change that only corrects or tightens; a test changed to fit the code; a change with no amendment.

## Invariants

- Accepted change: a change needs no question when it corrects a wrong AC test, makes an AC stricter or clearer, or adds a missing case inside the approved goal and scope. With several options, take the one that you recommend. Each other change is asked (`- Gate 3:` of `build-rules.md`). Why: a stop for a safe change protects nothing.
  - A test fix is safe only when the approved AC text already asks for what the corrected test checks; else it is a change of the AC, judged as one. Why: a test that checks less than its AC is a weaker criterion that no line shows.
  - A missing case can be a new AC, with its checklist item in `build` and `quick`; a quick stays at 6 ACs or fewer. Why: an AC with no item can close without its code, and `routing.md` limits a quick.
- The builder never edits an AC test under its approval. A `test-writer` that wrote the AC tests proposes a fix ("propose"), the session judges it, and the `test-writer` applies it ("apply") after the new approval. Why: the AC tests define done, and test tampering is a real failure mode.
- The steps of each change (the order is a contract):
  1. The AC line, when it changes, and the amendment line: `- D-##: <change> (no question asked: <reason>; not taken: <options, or none>)`. After a user's yes: only `- D-##: <change>`, and its blocker leaves.
  2. `specstral set <ID> defined --approve`, only for an accepted change or right after the user's yes, then `specstral set <ID> building`.
  3. A `feature` unit: the AC tests of the change, a red run (or `green: <reason>`), one new AC-test commit, and `specstral set <ID> building --ac-tests` with its `## AC tests` line (steps 3 to 5 of `build-rules.md`).
  Why: the lock of the AC tests stays, and the amendment is the only trace of a change that nobody was asked about.

## Done when

- Each change has its amendment and a new approval, and in a `feature` unit a recorded AC-test commit; no AC test changed outside one.
