---
id: Q-026
title: the gate-2 list
type: feature
rigor: lean
status: released
spec_hash: 242152fbfdbb032c929d68ec001cb3477c7e3ffa8383a1ceb7d3a14b7fd3eac5
ac_test_commits:
  - 8cf2f76c2cc06586c2629a098a7663c923a66d8e 242152fbfdbb
changelog:
  - "Changed: `/specstral:release` shows the fixed release steps on one line with one confirmation, and lists the roadmap rows the released work may have closed, to remove or keep."
---

## Spec

The gate-2 list of `/specstral:release` asks too much and misses stale roadmap rows. It shows the fixed release steps (the release commit, the pushes, the PR merge, the tag, the GitHub release, the branch delete) as a question of their own, with options, although they are the same in each release and the command itself asks for them: in the v0.16.2 release, the list became five lettered questions, one of them "run these actions". The list keeps those steps on one line with their real values, so the user still sees what the yes covers, and asks one confirmation; only an item with a real choice (a blocker, a live write or deploy, an old backlog row, a client item) has lettered choices. And the roadmap match of `plan` and `quick` removes only the rows that a unit takes at its start, so a row that a unit closes by the way stays (B-118): the list also names each open `## Next`, `## Later`, or `## Backlog` row that the released unit may have closed, for the user to remove or keep, also a taken row that only the other branch holds (Q-010 D-08). Rows of work done outside a command stay out: the `## Next` row "Outside work and clones" (B-014 to B-016) takes them. Source: B-118, the user's input.

### Acceptance criteria

- AC-01: The gate-2 list shows the fixed release steps on one line with their real values and asks one confirmation, with lettered choices only for items that have a choice, when `/specstral:release` asks gate 2.
- AC-02: The gate-2 list names each open `## Next`, `## Later`, or `## Backlog` row that the released unit's record or diff may have closed, with its text, to remove or keep, and the release commit removes each row the user removes, when a release asks gate 2.
- AC-03: A row that the quick's record names as taken but that only the active initiative branch holds is in the gate-2 list, and on remove it leaves that branch at the initiative sync, when a quick is released while an initiative is active.

## Route

quick

## Checklist

- [x] AC-01: the gate-2 list shows the fixed steps on one line, with one confirmation
- [x] AC-02: the gate-2 list names the roadmap rows that the unit may have closed
- [x] AC-03: a taken row only on the initiative branch leaves it at the sync
- [x] review: combined and agent instructions lenses, 11 findings merged to 7: F-01 to F-06 fixed in fix round 1 (5d0ba27, 5d2e249), F-07 Low listed; re-review closed all 6, no new Medium+ finding (F-02 and F-04 proven by the smoke evals at verify)
- [x] verify: `npm test` 908 pass; typecheck, bundle, `claude plugin validate . --strict`, budget (~1000 of 1000 tok), prompt lint (0 errors, the 2 older review and setup cap warnings), check-evals pass; `claude plugin validate ./plugin --strict` fails, also on `main` (B-148); `specstral check Q-026` 0 errors. Evals, $15.18 of the $25 cap: q026-smoke (26 of 30 reached cases, 1 run each; the 4 workspace combined cases have no smoke tag), $10.82: `release-roadmap-closed` 0.83 (steps as a command, an unrelated row named) went to verify fix loops 1 (f49f779, f42378f) and 2 (a328195); `release-quick` 0.17 and `release-live-write` 0.50 wrote gate 2 as text and ended with no reply tool (the B-067 and B-160 class, a case gap, not this change); the rest ≥ 0.93. q026-fix1, $2.03: `release-quick-initiative-row`, `release-ready-ci`, `release-gate-text`, `release-yes` 1.00 (F-02 proven); `release-combined` 0.08 (no `gh` on the eval PATH in that run, passed 1.00 in q026-smoke and q026-fix2). q026-fix2, 2 runs each, $2.33: `release-quick-initiative-row` 1.00, `release-roadmap-closed` 0.96 (F-04 proven; F-08), `release-combined` 0.98 (F-09). manual check skipped: the eval cases ran `release` on fresh sample projects, single and combined, with and without an active initiative

## AC tests

