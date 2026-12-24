# Old problems

Which old problems the review of a `feature` quick also fixes, and how each one ends, on top of the pipeline of `<plugin root>/references/review.md`: the session of such a quick, at both rigors, reads it with that core, before the triage, when the review has a pre-existing finding. An old problem is a finding with `pre-existing: yes` outside the quick's scope. `<plugin root>` is the folder that holds this `references/` folder.

## Goal

The quick also fixes the few old bugs that are the same mistake as its own work, while the file is open and the cause is understood, so that they do not become new backlog rows. The readers are the session, which triages and gets the fixes made, and the user, who reads what changed besides the ACs. Failure modes to avoid: a fourth fix; a fix whose test never failed; a changed file that the quick did not touch before; a question to the user about an old problem; a backlog row that outlives its fix.

## Invariants

- An old problem fits when all of these are true. Judge it after the quote check, the dedup, and the verdicts, and before each fix round. Why: the fix stays small only when the cause, the file, and the contracts are known.
  - It would end as `listed, B-###` by `backlog-rows.md`, with a new row or an open one.
  - It is the same mistake in other code, for example a second command that also crashes on an empty data file. Compare it with the bug that the quick fixes, or with a bug of the quick's own change that the review finds and that gets fixed. The same bug class or the same function alone is not enough. When that own bug is not fixed after all, the old problem does not fit; one already fixed and committed keeps its fix, its result, and its place in the limit.
  - Its fix changes only files that the quick's diff already changes. Only test files are free: a user doc that the fix must change counts too.
  - Its fix changes no AC, no AC test, no public interface, no schema, and no stored data format. A fix that makes a documented behavior true changes no interface.
  - A test can show it: the test fails before the fix.
- The review does not search for old problems: only those that it reports anyway count. Why: a search can find more than the limit, and the rest would become new rows.
- The limit: at most 3 old problems are fixed per quick, over all its sessions and fix rounds, the most severe first, and at the same severity the lower `F-##` first. `## Findings` holds the count: each old problem with the result `fixed in <commit>` or `blocker` uses one place. After a stopped session, a fix commit whose result is not in the table yet counts too. Why: the quick stays small, and a new session does not know what an earlier one fixed.
- An old problem that fits goes into the fix round as a test-first finding, whatever its confidence. A fix round, 1 or 2, also runs when old problems that fit are the only findings to fix, while a place is free. A round that changed nothing (each new test passed at once) has no fix diff, so it gets no re-review. Why: else a fix depends on whether the quick has a bug of its own.
- The request of the fix round names every old problem that fits, in the order of the limit, how many of them may still be fixed, and the rules of the next two bullets; in round 2, also that a repair changes only the same files. One that fits only by a bug of the own change that still needs its test waits for the red run of that bug. When the session makes the fixes itself (`build-rules.md`), the same rules hold for it. Why: an implementer reads only its own file and brief, and cannot ask which one is next.
- The fix of the old problems, in their order, until the number is reached:
  - Write the test in a new test file, and run it before any fix that could change its result. Red: fix the problem, and keep the test.
  - It passes at once: delete it, change no code, and report what was tried.
  - No failing test can be written, or the fix, not committed yet, turns out to need another file or a change of a contract (above): undo it with edits, delete the test, and report why. It is not fixed.
  - In these two cases, the next one of the list takes the free place, in the same fix round.
  - Only these problems change. An old problem is no further instance of the bug class of another finding, so no fix covers it by the way. A shared helper that would also change the behavior of an old problem outside the number is not used there: fix each place itself. Why: a fourth changed behavior has no test, no result, and no changelog entry.
- The commit of the fix round names each fixed old problem, by its `F-##` and in words. A client commit in workspace mode names it only in words, with no Specstral ID. Why: the change is not in the ACs, so the message is its trace.
- The re-review checks each fixed old problem like every other fix. Its request names them, and says that these fixes are intended although the spec does not name them, so they are no `scope-creep`. Why: the reviewer compares the change with the spec.
- A committed fix of an old problem that the re-review finds wrong is never taken back: fix round 2 repairs it, in the same files. When it is still wrong after round 2, or its repair needs another file or a change of a contract, it is a blocker (`review.md`). Why: one rule for each fix, and the user decides what is left.
- An old problem is never a gate-3 question, and its fixes are no second concern for `routing.md`. One that would change the ACs or a contract does not fit. Why: the build runs without the user, and the limits already keep the quick small.
- The results in `## Findings`. Give an old problem that is not fixed its result after the last fix round. Why: a later round can still take it, and a row must not appear for a problem that the quick then fixes.
  - Fixed: `fixed in <commit> (red: <failure summary>)`.
  - Its test passed at once: `listed: no reproduction (<what was tried>)`, with no backlog row, also for a Critical or High one. Why: the test run is newer proof than the finding.
  - Every other one (it does not fit, or the limit is reached): by `backlog-rows.md`.
- An open backlog row that the fix of an old problem covers in full, alone or with the quick's other fixes, leaves in the close commit like a row that the quick takes: from `## Backlog`, and its `B-###` from each `Quick:` row, by `roadmap-match-quick.md`. A row that the fixes cover only in part stays, also in each `Quick:` row. A row covered in full that only the initiative branch holds stays there unchanged, and the record names it as taken: the text cell of the finding in `## Findings` ends with it, for example `; takes B-005 (only on i-002-tags)`. The summary names it too. Why: a row must not outlive its fix, the close commit reaches only the quick branch, and the release reads the record to offer the removal.
- The `changelog:` list gets one `"Fixed: <one line>"` item of its own for each fixed old problem that a user of the project can notice, besides the entry of the quick's own change, and none for another one. The summary names each fixed old problem in one line. Why: the release notes come from this list, and a user must read there what now behaves differently.

## Done when

- Each old problem has one of the results above, or is a `- F-##:` blocker, and at most 3 were fixed in the whole quick.
- Each fixed one has a test that failed before its fix, a re-review that checked it, its changelog entry when a user can notice it, and its line in the summary.
- No open row of the quick branch is left that the fixes cover in full.
