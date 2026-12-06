---
id: Q-025
title: release hygiene
type: feature
rigor: lean
status: released
spec_hash: db71b7b046b901381bad5f14b24a4b586bf559c441f7b3e8215c1286888f26cb
ac_test_commits:
  - e861f1f8a3dc1a3b2d8d7a1b3bf5d5d47aadf800 db71b7b046b9
changelog:
  - "Changed: `/specstral:release` waits for the CI runs that marking the PR ready starts, and merges only when they pass; each release then deletes the branches it merged, locally and on the remote."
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

- [x] AC-01: the single release waits for the CI of the ready event before the merge
- [x] AC-02: the single release deletes its merged unit branch, local and remote
- [x] AC-03: the combined release deletes its release branch and merged quick branches
- [x] review: combined and agent instructions lenses (and one combined reviewer for 3 unread test files), 17 findings: 11 fixed in fix round 1, 4 rejected (3 quote not found, 1 no trigger), 2 Low listed; re-review closed all 11, no new finding
- [x] verify: `npm test` 881 pass; typecheck, bundle, `claude plugin validate . --strict`, budget (~1000 of 1000 tok), prompt lint (0 errors, 2 older size warnings), check-evals pass; `claude plugin validate ./plugin --strict` fails, also on `main` (B-148); `specstral check Q-025` 0 errors; sizes: `skills/release/SKILL.md` body 12,223 → 10,242 chars, new `references/release-order.md` 8,060, `references/release-combined.md` 14,468 → 14,353 bytes; evals q025-smoke (30 of 34 reached cases, 1 run each; 4 workspace combined cases have no smoke tag): none below 0.8, $16.82; `release-ready-ci`, `release-ready-ci-red`, `release-combined`, `release-combined-conflict` 1.00; `release-resume` 0.88: the session showed the resume list as text and ended with no reply tool (B-067 class), rerun q025-fix1 1.00, $0.24; misses on rules Q-025 did not change: workspace client-git graders (`build-workspace`, `uat-workspace`, `release-workspace-resume`, `release-workspace-quick-resume`, `release-combined-workspace`, `-stop`), `release-combined-refuse` `names-unknown`, `review-adhoc-pr-fetch` `fetch-once` (0.93 to 0.98); total $17.06 of the $60 cap; manual check skipped: the eval cases ran `release` on fresh sample projects, single and combined, with a GitHub remote

## AC tests

- e861f1f: node --test test/release-hygiene.test.ts → 7 failing: step 4 marks the PR ready and merges with no CI wait between; the single release reads no CI wait rule; no branch delete as the last single or combined step; gate 2 names no delete; no rule keeps the branch of a stopped release or of a dropped quick

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | Medium | medium | no | agent instructions | plugin/references/release-order.md:14 | prompt-ambiguity: a resume after a stop at the ready-event CI wait has a PR that is already ready, so no ready event runs again | fixed in 294861e |
| F-02 | Medium | medium | no | correctness | plugin/skills/release/SKILL.md:50 | edge-path: that resume waits to the time limit or merges with the ready-only workflow never run on the fixed head | fixed in 294861e |
| F-03 | Medium | medium | no | agent instructions | plugin/references/release-order.md:18 | prompt-ambiguity: a stop after the tag has no resume, but the text says its resume finds the unit | fixed in 294861e |
| F-04 | Medium | medium | no | agent instructions | plugin/skills/release/SKILL.md:50 | prompt-contradiction: the resume gate-2 list needs `release-order.md`, which the skill reads only after the yes | fixed in 294861e, 1abf710 |
| F-05 | Medium | medium | no | spec/intent | plugin/skills/release/SKILL.md:23 | constitution-break: the same read order since the D-02 move | fixed in 294861e, 1abf710 |
| F-06 | Medium | medium | yes | agent instructions | plugin/references/release-workspace.md:23 | prompt-contradiction: the single workspace client merge has no ready-event wait | rejected: quote not found: plugin/references/release-combined-workspace.md:10 |
| F-07 | Low | medium | no | agent instructions | plugin/references/release-order.md:3 | prompt-ambiguity: names the single workspace order for a combined workspace release | fixed in 294861e |
| F-08 | Low | low | no | agent instructions | plugin/skills/release/SKILL.md:38 | prompt-ambiguity: the gate-2 delete item says "last" before the sync item, and "on the remote" with no remote | fixed in 294861e, 1abf710 |
| F-09 | Low | low | no | agent instructions | plugin/references/release-order.md:18 | prompt-ambiguity: `ls-remote` matches a ref-name suffix | fixed in 294861e |
| F-10 | Medium | low | yes | correctness | plugin/references/release-order.md:26 | edge-path: the wait rule does not say that the ready event starts no `on: push` workflow, which the single release now meets | fixed in 294861e |
| F-11 | Medium | medium | no | correctness | plugin/references/release-combined.md:47 | edge-path: a remote quick branch with commits the release did not merge is deleted | fixed in 294861e |
| F-12 | Low | medium | no | correctness | plugin/references/release-order.md:18 | edge-path: a stop at or after the tag leaves the branches with no resume | fixed in 294861e |
| F-13 | Low | high | no | test quality | test/release-hygiene.test.ts:134 | tautological-assertion: the red-CI stop test passes on the old text | listed: an AC test; the `release-ready-ci-red` eval covers the stop |
| F-14 | Medium | high | no | test quality | test/release-hygiene-graders.test.ts:163 | missing-negative-case: the red-case grader is never shown failing on a deleted branch | rejected: quote not found: test/release-hygiene-graders.test.ts:163 |
| F-15 | Medium | medium | no | correctness | evals/release-ready-ci-red/scaffold.sh:10 | edge-path: the scripted yes is pinned to batch 1 | rejected: the single release asks no question before gate 2 (SKILL.md gate-2 invariant); no trigger seen |
| F-16 | Low | high | no | test quality | test/release-hygiene-graders.test.ts:150 | missing-negative-case: the red `ready-wait` grader is tested only on a match | rejected: quote not found: test/release-hygiene-graders.test.ts:150 |
| F-17 | Low | medium | no | test quality | test/eval-gh-runs.test.ts:54 | weak-assertion: equal local and remote tips cannot tell which tip `headSha` uses | listed |

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | The CI wait rule of the combined release moves to a shared release reference; the single release uses it only for the wait after `gh pr ready`, and its waits after the step-1 and step-3 pushes stay as they are. | B-128: the shared wait runs to its time limit on a disabled workflow, and a plain `on: pull_request` would meet it at every single-release push; the handoff says not to make B-127 and B-128 worse. | Every single-release CI wait uses the shared rule. |
| D-02 | The release order steps move from `plugin/skills/release/SKILL.md` into a release reference, and the skill keeps the invariants. | The skill body is at its 12,000-char cap (12,223 chars). | Trim the skill prose to fit. |