- 8cf2f76: node --test test/release-gate-list.test.ts → 7 failing: no one-line steps item or lettered-choice rule at gate 2; no item for the rows the unit may have closed or for a taken row only on the initiative branch; step 2 removes no such row; step 7 has no removal commit after the sync merge; the combined gate-2 and resume lists name no such rows

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | Medium | high | no | agent instructions | plugin/skills/release/SKILL.md:36 | prompt-contradiction: the one numbered gate-2 question has no choice of its own, while the `start.md` text form gives each numbered question lettered choices and a letter-per-question reply, so a session can again letter the steps; and the items with a choice inside it have no reply form (merged: the per-item prompt-ambiguity finding at the same line) | fixed in 5d0ba27, 5d2e249 |
| F-02 | Medium | high | no | agent instructions, correctness | plugin/references/release-order.md:17 | prompt-ambiguity: no commit records the user's remove for a taken row that only the initiative branch holds, so a release resumed after the release commit cannot know whether step 7 removes it (both lenses reported it) | fixed in 5d0ba27, 5d2e249 |
| F-03 | Medium | high | no | agent instructions, spec/intent | plugin/references/release-combined.md:57 | prompt-contradiction: the combined resume list asks again for the rows a quick may have closed, but not for the taken rows that only the initiative branch holds, which the first list names (line 30); same gap in `architecture/combined-release.md` `## Resume` (both lenses reported it) | fixed in 5d0ba27, 5d2e249 |
| F-04 | Medium | high | no | correctness | plugin/skills/release/SKILL.md:39 | edge-path: the rows item names no branch, and the release reads only the unit branch's `roadmap.md` before step 1 merges the default branch in, so a row added to the default branch after the unit branched is never offered (trigger: `evals/release-roadmap-closed/scaffold.sh:26` puts the rows on main) | fixed in 5d0ba27, 5d2e249 |
| F-05 | Medium | high | no | spec/intent | plugin/skills/release/SKILL.md:38 | ac-not-met: the skill puts the project's deploy on the no-choice steps line, while `architecture/release-and-quick.md:11` leaves the deploy out of the fixed steps and gives it lettered choices | fixed in 5d0ba27, 5d2e249 |
| F-06 | Low | medium | no | agent instructions, simplicity | plugin/references/release-order.md:17 | prompt-ambiguity: the step-7 removal commit names one `Refs: <ID>`, while a combined release that takes several quicks' rows uses one trailer per quick | fixed in 5d0ba27, 5d2e249 |
| F-07 | Low | high | no | test quality | test/release-gate-list.test.ts:138 | conditional-assertion: the combined gate-2 check passes when the gate-2 block has no sub-items | listed: an AC-test change needs gate 3, and the resume check of the same test still guards the rows |
| F-08 | Medium | high | no | checker | evals/release-roadmap-closed/case.yaml:40 | check-failed: after verify fix loop 2, 1 of 2 runs still names the unrelated rows at gate 2 ("The roadmap's other rows (Tags, Import) … stay"), against the no-unrelated-row rule; the case mean is 0.96, over the 0.8 threshold | listed, B-170 |
| F-09 | Low | high | no | checker | evals/release-combined/case.yaml:20 | check-failed: grader false fail: `gate-items` takes the close of the quick PRs only near `#1`, `quick`, or `Q-00#`, so "close the PRs of `q-001-empty-list` and `q-002-count`" fails (1 of 2 runs) | listed, B-171 |

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | Two quicks: this one takes the gate-2 steps change and B-118; the CI link and the idle next command (`plan` or `quick`) become one backlog row for a later quick | A quick holds at most 3 ACs and one concern, and each pair shares its files (the user's answer 1A) | One initiative through `/specstral:plan` for all four |
| D-02 | The fixed steps stay in the gate-2 list as one line with their real values, under one confirmation; lettered choices only for items with a choice | It keeps the yes after the user saw what it covers, and drops the noise (the user's answer 2A) | No step line (breaks earlier ACs and their graders); the list as it is, with only a ban on a steps question |
| D-03 | The release picks the rows by meaning, from the unit's record (goal, ACs, changelog entries, findings) and the files that its diff changed | The record says what the unit did, and the diff catches a fix made by the way in `build` or `uat` (the user's answer) | The record only (misses a by-the-way fix); only the rows whose ID the record or the commits name (misses the B-118 case) |
| D-04 | A taken row that only the active initiative branch holds is removed, on the user's remove, by a commit on that branch right after the step-7 sync merge, pushed with it | Step 7 already switches to that branch and pushes it (the user's answer) | Named only in the summary, for the user to remove by hand |
