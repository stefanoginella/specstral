# Skip marker

The line `[skip ci]` in a commit message: GitHub then starts no CI run for the push of that commit.

## Goal

The close commit of `build`, `quick`, or `uat` starts no CI run on code that CI already passed, and every other commit gets its run. Failure modes to avoid: a marker on code that CI did not pass; a marker that reaches the default branch.

## Invariants

- The close commit has the marker `[skip ci]` when it changes only `.specstral/` files (`git diff --cached --name-only`), and CI passed on the last commit before it that has no marker. Why: the code already passed, and nothing else changed.
  1. Find that commit first, also after a CI run that you saw pass. It is often the last push, but a stop commit after that push is newer and counts, and a skipped close of `build` does not.
  2. Then its CI result: the runs that this session saw pass on exactly that commit, or `gh run list --commit <full sha> --json status,conclusion`. Passed: each run is `completed`, at least one with `success`, and each other one with `success`, `skipped`, or `neutral`.
- No marker in each other case: a file outside `.specstral/`, a red run, no result (also a run that is not finished, or a result that you cannot read), no CI, or no remote.
- Workspace mode: only the commits, the remote, and the CI of the root repo count, and a client commit is never a close commit. Why: the client's CI does not check the root repo.
- Each close commit counts, also one with an open blocker, or of a `uat` with no acceptance. So does a later commit that only corrects the record after the close, by the same rule. The approval commit and a stop that waits for the user are no close.
- The marker is a line of its own in the message body, before the trailer paragraph, never in the subject, because a merge message can copy subjects.
- No other commit message, no PR title, and no PR body holds the marker or another skip string of GitHub (`[ci skip]`, `[no ci]`, `[skip actions]`, `[actions skip]`, a `skip-checks: true` line), also not as a quote: name it in words. The same for the `changelog:` items, because the PR body of a combined release copies them. When the spec, a finding, or the code of the unit holds such a string, the brief of each agent that commits gives this ban, because agents do not read this file. Why: a quote also stops the CI run of its commit, and GitHub can copy a PR title or body into the merge commit, so CI would skip the default branch.

For example:

```
docs: record the empty list verify

[skip ci]

Refs: Q-004
```

## Done when

- The close commit has the marker, or one of the cases above rules it out, and no other text of the run holds a skip string.
