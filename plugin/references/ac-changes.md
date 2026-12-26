# Changes of ACs and AC tests

For `build`, `quick`, and `uat`, on top of `<plugin root>/references/build-rules.md`, whose `## Parts` says when to read it. `<plugin root>` is the folder that holds this `references/` folder.

## Goal

A safe change of an AC or its test costs the user no question, and the spec shows it. Failure modes to avoid: a test changed to fit the code; a change with no amendment; a weaker AC without a yes, or a question about it before the other work is done.

## Invariants

- Accepted change: a change needs no question when it corrects a wrong AC test, makes an AC stricter or clearer, or adds a missing case inside the approved goal and scope. With several options, take the one that you recommend. A requested change (a small one that the user asked for in `uat`) needs none too, and is no accepted change: the request is the yes. Why: a stop for a safe change protects nothing.
  - A test fix is safe only when the approved AC text already asks for what the corrected test checks; else it is a change of the AC. Why: a test that checks less than its AC is a weaker criterion that no line shows.
  - A missing case can be a new AC, with its checklist item in `build` and `quick`; a quick stays at 6 ACs or fewer. Why: an AC with no item can close without its code, and `routing.md` limits a quick.
- Stop at once and ask, also when the change itself is stricter or clearer: a change so big that it needs a new `define` (in `build`, the user re-runs `/specstral:define`) or, in a quick, breaks a hard rule of `routing.md`; a departure from a spec `D-##`; a major HOW choice that no file answers, also one that a request leaves open; a live write (not a deploy). How to ask each one: `build-rules.md`, `routing.md`, and `live-write.md`. Why: the approval covers none of them, and later work builds on the answer.
  - A departure that a request in `uat` names is no stop: a `D-##` row in `report.md` `## Decisions` names the decision that it replaces. Why: the request is the answer.
- Waiting change: a change that makes an AC weaker, has an unclear effect, or is outside the approved goal or scope waits for all other work: every other item or fix, the review with its fixes, and the checks. A mixed change is split: its strict part is accepted, and its weak part waits. Why: the user answers once, with the facts, and a wrong guess costs a question, never a criterion.
  - The item of the AC stays open, or opens again when it is closed, and names the wait: `- [ ] AC-02: <text> (waits: <the change>)`. With tasks: the task items of that AC. A change of no AC: the `verify` item. In `uat`: a log line of its own, `- change: <issue> → open (waits: <the change>)`.
  - The red test of the waiting AC (`guard` or `docs`: the failing check that it names) is the only failure that verify allows. It goes to no fix loop and is no finding, also when a reviewer reports it (no verifier, no fix), and `verify` stays open until a run with no failure. No push while it is red, not even of the close commit. Why: CI sees only green heads.
  - Only then, also in a later session (at once when no other work is left), write the `- Gate 3: <question>` blocker, and ask about this change alone, with the AC line now and as proposed, and the run evidence (the command and what it printed). When the work ends early at another stop, write the blocker of each waiting change then, for the close summary. Why: an earlier blocker lets the Stop hook end the work too soon.
  - After a yes: the blocker leaves, then the steps below, the code, a re-review of that diff by `review.md`, the checks, and the push.
  - After a no: the `waits:` mark leaves, and the AC stays as approved. When the code can meet it, the blocker leaves too, and code still to write gets a re-review and the checks, as after a yes. Else the blocker stays, and the work ends as `- Gate 3:` of `build-rules.md` says. In `uat`, the log result is `declined` in both cases, and the user can accept: a blocker that stays is for `release`.
  - With no answer: the blocker and the mark stay for a rerun.
- A wrong AC test: a `test-writer` that wrote the AC tests proposes a fix ("propose"), the session judges it, and the `test-writer` applies it ("apply") after the new approval. Why: the AC tests define done.
  - An agent's edit of an AC test: undo an uncommitted one. For a committed one, a new commit of only test files brings the approved text back; then the amendment `the AC test of AC-## is back as approved`, as an accepted change, the approval, and `--ac-tests` on that commit. Why: `specstral check` refuses each commit of an AC test that no approval records.
- The steps of each change (the order is a contract):
  1. The AC line, when it changes, and the amendment line with its mark: `- D-##: <change> (no question asked: <reason>; not taken: <options, or none>)`. A requested change: `(the user asked for it)`, only in `uat`. Else: `(the user said yes)`, only after a yes. No amendment comes without a mark. One that takes an accepted change back says `undoes D-##`. Why: a forgotten mark looks like a yes.
  2. `specstral set <ID> defined --approve`, only for an accepted or a requested change, or right after the user's yes, then `specstral set <ID> building`.
  3. A `feature` unit: the AC tests of the change, a red run (or `green: <reason>`), one new AC-test commit, and `specstral set <ID> building --ac-tests` with its `## AC tests` line (steps 3 to 5 of `build-rules.md`). A changed AC changes its existing test in that commit; new tests go in a new test file. When only the wording gets clearer, the commit updates the name or comment of that test, with `green: <reason>` and no new test.
  Why: the lock of the AC tests stays, and each change leaves a trace.
- A rerun whose `specstral set` refuses the changed spec: when the approved text differs in `git diff HEAD -- <spec>` only by an amendment with the mark of an accepted or a requested change, and its AC line, go on from step 2. Any other difference is the stop of the command. Why: an edit by someone else still needs a yes.
- Review: each accepted change since the last review is in the `<diff>` of a re-review, also when no fix needs one. The fix of a `weakened-ac` finding does not wait, comes also after fix round 2, and counts as no round: it brings the approved AC and its test back, as an accepted change, with the code that meets them and a re-review; only the weaker change waits. The fix of a `missing-amendment` finding is its amendment, by the steps above, never a restore. Why: the session judged its own change, and a weaker AC needs a yes.
- The last summary names each accepted change of the unit on one line, with the options not taken, also one of an earlier session (`grep '^- D-.*(no question asked:' <spec>`), but not one that a later amendment `undoes`, nor that amendment. Why: nobody asked the user about them.

## Done when

- Each change has its amendment with a mark and a new approval, and in a `feature` unit a recorded AC-test commit; no AC test changed outside one.
- An open item, its red test, and the missing push wait on the blocker of a waiting change, also under the `Done when` items of `build-rules.md`.
