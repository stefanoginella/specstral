---
id: Q-025
title: release hygiene
type: feature
rigor: lean
status: building
spec_hash: db71b7b046b901381bad5f14b24a4b586bf559c441f7b3e8215c1286888f26cb
ac_test_commits:
  - e861f1f8a3dc1a3b2d8d7a1b3bf5d5d47aadf800 db71b7b046b9
---

## Spec

A single release marks the unit PR ready and merges it with no CI wait between, so a workflow that runs only on `ready_for_review`, or that skips drafts, runs after the merge (B-123; the combined release already waits for the runs that `gh pr ready` starts). And no release deletes a merged branch, so merged unit branches pile up (B-072). The single release waits for the CI runs of the ready event, by the same CI wait rule as the combined release, and merges only when they pass. As its last step, after the tag, the GitHub release, and every other step, each release deletes the root branches that it merged: the local branch always, and the remote branch only when the host did not already delete it at the PR merge. A release that stops before that step keeps its branches, so its resume still finds its unit. Workspace client branches and the branch of a dropped quick stay. Source: B-123, B-072

### Acceptance criteria

- AC-01: The single release merges the unit PR only after the CI runs that marking it ready starts have passed, and stops with no merge and no tag when one fails, when a workflow of the repo runs on `ready_for_review`.
- AC-02: After the tag and the GitHub release, the unit branch is gone locally and on the remote, and the gate-2 list names its delete, when a single release ends; a release that stops before the tag keeps the branch.
- AC-03: The release branch and each merged quick branch are gone locally and on the remote, and a dropped quick's branch stays, when a combined release ends.

## Route

quick

## Checklist

- [ ] AC-01: the single release waits for the CI of the ready event before the merge
- [ ] AC-02: the single release deletes its merged unit branch, local and remote
- [ ] AC-03: the combined release deletes its release branch and merged quick branches
- [ ] review
- [ ] verify

## AC tests

- e861f1f: node --test test/release-hygiene.test.ts → 7 failing: step 4 marks the PR ready and merges with no CI wait between; the single release reads no CI wait rule; no branch delete as the last single or combined step; gate 2 names no delete; no rule keeps the branch of a stopped release or of a dropped quick

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | The CI wait rule of the combined release moves to a shared release reference; the single release uses it only for the wait after `gh pr ready`, and its waits after the step-1 and step-3 pushes stay as they are. | B-128: the shared wait runs to its time limit on a disabled workflow, and a plain `on: pull_request` would meet it at every single-release push; the handoff says not to make B-127 and B-128 worse. | Every single-release CI wait uses the shared rule. |
| D-02 | The release order steps move from `plugin/skills/release/SKILL.md` into a release reference, and the skill keeps the invariants. | The skill body is at its 12,000-char cap (12,223 chars). | Trim the skill prose to fit. |
