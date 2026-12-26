# Changes of ACs and AC tests

For `build`, `quick`, and `uat`, on top of `<plugin root>/references/build-rules.md`: read it when a change of an AC or its test comes up or waits after the approval, or when the spec's amendments hold `no question asked`. `<plugin root>` is the folder that holds this `references/` folder.

## Goal

A safe change of an AC or its test costs the user no question, and the spec shows it. Failure modes to avoid: a question about a change that only corrects or tightens; a test changed to fit the code; a change with no amendment; a weaker AC without a yes, or a question about it before the other work is done.

## Invariants

- Accepted change: a change needs no question when it corrects a wrong AC test, makes an AC stricter or clearer, or adds a missing case inside the approved goal and scope. With several options, take the one that you recommend. A requested change (a small one that the user asked for in `uat`) needs none too, and is no accepted change: the request is the yes. Each other change stops the work or waits (below). Why: a stop for a safe change protects nothing.
  - A test fix is safe only when the approved AC text already asks for what the corrected test checks; else it is a change of the AC, judged as one. Why: a test that checks less than its AC is a weaker criterion that no line shows.
  - A missing case can be a new AC, with its checklist item in `build` and `quick`; a quick stays at 6 ACs or fewer. Why: an AC with no item can close without its code, and `routing.md` limits a quick.
- Stop at once and ask, also when the change itself is stricter or clearer: a change so big that it needs a new `define` (in `build`, the user re-runs `/specstral:define`) or, in a quick, breaks a hard rule of `routing.md`; a departure from a spec `D-##`; a major HOW choice that no file answers; a live write (not a deploy). How to ask each one: `build-rules.md`, `routing.md`, and `live-write.md`. Why: the approval covers none of them, and later work builds on the answer.
- Waiting change: a change that makes an AC weaker, has an unclear effect, or is outside the approved goal or scope waits for all other work: every other item or fix, the review with its fix rounds, and the checks. A mixed change is split: its strict part is accepted, and its weak part waits. Why: the user answers once, with the facts, and a wrong guess costs a question, never a criterion.
  - The item of the AC stays open and names the wait: `- [ ] AC-02: <text> (waits: <the change>)`. With tasks: the task items of that AC. A change of no AC: the `verify` item. In `uat` (its checklist is closed): a log line of its own, `- change: <issue> → open (waits: <the change>)`.
  - The red test of the waiting AC is the only failure that verify allows. It goes to no fix loop and is no finding, and `verify` stays open until a run with no failure. No push while it is red, not even of the close commit. Why: CI sees only green heads.
  - Only then write the `- Gate 3: <question>` blocker, and ask about this change alone, with the AC line now and as proposed, and the run evidence (the command and what it printed). Several changes: one question each. Why: an open blocker lets the Stop hook allow a stop, so an earlier one could end the work too soon.
  - After a yes: the steps below, the code, a re-review of that diff by `review.md`, then the checks and the push. After a no, the AC stays as approved: when the code can meet it, the blocker leaves and the work on it goes on (in `uat`, the log result is `declined`). Else, and with no answer, the work ends as `- Gate 3:` of `build-rules.md` says.
- The builder never edits an AC test under its approval. A `test-writer` that wrote the AC tests proposes a fix ("propose"), the session judges it, and the `test-writer` applies it ("apply") after the new approval. Why: the AC tests define done.
- The steps of each change (the order is a contract):
  1. The AC line, when it changes, and the amendment line: `- D-##: <change> (no question asked: <reason>; not taken: <options, or none>)`. After a user's yes: only `- D-##: <change>`, and its blocker leaves. A requested change: `- D-##: <change> (the user asked for it)`.
  2. `specstral set <ID> defined --approve`, only for an accepted or a requested change, or right after the user's yes, then `specstral set <ID> building`.
  3. A `feature` unit: the AC tests of the change (new tests: in a new test file), a red run (or `green: <reason>`), one new AC-test commit, and `specstral set <ID> building --ac-tests` with its `## AC tests` line (steps 3 to 5 of `build-rules.md`).
  Why: the lock of the AC tests stays, and each change leaves a trace.
- Review: each accepted change since the last review is in the `<diff>` of a re-review, also when no fix needs one. The fix of a `weakened-ac` finding does not wait: it brings the approved AC and its test back, as an accepted change (it is stricter), with the code that meets them; only the weaker change waits. Why: the session judged its own change, and a weaker AC needs a yes.
- The last summary names each accepted change of the unit on one line, with the options not taken, also one of an earlier session (`grep '(no question asked:' <spec>`). Why: nobody asked the user about them.

## Done when

- Each change has its amendment and a new approval, and in a `feature` unit a recorded AC-test commit; no AC test changed outside one.
- A change without a yes has its blocker, which allows its open item, its red test, and the missing push, also under the `Done when` items of `build-rules.md`.
