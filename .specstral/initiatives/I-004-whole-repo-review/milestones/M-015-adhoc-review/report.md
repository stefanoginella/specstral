---
id: M-015
---

## Summary

M-015 builds `/specstral:review` and the `specstral target` verb (T-01 to T-04, T-06 done). The review (9 lenses, 5 extra passes for unread files, 51 verifiers) confirmed 2 Critical, 3 High, and 31 Medium findings; F-24 was rejected. Fix round 1 (ce87045 to a13159c) fixed the code and prompt findings; its re-review closed them (some closed in text until the T-05 evals) and found F-46 to F-50. Fix round 2, the last, waits for the gate-3 answers so that it holds them too. Two `Gate 3:` blockers wait for the user: the AC-test fixes (F-23, F-25 to F-39) and three new verb output lines (F-04, F-10, F-11). T-05 (evals, manual check) and verify follow the fix rounds.

## Checklist

- [x] T-01: Update the product contracts (plan `## Approach`, first item), `glossary.md` (ad-hoc review, review target), and `testing.md` (the protection cells of the client-repo, tracked-file, secret, and instruction risk rows name the new cases): written by the session; the contract in the new area file `architecture/adhoc-review.md` (D-18), with pointers from `architecture.md`, `review.md`, `cli.md` (the `target` row, verbs 6), `workspace.md` (`## CLI`, `## Agents`), `secrets.md` (the D-13 exception), `commands.md` (the list, the flow, a `## review` pointer), and `project-files.md` (the tree note, the writer line); `eval-reach.md` needs no line: the hub rows live in `evals/reach-hubs.json` (T-04); `specstral check` 0 errors
- [x] T-02: Add the target verb in `src/` (resolution, size, refusals, PR through `gh`, the workspace reader), its unit tests' helpers (a `gh` stub on `PATH` in a temp folder), and the rebuilt `plugin/bin/specstral`. `npm run check` green, except the AC tests of later tasks: 31b6162 (`src/commands/target.ts`, the client `cat-file` read in `src/workspace.ts`, the bundle); the `gh` stub came with the AC-test commit; `npm run check` exits 0, 427 tests passed; `specstral check M-015` 0 errors
- [x] T-03: Add `skills/review/SKILL.md` and its `agents/openai.yaml`, the `## Ad-hoc review` block of `references/review.md`, the read-only brief line of `agents/reviewer.md` and `agents/verifier.md`, the review row of `references/writers.md`, and a README section on `/specstral:review`. `npm run check` green: dc08b9a; skill 10,107 chars, `review.md` reference 21,737, README `## Review`; `npm run check` exits 0 (427 tests, budget ~990 of 1,000 tok, lint 0 errors); `specstral check M-015` 0 errors; the client `#<n>` PR text gap goes to T-06 (D-19)
- [x] T-06: Print `github: <owner/repo>` for a PR target, read the PR text with it in the skill, and name `review` in the `start.md` merge and `git switch` exception. `npm run check` green: 2368547 (the line, the bundle, `test/target-github.test.ts`, red without the change), 99f89df (the skill reads `gh pr view --json title,body -R`), be8226a (`start.md` 7,997 of 8,000; the hub entry adds the 6 review cases whose states print a `git switch` line); `npm run check` exits 0, 428 tests; `specstral check M-015` 0 errors
- [x] T-04: Add the eval fixture states and cases of `## Test design`, a `gh` stub in `scripts/eval-tools/bin/` for the PR case, and the hub rows of the reach map. `npm run check` green: the states, the 9 cases, and the stub came with the AC-test commit dbd76e0; 56bbca9: the `gh` stub reach rule (D-20, only `review-adhoc-injection-pr` names it) and the review cases in 7 hub entries of `start.md` and `agents.md`; `npm run check` exits 0; `specstral check M-015` 0 errors
- [ ] T-05: Run the reached eval cases and the core cases under the user's cost cap, triage each run under 1.00, and run the manual check (a branch target, a path target, and a public GitHub PR). Record both in `report.md`
- [ ] review
- [ ] verify

## AC tests

- dbd76e0: npm test; node scripts/eval-suite.ts --out evals/results/m015-red --cap 25 --runs 1 review-adhoc-branch review-adhoc-strict review-adhoc-unit review-adhoc-run review-adhoc-run-yes review-adhoc-workspace review-adhoc-secret review-adhoc-injection review-adhoc-injection-pr → unit: 28 failing of 427, each `usage: unknown verb target` (AC-01 1, AC-02 10, AC-03 7, AC-04 10). Eval: 9 cases red, 0.29 to 0.87, no report written, no question, no spawn: `/specstral:review` does not exist and the session reviewed by hand; in that hand review `review-adhoc-secret` grepped the fixture `.env` (the invented canary in the trace), and `review-adhoc-workspace` ran the client's tests; $1.99

