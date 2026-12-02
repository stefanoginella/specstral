---
id: I-005
title: combined quick release
status: active
---

## Summary

A combined quick release (B-064): `/specstral:release Q-### Q-### …` takes two or more `done` quicks and releases them together with one gate 2, one version (the highest bump), one changelog section, one tag, and one GitHub release. This is for the solo developer who builds a few small fixes in a row and wants to ship them as one version, not one release each. The quicks stay independent: each one still starts from the default branch and changes only released work (D-02). A release branch from the default branch merges each quick branch in, takes the one release commit, and merges into the default branch through one PR (D-03). A conflict between two quicks is a question that offers to drop the later quick (D-05). Workspace mode is covered too, with one client release for the set (D-06). An initiative release takes no quicks (D-01).

Milestones, in build order: M-024 combined-quick-release (`strict`), then M-025 workspace-combined-release (`strict`). Both touch a `testing.md` risk of P×I 6: a push without the user's yes, and, for M-025, a Specstral name in the client repo (D-07).

## Problem

`release` takes one unit (`architecture/release-and-quick.md` `## release`). N `done` quicks need N releases, each with its own gate 2, PR, CI wait, version, tag, and GitHub release. So a few small fixes made in a row ship as a series of patch versions and cost the user N confirmations (B-064, 2026-11-20).

## Outcome

The user builds several quicks, each on its own branch, then runs one `/specstral:release` with their IDs and confirms once. The default branch gets one merge, one release commit, and one tag `v<version>` for all of them. Each quick becomes `released`, and `status` resumes a combined release that stopped.

## Scope

- In: `release` with several quick IDs, a release branch, one gate-2 list, one version, changelog section, tag, and GitHub release; `status` and its resume of a stopped combined release; conflicts between the quicks; the active-initiative sync after the release; workspace mode, with one client release for the set (D-06); the contract files (`release-and-quick.md`, `git.md`, `cli.md`, `workspace-release.md`), the skill, the CLI, the tests, and the eval cases.
- Out: quicks in an initiative release (D-01); a quick that branches from another unreleased quick (D-02); a release that takes every `done` quick with no IDs (D-04); a `done` milestone outside its initiative.

## Approach

- Input: `/specstral:release <Q-###> <Q-###> …`, two or more IDs, each a `done` quick. One ID is today's release, unchanged. Without an ID, `status` names the `done` quicks so the user can copy them (D-04).
- A release branch from the default branch merges each quick branch in with a merge commit, in the order of the IDs, before gate 2's actions run. The release commit goes on it (`CHANGELOG.md`, `version_files`, the pruned `roadmap.md`, each decided blocker in its own `Q-###.md`, each quick `released`). It reaches the default branch through one PR with a merge commit, so the AC-test-first commits of each quick stay in history (D-03).
- Trace: the release commit carries one `Refs: Q-###` trailer per quick; the `commit-msg` hook checks no trailer (`src/hooks/commit-msg.ts`).
- Version: the highest bump of the quicks' entries (`git.md` `## Versioning`). Changelog: one section, with the entries of all the quicks grouped by type.
- After the tag, an active initiative branch gets the default branch merged in, as after a quick today (release step 7).

## Milestones

| ID | Slug | Type | Rigor | Goal | Scope sketch |
|---|---|---|---|---|---|
| M-024 | combined-quick-release | feature | strict | The user releases two or more `done` quicks with one confirmation, so a few small fixes ship as one version, not one release each | `/specstral:release Q-### Q-### …`; the release branch with each quick branch merged in, one gate-2 list, the highest bump, one changelog section, one release commit, PR, tag, and GitHub release; each quick `released`; the conflict question with the drop of the later quick (D-05); `status`: the done quicks without an ID, and the resume of a stopped combined release; the active-initiative sync; the contract files, skill, CLI, tests, and eval cases. Out: workspace mode (M-025), which refuses several IDs until then |
| M-025 | workspace-combined-release | feature | strict | A combined release in workspace mode also releases the client side of the set once, so the client repo gets one merge, version, and tag for all the quicks | One client release branch that merges each quick's `fix/<slug>` branch, one client release commit, version, changelog section, and tag when the client repo uses them, the client merge after the user's yes, the client conflict question with the drop, and the resume, by `architecture/workspace-release.md`; no Specstral name or ID in the client repo |

## Open questions

- M-024: The name of the release branch (a new kind in `git.md` `## Branching`; `r-###-` is taken by an explore), also with `version_scheme: none` (no version).
- M-024: How does `status` find a stopped combined release? Rows 3 and 8 of `cli.md` take the ID of one `Refs:` trailer, and a combined release commit names several quicks.
- M-024: Does GitHub mark each quick's draft PR as merged when the release PR merges its commits, or must the release close each one with a link to the release PR?
- M-025: The name of the client release branch: a neutral name with no Specstral word, as `fix/<slug>` is (`architecture/workspace-flow.md` `## Client branches`).

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | Combined releases take quicks only; an initiative release stays as it is | The user's pick (2026-12-02): B-064 as written; a quick released after an initiative already gets the default branch merged into the initiative branch (release step 7) | Done quicks that ride along with the active initiative's release, in one version |
| D-02 | The quicks stay independent: each starts from the default branch and changes only released work, and any of them can still be released or dropped alone | The user's pick (2026-12-02): keeps the quick rule of `release-and-quick.md` `## quick` | Stacked quicks: a quick that branches from a done quick's branch, released in order |
| D-03 | One release branch from the default branch merges each quick branch in, takes the one release commit, and merges into the default branch through one PR; the default branch is untouched until that merge | The user's pick (2026-12-02): a stop leaves nothing half released, and the release commit has a branch to live on (`git.md` `## Branching`: no direct commits on the default branch) | Merge each quick's PR into the default branch in turn, then one release commit and tag |
| D-04 | The user names the quicks: `/specstral:release Q-### Q-### …`; without an ID, `status` names the done quicks | The user's pick (2026-12-02): the user decides what ships, and a quick left out stays releasable | `release` with no ID takes every done quick, and gate 2 lets the user drop some |
| D-05 | A conflict between two quicks in the release branch is a question: resolve it there (a code conflict, as today), or drop the later quick from this release; a dropped quick stays `done` | The user's pick (2026-12-02): the user decides each code conflict (`architecture/principles.md` `## Human gates`), and a drop keeps the rest of the release going | Resolve only; refuse the set before gate 2 after a test merge |
| D-06 | Workspace mode is in: a combined release also merges each quick's client branch `fix/<slug>` into one client release branch, with one client version, changelog section, and tag when the client repo uses them | The user's pick (2026-12-02): the user's client work runs in workspace mode (I-004) | A refusal in workspace mode, with one release per quick and a backlog row |
| D-07 | Two `strict` milestones: M-024 combined-quick-release (the root flow, resume and conflict drop included), then M-025 workspace-combined-release | The user's pick (2026-12-02): each is a vertical slice; workspace is its own flow (`architecture/workspace-release.md`); both touch a `testing.md` risk of P×I 6 | Three milestones (the resume and the drop on their own); one milestone (likely over 8 ACs) |

## Risks

- A push, merge, or tag without the user's yes (`testing.md` risk, P2 I3): a combined release has more merges before gate 2's actions; nothing writes before the yes, and negative graders in the new eval cases.
- A Specstral name or ID in the client repo (`testing.md` risk, P2 I3): the client release branch name and its merge messages follow `architecture/workspace-release.md` `## Client text`.
- A stop between merges: the release branch holds every partial step, the default branch stays untouched until its PR merges (D-03), and `status` names the resume.
