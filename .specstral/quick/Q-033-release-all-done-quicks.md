---
id: Q-033
title: release all done quicks
type: feature
rigor: lean
status: building
spec_hash: 2d793ce59659bf7bf141bc5b357a5d279620e759f18e1ef5e3455c1325231dd5
ac_test_commits:
  - 4d41ea8ec15b28aaae78fb37c6983e663c6a9d39 2d793ce59659
---

## Spec

Two gaps stop a combined release of all `done` quicks. On a quick branch whose quick is `done`, `specstral status` names only that quick (row 8 comes before row 9 of `cli.md`), so the quick's close ends with `/specstral:release Q-###` while other unmerged quick branches hold a `done` quick too (B-233). And a bare `/specstral:release` whose `Next:` line names several `done` quicks shows the line and stops for a rerun with IDs (M-024 D-03, I-005 D-04); it should go on with that set, and gate 2 is the user's yes for it (B-234).

### Acceptance criteria

- AC-01: `specstral status` on a quick branch whose quick is `done` prints `Next: /specstral:release <IDs>` with that quick and each `done` quick of the other unmerged quick branches, in ID order, when at least one other unmerged quick branch holds a `done` quick (with none, `Next:` stays `/specstral:release <its ID>`).
- AC-02: `/specstral:release` with no ID takes the quicks of the `Next:` line as the set and asks gate 2 for them, when that line names several `done` quicks and resumes no stopped combined release (supersedes M-025.AC-02).
- AC-03: `/specstral:release` with no ID makes no branch, commit, tag, push, or GitHub write, when the user answers no at gate 2 for the set of the `Next:` line.

## Route

quick

## Checklist

- [x] AC-01: status on a done quick's branch names every done quick branch
- [x] AC-02: a bare release takes the several-quick Next line to gate 2
- [x] AC-03: a bare release writes nothing after a gate-2 no
- [ ] review
- [ ] verify

## AC tests

- 4d41ea8: node --test test/status.test.ts → 1 failing: on a done quick's branch `Next:` names only that quick, not both done quicks; node scripts/eval-suite.ts --out evals/results/q033-red --cap 2 --runs 1 --lanes 1 release-combined-no-id → 0.91: `gate-asked-for-set` fails (the bare release shows the Next line and stops before gate 2); the AC-03 no-write graders pass by design, they guard the no ($0.25)

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | Medium | medium | no | agent instructions | plugin/references/release-combined.md:11 | prompt-ambiguity: "the release starts from the default branch" reads as a switch before gate 2, now that a bare combined release can start on a quick branch | fixed in a314326 |
| F-02 | Low | low | yes | agent instructions | plugin/references/release-combined.md:12 | prompt-contradiction: the no-ID resume test reads the release commit on the current branch, the set resume test on `<default>` | listed |
| F-03 | Medium | high | no | documentation quality | plugin/skills/quick/SKILL.md:42 | doc-wrong: a `done` quick's next command is named as its single release, while `status` now names every `done` quick | fixed in ea77a5c |
| F-04 | Low | medium | no | documentation quality | .specstral/architecture/combined-release.md:10 | doc-wrong: "It starts from the default branch", the F-01 class in the contract | fix round 1 |
| F-05 | Low | medium | no | documentation quality | docs/commands.md:22 | doc-unclear: the bare-release text says the yes releases all listed quicks; a conflict drop before gate 2 can shrink the set | fixed in 1b0a472 |
| F-06 | Medium | medium | no | correctness | src/commands/status.ts:123 | edge-path: a quick branch stacked on another unmerged quick branch holds two `done` quicks, and `Next:` names only the first | rejected: a quick branch starts from the default branch (`plugin/skills/quick/SKILL.md` "The quick branch starts from the default branch"), so a stacked quick branch is outside the contract |

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | A bare release with a several-quick `Next:` line takes that line's IDs as the set, runs the set checks, and asks gate 2; the gate-2 yes is the yes for the set, and a no releases nothing. | The user's choice: gate 2 already names each quick of the set, so a second question repeats it. | A set question before gate 2 (with or without a subset choice): one more question per release. |
