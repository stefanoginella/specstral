# Review: uat fix

The review of a `uat` fix, on top of the pipeline of `<plugin root>/references/review.md`: every `uat` run reads it with that core, before the first fix review; `<plugin root>` is the folder that holds this `references/` folder.

## Invariants

- A `uat` fix: the lens is 1 `reviewer` with the lens set `combined` (`design` for a `design` milestone); its `<diff>` is the fix diff (in workspace mode, by the two ranges of `<diff>` in `<plugin root>/references/workspace.md`), and its request names the issues the fix closes and the checks that ran after the fix (each bug's reproduction test, red before the fix and green after). Plus the `security` reviewer of the re-review rule of `<plugin root>/references/review.md`, when the fix diff touches a sensitive path. Then the same verifiers, triage, and rounds. An issue that the reviewer calls closed in text, not proven: run its check, or ask the user to run it in `uat`; its `## UAT log` line gets a result only after that run. Why: a fix diff is small, and the build review already covered the rest.