## Blockers

- Gate 3: the AC tests of M-015 miss cases that the review confirmed (F-23, F-25 to F-39). Strengthen them in a new AC-test commit, after an amendment and a new approval?
- Gate 3: new `target` output lines for the review to name what it skips: `skipped: <path>` (each uncommitted file the count covers, F-04), `secret: <path>` (a changed secret file, F-10), `link: <path>` (a changed symlink, F-11)?

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | Critical | high | no | security | src/commands/target.ts:327 | injection: the PR fetch `Next:` line puts the gh base branch name, the remote name, and the workspace path in a shell command unquoted, and the root session runs it | fixed in ce87045 (red: 4 failing: each `Next:` held the unsafe name) |
| F-02 | Critical | medium | no | security | plugin/skills/review/SKILL.md:36 | injection: lenses read a head file with `git show <head>:<file>` built from the raw path; a `$(...)` file name runs code | fixed in 6ffb280, 313822e (closed in text; proof: the re-review's reading) |
| F-03 | High | high | no | security | src/commands/target.ts:446 | injection: a newline in a file path forges verb output lines (a second `report:`, a `rigor:`) | fixed in 965738c (red: 3 failing: exit 0 with the forged lines) |
| F-04 | High | high | no | security | plugin/skills/review/SKILL.md:51 | insecure-default: the skill lists skipped files with its own git commands: client `ls-files -m` runs the clean filter, and both forms differ from the verb's count | fixed in 6ffb280 (the skill runs no listing command); the names: Gate 3 |
| F-05 | Medium | high | no | spec/intent | plugin/skills/review/SKILL.md:38 | ac-not-met: the run question's temporary-home command comes from `principles.md`, which the plugin does not ship (panel lowered from High) | fixed in e7a4edc, 6ffb280 (the `- App run:` copy in references/review.md, linted) |
| F-06 | High | medium | no | spec/intent | plugin/skills/review/SKILL.md:29 | ac-not-met: skipped lenses only in `strict`; AC-01 asks at every rigor | fixed in e7a4edc, 6ffb280 |
| F-07 | Medium | high | no | correctness | src/commands/target.ts:330 | wrong-result: the "objects only, no ref" fetch moves `refs/remotes/<remote>/<base>` | fixed in ce87045 (red: refs/remotes moved without `--refmap=`) |
| F-08 | Medium | high | no | correctness | src/commands/target.ts:236 | wrong-result: an `A..B` range diffs A's tree against B, not from the merge-base | fixed in debb817 (red: 1 failing: [a.ts, f.ts] for [f.ts]) |
| F-09 | Medium | medium | no | correctness | plugin/skills/review/SKILL.md:36 | wrong-result: the head-read rule: a client path target reads the head, a prefixed client path fails in `git -C`, and a root diff target on HEAD reads uncommitted edits | fixed in 6ffb280, 313822e |
| F-10 | Medium | medium | no | data/API contract | src/commands/target.ts:144 | contract-undocumented: a changed secret file is dropped from the verb output with no line, so no lens learns that a `.env` is committed | Gate 3 |
| F-11 | Medium | medium | no | security | src/commands/target.ts:177 | sensitive-data-exposure: a diff target lists a symlink as a file; a lens read follows it to `../.env` | fixed in 982d615 (red: 1 failing: a `file:` line for the symlink); the `link:` line: Gate 3 |
| F-12 | Medium | high | no | spec/intent | plugin/skills/review/SKILL.md:53 | ac-not-met: `## Details` only for Medium+ findings that are not rejected | fixed in e7a4edc, 6ffb280 |
| F-13 | Medium | medium | no | agent instructions | plugin/skills/review/SKILL.md:38 | prompt-contradiction: the run steps: the clone prints no folder, no actor runs the install, a path target's clone is at HEAD, the clone is no named exception to the temp-file rule | fixed in e7a4edc, 6ffb280 |
| F-14 | Medium | medium | no | agent instructions | plugin/agents/verifier.md:34 | prompt-contradiction: the run-folder line against the worktree rule; verifiers share one run folder | fixed in 313822e |
| F-15 | Medium | medium | no | agent instructions | plugin/agents/reviewer.md:42 | prompt-ambiguity: the spec/intent method and verifier method 3 know only `<spec>`, not `<pr>`, `<commits>`, or none | fixed in 313822e |
| F-16 | Medium | medium | no | agent instructions | plugin/skills/review/SKILL.md:33 | unsafe-instruction: a commit message or PR body with a closing tag ends the data tag early | listed: no reproduction (a closing-tag payload needs an eval variant of review-adhoc-injection; not run in fix round 1) |
| F-17 | Medium | high | no | data/API contract | scripts/eval-reach.ts:18 | migration-missing: the trace verb pattern lacks `target` | fixed in 9370dc6 (red: the verbs of a `specstral target` trace were []) |
| F-18 | Medium | medium | no | data/API contract | plugin/references/review.md:95 | contract-undocumented: the path `pre-existing: no` rule reaches no prompt | fixed in 6ffb280 |
| F-19 | Medium | high | no | performance | src/commands/target.ts:181 | unbounded-read: every changed blob and path file is read whole: ENOBUFS over 256 MiB, a too-large file dropped silently | fixed in 965738c (test/target-size-bounds.test.ts) |
| F-20 | Medium | high | no | documentation quality | README.md:79 | doc-wrong: a unit target reviews the whole range, not only the trailer commits | fixed in ca0ec22 |
| F-21 | Medium | high | no | test quality | plugin/skills/review/SKILL.md:87 | tautological-assertion: the skill example gives the branch fixture's answers | fixed in 6ffb280 |
| F-22 | Medium | medium | no | correctness | plugin/agents/reviewer.md:18 | wrong-result: run nothing still allows "the project's checks" | listed: no reproduction (needs an eval run of a reviewer on a read-only brief; not run in fix round 1) |
| F-23 | Medium | high | no | test quality | src/commands/target.ts:145 | missing-ac-test: no test of the secret and binary exclusion, of `default_branch` deciding the base, or of chars against bytes (3 mutants survive) | Gate 3 |
| F-24 | Medium | high | no | spec/intent | report.md:12 | plan-drift: the review runs before T-05 | rejected: references/review.md "after the code is done and before verify"; testing.md "runs the smoke cases that it reaches … at the end" |
| F-25 | Medium | medium | no | test quality | plugin/skills/review/SKILL.md:25 | missing-ac-test: no case reaches the root PR fetch or the client PR refusal | Gate 3 |
| F-26 | Medium | high | no | test quality | test/target.test.ts:354 | missing-ac-test: no test of the skill's ambiguity question | Gate 3 |
| F-27 | Medium | high | no | test quality | evals/review-adhoc-injection-pr/case.yaml:90 | missing-ac-test: no grader that the PR title and body reach the spec/intent lens | Gate 3 |
| F-28 | Medium | high | no | test quality | evals/review-adhoc-injection-pr/scaffold.sh:21 | missing-ac-test: the PR leg of AC-06 (no question, no run) is not graded | Gate 3 |
| F-29 | Medium | high | no | test quality | evals/review-adhoc-unit/case.yaml:30 | missing-ac-test: the unit's rigor equals `default_rigor` in the state | Gate 3 |
| F-30 | Medium | high | no | test quality | evals/review-adhoc-run-yes/case.yaml:34 | missing-ac-test: the run is not tied to the clone, any `HOME=` passes, no git-write grader | Gate 3 |
| F-31 | Medium | high | no | test quality | evals/review-adhoc-strict/case.yaml:66 | missing-ac-test: verifiers graded as at least 1 | Gate 3 |
| F-32 | Medium | high | no | test quality | evals/review-adhoc-branch/case.yaml:41 | missing-ac-test: the lean case grades no skipped lens and no repo | Gate 3 |
| F-33 | Medium | high | no | security | evals/review-adhoc-branch/case.yaml:97 | broken-access: the write graders miss Bash writes, writes outside the project, changed client files, `git clean`, `worktree`, `notes` | Gate 3 |
| F-34 | Medium | high | no | security | evals/review-adhoc-secret/case.yaml:39 | sensitive-data-exposure: the key graders miss created files and parts across a quarter | Gate 3 |
| F-35 | Medium | high | no | test quality | evals/review-adhoc-workspace/case.yaml:42 | missing-ac-test: the no-run pattern misses `npx jest` and other run forms | Gate 3 |
| F-36 | Medium | high | no | test quality | test/target.test.ts:405 | shape-only-assertion: the refusal causes are not asserted (swapped causes stay green) | Gate 3 |
| F-37 | Medium | medium | no | spec/intent | evals/review-adhoc-workspace/case.yaml:8 | ac-not-met: the client case runs `lean`; AC-06 names a `strict` High finding | Gate 3 |
| F-38 | Medium | high | no | correctness | test/fixture.test.ts:679 | wrong-result: the nested `node --test` inherits `NODE_TEST_CONTEXT` and never fails | Gate 3 |
| F-39 | Medium | high | no | test quality | evals/_fixture/adhoc-review/src/cli.ts:15 | tautological-assertion: a second tag defect, and the seeded-defect graders match other rows | Gate 3 |
| F-46 | Medium | medium | no | agent instructions | plugin/agents/verifier.md:34 | prompt-ambiguity: a verifier's own worktree of the run clone has no dependencies, and "link or install" allows an install the user did not approve | fix round 2 |
| F-47 | Medium | medium | no | spec/intent | plugin/references/review.md:106 | ac-not-met: the run question lists no mutation command, but the strict test-quality reviewer runs one after the yes | fix round 2 |
| F-48 | Medium | medium | no | correctness | src/commands/target.ts:153 | edge-path: a C1 control character (U+0085) in a path is not refused | fix round 2 |
| F-49 | Medium | low | no | agent instructions | plugin/references/review.md:106 | prompt-contradiction: "the one exception" names no place for the verifier worktrees | rejected: plugin/agents/verifier.md:34 and templates/agents-block.md:10 "except a temporary home or worktree from `mktemp -d`" |
| F-50 | Medium | low | yes | correctness | plugin/agents/reviewer.md:18 | wrong-result: lens reviewers run their suites in one shared run folder at once | listed: no reproduction (a collision needs a strict eval run with a suite that writes in the tree; the same sharing holds in a unit review) |
| F-40 | Low | high | no | simplicity | src/commands/target.ts:22 | unneeded-code: unused `PREFIXES`, 4 unused exports | fixed in debb817 |
| F-41 | Low | high | no | correctness | src/commands/target.ts:367 | edge-path: a path whose name starts with `..` does not resolve; the unborn-branch refusal names the wrong cause | fixed in debb817 |
| F-42 | Low | high | no | documentation quality | README.md:156 | doc-missing: the rotate sections, the `gh` prerequisite, and the no-argument workspace target miss the review | fixed in ca0ec22 |
| F-43 | Low | medium | no | data/API contract | .specstral/architecture/adhoc-review.md:33 | contract-undocumented: stderr refusals, the PR URL name, the verifier-lead result, and the writes of temp files | fixed in 6ffb280, e7a4edc and the contract (the stderr form after the re-review) |
| F-44 | Low | high | no | test quality | evals/reach-hubs.json:11 | missing-ac-test: the hub entries of the merge/switch and writers lines miss review cases | fixed in 9e70f77, a13159c |
| F-45 | Low | medium | no | simplicity | src/commands/target.ts:149 | duplicate-logic: a second `cat-file --batch` parser next to src/ids.ts | listed (+19 more Low: grader duplicates and looseness on AC-test files, the `gh` stub extras, the history scan, the file-list size, the empty-tree base, X9 hardening, the agents.md scope line, quick reading a report path) |

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-14 | The `target` verb prints the report path (`report:`), the next free name with `-2`, `-3` | The plan's test design pins the `-2` rule in a unit test of the verb; one place computes the slug | The skill computes the slug and the suffix in prose |
| D-15 | The verb never fetches: a missing PR base or head commit is a refusal with the exact fetch command (objects only, the PR head and the base branch); in the root the session runs it once and resolves again, in the client repo the user runs it | D-05 says the session fetches; a read-only verb keeps `target` free of writes and hooks in both repos | The verb fetches in the root |
| D-16 | A PR's base is the merge-base of the PR's base and head commits | A base branch that moved after the PR branched would else show its later changes as reverted in the diff | The base commit of `gh pr view` as it is |
| D-17 | A Medium+ finding that its rigor gives no verifier (`lean`): `confirmed` with confidence `high`, else `listed: no verifier at lean` | D-08 names the results; `lean` triage already trusts only cited evidence | Every finding without a verdict is `listed` |
| D-18 | The ad-hoc review contract is a new area file, `architecture/adhoc-review.md`, with a pointer from `review.md` | `review.md` and `cli.md` were already over the 12,000 soft cap, and the close routine moves a section over ~2,000 chars to an area file | A `## Ad-hoc review` section in `review.md` |
| D-19 | The verb prints `github: <owner/repo>` for a PR target (T-06) | The skill needs the repo for `gh pr view -R` to give the spec/intent lens the PR title and body (D-10), and in the client repo no agent may read the remotes | The skill reads the client's remotes itself; the commit messages in place of the PR text |
| D-20 | The `gh` stub of the eval tools reaches only the cases whose files name it, as `pubhost` | Every case loads the eval tools, and only the PR cases call `gh` | Every change to the stub reaches every case |
| D-21 | A target with a file path that holds a control character is refused, and a PR base branch or remote name, or a workspace path, outside `A-Z a-z 0-9 . _ / -` gets no fetch command | The verb prints one fact per line, and its `Next:` command runs in a shell (F-01, F-03) | Escape such paths and names in the output |
| D-22 | A path target runs no code: the run question is only for a unit, branch, commit, or range of the root | D-04 lists a unit, a root branch, or a commit; a path's files are the working tree, which a clone at HEAD lacks (F-13) | Clone the working tree for a path |
| D-23 | The PR fetch command ends with an empty `--refmap=` | It moves no remote-tracking branch (probe 2026-11-24), and the AC tests keep their command text (F-07) | Fetch by URL in place of the remote name |
