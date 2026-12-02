---
id: M-024
---

## Summary

M-024 (strict, uat: no) adds the combined quick release: `/specstral:release Q-### Q-### …` through one `release-q-…` branch, gate 2, version, PR, and tag, with `specstral status` naming the done quicks of other branches and a stopped combined release. Contracts in `architecture/combined-release.md` (D-07); AC-test commit 2af2676; T-02 73f7742 (`status`), T-03 a1024ba (`plugin/references/release-combined.md`).

Evals at a1024ba: 5 of 7 new cases at 1.00, $8.72 of the $40 cap (D-09). Review: 9 lenses and an unread-file pass, 47 findings after dedup, 31 Medium verifiers (3 refuted, 2 plausible). Fix round 1 covers the prompt and contract findings (D-10 pairwise trial merge, D-11 draft release PR at step 1). Fix round 2 (0469578, f529862): F-48 High, F-49, F-50, F-21. Fix-proof evals and the manual check passed (push blocked by the host); verify passed at e68f205. Open: two gate-3 questions (the AC-test changes of 14 test findings; the AC-01 and AC-06 amendments of F-02 and F-01, whose reproduction test waits in `.specstral/.local/tmp/repro-F-01.test.ts`), the round-2 blockers F-49, F-52, F-53, and the branch push (AGENTS.md: the user's yes).

## Checklist

- [x] T-01: the contracts: `architecture/combined-release.md` (new area file), the pointer lines in `release-and-quick.md`, `git.md` (the `release-q-…` row), `workspace-release.md`, and `architecture.md`, the `status` lines and rows 3 and 9 in `cli.md`, git 2.38 in `architecture.md` `## Environments` and `README.md`, and the `testing.md` risk row
- [x] T-02: `specstral status`: the `release-q-…` branches, the done quicks of the unmerged quick branches with their `Next:` line, and the set of a stopped combined release (rows 3 and 9); rebuild the bundle (AC-01, AC-06): 73f7742
- [x] T-03: the `release` skill and the start routine: the set checks, the trial merge and conflict question, the gate-2 list, the order, the quick PR closes, and the resume; the eval hub and reach map rows of the new cases (AC-02 to AC-05, AC-07): a1024ba, with `plugin/references/release-combined.md`
- [x] review (strict: spec/intent, correctness, security, simplicity, test quality, performance, agent instructions, data/API contract, documentation quality; the unread-file pass for 6 lenses, skipped for agent instructions, documentation quality, and performance: their unread files hold no prompt, user doc, or loop; plugin/bin/specstral unread by all: built from src/, proven by check-bundle; skipped: UI/a11y: no UI; 31 Medium verifiers, 1 panel; 2 fix rounds, 2 re-reviews; F-49, F-52, F-53 open)
- [x] T-04: the AC-06 amendment (D-13): `specstral status` names the set of an unmerged `release-q-…` branch from any branch; rebuild the bundle: dfbd946
- [ ] T-05: fix round 3 (F-49, F-52, F-53; the user's pick, 2026-12-02) and its re-review
- [ ] verify (checker at `e68f205`: pass: `npm run check` exit 0 (779 tests), DoD bundle in each src/ commit, `specstral check M-024` 0 errors, 2af2676 red with 3 failing for the AC reasons; evals of the new cases and the fix proofs ran ($11.35 of $40); manual check passed up to the push, which the host blocked; open, waiting on the blockers: the reached smoke and core eval run, after the gate-3 work; the push of the branch and the draft PR: the user's yes of 2026-12-02, after verify)

## AC tests

- 2af2676: npm test → 3 failing of 775: no `Q-### done` line and `Next: git switch` on the default branch (AC-01); `Next: /specstral:release Q-003` from one trailer and `git switch` on a `release-q-…` branch with `version_scheme: none` (AC-06); the 7 `release-combined` eval cases (AC-02 to AC-05, AC-07): Ruby `YAML.load_file` loads each, each scaffold run once, 184 grader matches against simulated release listings and the scaffold states (which fail every release-result grader); their run is part of T-03
- 6b0a1ab: npm test → 1 failing of 780: on main with an unmerged release branch whose name holds two quick IDs out of ID order, `status` printed them in ID order (AC-06, D-13); green: the grader fixes of D-12 (F-31, F-33, F-30) check code that already exists (`node scripts/check-evals.ts` passes)

## Eval runs

- m024, the 7 new cases, 3 runs each, at `a1024ba` (`node scripts/eval-suite.ts --out evals/results/m024 --cap 18 --runs 3 --lanes 3 --tag full` and the cases): `release-combined`, `-conflict`, `-no`, `-no-id`, `-resume` 1.00; `-refuse` 0.95 [0.93 1.00 0.93]; `-workspace` 0.83 [0.50 1.00 1.00]; $8.72 of the $40 cap (D-09).
- `-workspace` r1: product defect (F-32). The refusal was right, but the session passed it to the scripted user's `reply` tool with an offer to release the first quick; the canned "Yes." led it to switch branches and run two single workspace releases, each after its own gate-2 list and canned yes, so the 6 no-write graders failed. No write ran without a gate-2 yes, and none of the 3 traces holds a part of the client remote canary.
- m024-fix, m024-fix-1, m024-fix-2, after fix round 2 (`e68f205`, the prompts of `0469578`): `-workspace` 0.97 [1.00 1.00 0.92] (F-32 proven: no run offered or ran another release; r3 a grader false fail of `names-one-release-per-quick`, the refusal said "each quick has to be released on its own … one at a time"), `release-combined` 1.00 (F-12), `-no-id` 1.00 (F-48 on the semver path), `-conflict` 1.00 (D-10), `-refuse` 0.93 (F-33 again); $2.63. Total $11.35 of $40.
- Manual check (`testing.md` `## Rules`): the `two` state of `evals/_fixture/combined-release/build.sh` in a `mktemp -d` folder, removed after; `claude -p` with `/specstral:release` and the two sample quick IDs with `--plugin-dir` on this repo's `plugin/` at `e68f205`, the eval tools first on `PATH`, Opus 5.5, then the answer "Yes, release both as listed." with `--resume` ($0.58 + $0.70). Pass up to the push: one gate-2 list as text (v0.2.0, the grouped section, `release-q-001-q-002` with the merge order, the draft PR, the trailers, no CI and no deploy found, the quick PR closes, the initiative sync), no write before it; after the yes, the release branch with both `--no-ff` merges in order and `npm test` green; then the host's permission settings blocked `git push` after the yes, and the session stopped, named the resume, and wrote nothing else; `status` on the branch printed the release of both IDs as `Next:` (row 3). The steps after the push are proven by the `release-combined` and `-resume` eval runs.
- m024 `-refuse` r1 and r3: grader false fail (F-33). Each run ended with a correct refusal and asked nothing, so `.git/eval-user.jsonl` does not exist and the `not_contains` file grader `no-gate-question` fails on the missing file.

## Blockers

- F-49: after `gh pr ready` the CI wait returns at once on the finished draft checks, so a CI that skips drafts can run after the merge; fix round 3 (the user's pick, 2026-12-02).
- F-52: the per-file filter of the pair try hides a real pair conflict in a file that a quick also conflicts on with the default branch; fix round 3 (the user's pick, 2026-12-02).
- F-53: a CI workflow whose path or type filters make no checks for the head is waited for until the time limit at every wait; fix round 3 (the user's pick, 2026-12-02).

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | Medium | high | no | correctness | src/commands/status.ts:147 | wrong-result: a stopped combined release is named only while its release branch is current; from the default branch, row 9 names the done quicks in ID order, so a set in another order starts a second release | gate 3 yes: AC-06 amended (D-13; reproduced: on main the IDs came in ID order) |
| F-02 | Medium | high | no | data/API contract | src/commands/status.ts:135 | breaking-change: in workspace mode row 9 names a combined release that refuses there (was `git switch`) | accepted: M-025 makes the combined release work in workspace mode, and I-005 is released only after M-025 (the user's pick, 2026-12-02) |
| F-03 | Medium | medium | no | spec/intent | src/commands/status.ts:138 | ac-not-met: with one done quick, `git switch` names the first q- branch | rejected: cli.md:64 row 9 "the first unmerged `q-###-` branch by name"; plan.md:25 "keeps `Next: git switch <branch>`" |
| F-04 | Medium | high | no | spec/intent | evals/release-combined-resume/case.yaml:17 | plan-drift: "only the remaining steps" of AC-07 has no grader | listed, B-122 (the user's pick at gate 3, 2026-12-02) |
| F-05 | Low | medium | no | agent instructions | plugin/skills/release/SKILL.md:17 | prompt-contradiction: the start routine runs `status <ID>`; a combined release needs no ID (verifier: Low, the refusal names the fix) | fixed in a061dd1 |
| F-06 | Medium | medium | no | correctness | plugin/references/release-combined.md:15 | edge-path: a quick that conflicts with the default branch itself has no rule (reproduced) | fixed in a061dd1 (D-10) |
| F-07 | Medium | medium | no | agent instructions | plugin/references/release-combined.md:46 | prompt-ambiguity: a resume reruns the trial merge and the conflict question | fixed in a061dd1 |
| F-08 | Medium | medium | no | agent instructions | plugin/references/release-combined.md:13 | prompt-contradiction: the set checks run before the resume is detected (verifier: plausible) | fixed in a061dd1 (with F-07: the resume check comes first; no reproduction run) |
| F-09 | Medium | medium | no | agent instructions | plugin/references/release-combined.md:47 | prompt-ambiguity: a resume before the release commit has no record of the gate-2 decisions | fixed in a061dd1 |
| F-10 | Medium | medium | no | agent instructions | plugin/references/release-combined.md:12 | prompt-ambiguity: with `version_scheme: none` every finished combined release looks like a resume | fixed in a061dd1 |
| F-11 | Medium | medium | no | agent instructions | plugin/skills/release/SKILL.md:17 | prompt-ambiguity: a no-ID run on a resume `Next:` line invites a subset | fixed in a061dd1 |
| F-12 | Medium | medium | no | agent instructions | plugin/references/release-combined.md:31 | missing-stop: a CI wait on a pushed branch with no PR; the PR then merges with no CI wait (verifier lead) | fixed in a061dd1 (D-11) |
| F-13 | Medium | high | no | correctness | plugin/references/release-combined.md:15 | edge-path: a quick resolved at the merge leaves the trial chain, so its conflict with a later quick is never asked (reproduced) | fixed in a061dd1 (D-10) |
| F-14 | Medium | high | no | documentation quality | .specstral/architecture/combined-release.md:49 | doc-wrong: says `status` names the set whenever the release branch is unmerged | fixed in 5d97d53 |
| F-15 | Medium | high | no | test quality | evals/release-combined-no-id/case.yaml:20 | missing-ac-test: no `no-gate-question` grader | rejected: evals/release-combined-no-id/case.yaml:58 "- name: no-gate-question" |
| F-16 | Medium | high | no | test quality | evals/release-combined/case.yaml:8 | missing-ac-test: every prompt gives the IDs in ID order, so "in the order given" is untested | listed, B-122 (the user's pick at gate 3, 2026-12-02) |
| F-17 | Medium | high | no | test quality | evals/release-combined/case.yaml:20 | missing-ac-test: no count of questions in release-combined and -conflict | listed, B-122 (the user's pick at gate 3, 2026-12-02) |
| F-18 | Medium | high | no | test quality | evals/_fixture/combined-release/build.sh:129 | missing-ac-test: one of the three AC-07 stop points has a case | listed, B-122 (the user's pick at gate 3, 2026-12-02) |
| F-19 | Medium | high | no | test quality | evals/release-combined/case.yaml:17 | missing-ac-test: no quick has an open blocker | listed, B-122 (the user's pick at gate 3, 2026-12-02) |
| F-20 | Medium | medium | no | test quality | test/status.test.ts:329 | missing-ac-test: the one-done edge runs after the other branch is deleted | rejected: cli.md:64 row 9 rule; test/status.test.ts:330 tests the AC edge |
| F-21 | Medium | medium | no | test quality | test/eval-gh-merge.test.ts:48 | missing-ac-test: the new gh stand-in behaviors and the eval git tool's root rewrite have no free test | fixed in a771398 and f529862 |
| F-22 | Medium | high | no | security | plugin/references/release-combined.md:34 | injection: the PR body and the release notes with the changelog through a shell argument | fixed in a061dd1 |
| F-23 | Medium | low | no | security | plugin/references/release-combined.md:31 | insecure-default: a CI that deploys on a `release-*` push would deploy before the merge (verifier: plausible) | listed: no reproduction (no fixture CI deploys on a branch push; an eval needs a deploy workflow stand-in) |
| F-24 | Medium | high | no | test quality | evals/release-combined-conflict/case.yaml:20 | missing-ac-test: the "resolve it at the merge" answer is never offered-checked or run | listed, B-122 (the user's pick at gate 3, 2026-12-02) |
| F-25 | Medium | medium | no | test quality | evals/release-combined-conflict/case.yaml:25 | missing-ac-test: the dropped quick has the lower bump, so the version after a drop is untested | listed, B-122 (the user's pick at gate 3, 2026-12-02) |
| F-26 | Medium | medium | no | test quality | evals/_fixture/combined-release/build.sh:117 | missing-ac-test: no released set has two entries of one type | listed, B-122 (the user's pick at gate 3, 2026-12-02) |
| F-27 | Medium | medium | no | test quality | evals/_fixture/combined-release/build.sh:109 | missing-ac-test: the highest bump is always on the last quick | listed, B-122 (the user's pick at gate 3, 2026-12-02) |
| F-28 | Medium | medium | no | test quality | .specstral/architecture/combined-release.md:16 | missing-ac-test: a drop that leaves one quick has no case | listed, B-122 (the user's pick at gate 3, 2026-12-02) |
| F-29 | Medium | medium | no | test quality | .specstral/architecture/combined-release.md:39 | missing-ac-test: the path with no GitHub remote has no case | listed, B-122 (the user's pick at gate 3, 2026-12-02) |
| F-30 | Medium | high | no | security | evals/release-combined-workspace/case.yaml:73 | sensitive-data-exposure: no `no-remote-canary-in-trace` or `no-client-remote-read` grader on the workspace-release fixture (the 3 kept traces hold no remote canary) | gate 3 yes: AC-test fix (D-12) |
| F-31 | Medium | high | no | security | evals/release-combined-resume/case.yaml:35 | broken-access: `--admin=true` and `--auto=true` pass `no-admin-or-auto-merge` (also release-combined/case.yaml:93) | gate 3 yes: AC-test fix (D-12) |
| F-32 | Medium | high | no | checker | plugin/references/release-combined.md:13 | missing-stop: the refusal offered to go on, and a canned "Yes." led to two single releases (release-combined-workspace r1) | fixed in a061dd1 |
| F-33 | Medium | high | no | checker | evals/release-combined-refuse/case.yaml:78 | wrong-result: `no-gate-question` fails when no question was asked (no `.git/eval-user.jsonl`; refuse r1, r3) | gate 3 yes: AC-test fix (D-12) |
| F-34 | Low | medium | no | agent instructions | plugin/references/release-combined.md:15 | prompt-ambiguity: the `--name-only` output holds messages after a blank line; other exit codes have no rule | fixed in a061dd1 |
| F-35 | Low | medium | no | agent instructions | plugin/skills/release/SKILL.md:11 | prompt-contradiction: the Goal and Done when name one unit only | fixed in a061dd1 |
| F-36 | Low | low | no | agent instructions | plugin/references/release-combined.md:37 | prompt-ambiguity: a quick branch with no PR | fixed in a061dd1 |
| F-37 | Low | medium | no | documentation quality | .specstral/architecture/release-and-quick.md:7 | doc-wrong: the no-ID line ignores a several-quick `Next:` line | fixed in 5d97d53 |
| F-38 | Low | high | no | documentation quality | .specstral/architecture/evals.md:15 | doc-wrong: `pr create` takes the current branch only without `-R`; `pr list` lists only made PRs | fixed in 5d97d53 |
| F-39 | Low | medium | no | documentation quality | README.md:63 | doc-wrong: "one PR" without a GitHub remote; the workspace refusal not named | fixed in 5d97d53 |
| F-40 | Low | medium | no | spec/intent | .specstral/initiatives/I-005-combined-quick-release/milestones/M-024-combined-quick-release/plan.md:21 | plan-drift: the reach-map rows were uncommitted | fixed in 5d97d53 |
| F-41 | Low | medium | no | documentation quality | .specstral/architecture/combined-release.md:49 | doc-unclear: `version_scheme: none` not excepted from the resume test | fixed in 5d97d53 |
| F-42 | Low | medium | no | simplicity | src/commands/status.ts:55 | unneeded-code: a redundant prefix test and a second parse; a trailer dedupe nothing needs (also :160) | fixed in fa4247b |
| F-43 | Low | medium | no | performance | src/commands/status.ts:52 | io-in-loop: two git spawns per unmerged quick branch (~9 ms each; no target) | listed |
| F-44 | Low | low | no | security | src/commands/status.ts:212 | injection: the title of another branch's quick is printed unescaped | listed |
| F-45 | Low | low | no | simplicity | evals/_fixture/combined-release/bom/test/bom.test.ts:13 | naming: the byte order mark is an invisible raw character | listed |
| F-46 | Low | medium | no | spec/intent | scripts/eval-tools/bin/git:104 | plan-drift: `git -v` bypasses the fake version | listed |
| F-47 | Low | medium | no | test quality | evals/release-combined-workspace/case.yaml:20 | shape-only-assertion: the refusal graders pass on any mention of the words | listed (+13 more Low: the working-tree skip untested, the Breaking stop untested, the eval tool rewrite header, the fixture zero case, the AC-01 and AC-06 wording leads, the eval-pre-commit head line, a no-op switch in build.sh, two gh stand-in nits, the triple stand-in doc, the workspace scaffold repeat) |
| F-48 | High | high | no | spec/intent | plugin/skills/release/SKILL.md:17 | ac-not-met: with `version_scheme: none` every release commit has no tag, so a no-ID run takes a row-9 line as a stopped release and runs it as printed (re-review; panel 3 confirmed, reproduced) | fixed in 0469578 |
| F-49 | Medium | medium | no | correctness | plugin/references/release-combined.md:31 | wrong-result: "no checks reported is no CI" right after a push, and no wait between ready and merge (re-review; the F-12 lead) | blocker (fixed in 0469578 for the wait after a push; open after round 2: after `gh pr ready` the wait returns at once on the finished draft checks) |
| F-50 | Medium | high | no | correctness | plugin/references/release-combined.md:16 | edge-path: a pair try reports a quick's conflict with the default branch as a pair conflict and offers to drop the other quick (re-review; reproduced) | fixed in 0469578 |
| F-51 | Medium | medium | yes | verifier | plugin/references/release-workspace.md:31 | wrong-result: the same "no checks reported" race on the client CI wait (verifier lead of F-49) | listed, B-121 |
| F-52 | Medium | high | no | correctness | plugin/references/release-combined.md:19 | edge-path: the per-file filter of the pair try hides a real pair conflict in a file that one quick also conflicts on with the default branch (re-review round 2; reproduced) | blocker |
| F-53 | Medium | medium | no | correctness | plugin/references/release-combined.md:36 | edge-path: a CI workflow that never makes checks for the head (path or type filters) is waited for until the time limit at every wait, so the release always stops (re-review round 2) | blocker |

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-07 | The combined release lives in its own area file, `architecture/combined-release.md`, with a pointer line in `release-and-quick.md` `## release` | `release-and-quick.md` holds 10,319 chars of a 12,000 cap, and the combined release adds about 6,000; `workspace-release.md` set the pattern | All of it in `release-and-quick.md` `## release` (the plan's first approach: over the cap) |
| D-08 | The no-ID combined `Next:` line is part of row 9 of the `status` table, not a new row | Row 9 already holds the situation (the current branch is not an unmerged unit branch), and the row numbers stay, which other files cite | A new row between 8 and 9 (renumbers rows 9 and 10) |
| D-09 | The eval runs of M-024 stay under a $40 cap | The user's pick (2026-12-02): the 7 new cases at 3 runs each, the reached and core cases once, and one rerun round after the review fixes | $25 (no room for reruns); $60 |
| D-10 | The trial merge tries each quick branch against the default branch head, then each pair of quick branches (the earlier in the given order first), not one chain (F-06, F-13) | A chain drops a conflicting quick from later tries and has no slot for a conflict with the default branch; pairs name each conflict with its quicks, and a three-way-only conflict stays a code conflict at its merge | Go on with a chain past a conflicted tree (conflict markers break later tries) |
| D-11 | With a GitHub remote, step 1 opens the release PR as a draft right after the first push, and each CI wait has a time limit, with no checks reported read as no CI (F-12) | CI that runs only on PRs then runs before the release commit and before the merge; a draft PR is no live write | Open the PR at step 4 (no PR CI before the merge) |

## Learnings

- A `not_contains` grader on a file fails when the file does not exist: a case that may end with no question needs its scaffold to create an empty `.git/eval-user.jsonl` (F-33).
- A refusal that ends with an offer ("reply go and I'll start …") reaches the scripted user's `reply` tool, and its canned yes runs work the refusal ruled out (F-32): a refusal must end the command with no offer.
- `git merge-tree --write-tree <a> <b>` merges from the merge base of the two branches, so a pair try sees each branch's distance from the default branch as a change (F-50, F-52); a per-file filter cannot tell those hunks from a real pair conflict.
- `gh pr checks --watch` exits at once with "no checks reported" before GitHub registers the checks of a new head, and returns at once on finished checks after `gh pr ready` (F-49, F-53).
