# Skip marker

The line `[skip ci]` in a commit message: GitHub then starts no CI run for the push of that commit.

## Goal

The close commit of `build`, `quick`, or `uat` starts no CI run on code that CI already passed, and every other commit gets its run. Failure modes to avoid: a marker on code that CI did not pass; a marker that reaches the default branch.

## Invariants

- The close commit has the marker `[skip ci]` when it changes only `.specstral/` files (`git diff --cached --name-only`), and CI passed on the last commit before it that has no marker. Why: the code already passed, and nothing else changed.
  - After a push in this session, that earlier commit is the head whose CI the session just saw green.
  - Else (a `uat` with no fix), it can be older, because the close commit of `build` can have the marker: `gh run list --commit <full sha> --json status,conclusion` shows at least one run, and each one is completed and passed.
- No marker in each other case: a file outside `.specstral/`, a red run, no result (also one that you cannot read), no CI, or no remote.
- Each close commit counts, also one with an open blocker, or of a `uat` with no acceptance. The approval commit and a stop that waits for the user are no close.
- The marker is a line of its own in the message body, before the trailer paragraph, never in the subject, because a merge message can copy subjects.
- No other commit message, no PR title, and no PR body holds the marker, also not as a quote: name it in words. The same for the `changelog:` items, because the PR body of a combined release copies them. Why: GitHub can copy a PR title or body into the merge commit, and CI would then skip the default branch.

For example:

```
docs: record the empty list verify

[skip ci]

Refs: Q-004
```

## Done when

- The close commit has the marker, or one of the cases above rules it out, and no other text of the run holds it.
