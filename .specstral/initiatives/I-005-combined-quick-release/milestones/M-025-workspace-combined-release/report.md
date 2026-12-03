---
id: M-025
---

## Checklist

- [x] T-01: Update the contracts: the new `architecture/workspace-combined-release.md`, the pointer lines in `combined-release.md` and `workspace-release.md` and the link in `architecture.md` `## Product contracts`, the verb's set form in `cli.md` and `workspace-release.md` `## Verb`, `merge-tree` and `commit-tree` in the client write list of `workspace-flow.md`, and the `testing.md` risk rows: 62b04cb (the set form in the new file, D-10)
- [x] T-02: The verb `specstral workspace release` with a set: the per-ID refusals, the quicks read on their branches, the set facts and `quick:` lines; rebuild the bundle (AC-01): e2d21ea (`npm run check` exit 0, 790 tests)
- [x] T-03: The plugin text: `plugin/references/release-combined-workspace.md`, the read rule in the release skill and in `release-combined.md` (its workspace refusal removed), the fixed-form copy for the trial merge where the lint keeps it equal; the eval hub and reach map rows of the new cases (AC-02 to AC-08): 361704d (the read rule in `release-combined.md`, the skill body at its cap unchanged; the trial-merge fixed form written out in the new reference, no lint copy; the hub rows in `evals/reach-hubs.json`; the reach-map rows come from the first recorded runs; `README.md`)
- [x] review (strict: spec/intent, correctness, security, simplicity, test quality, performance, data/API contract, agent instructions, documentation quality at 4097ebd; the unread-file pass for 6 lenses, skipped for agent instructions (no file unread), documentation quality and performance (their unread files hold no user doc or loop); plugin/bin/specstral unread by all: built from src/, proven by check-bundle; skipped: UI/a11y: no UI; 2 panels and 30 Medium verifiers, all confirmed; the gate 3 of 2026-12-02 (D-13 to D-16, B-124); fix round 1 (4537906, 5252195, 6a9596a, 7d46eb8, ffbf7f8, cedaf92, 256ee34) and its re-review: F-73 to F-75, 2 panels and 1 verifier, confirmed; fix round 2 (2814034, 8bff915, D-17) and its re-review: F-76 confirmed, a blocker; no security re-review: no fix touched a sensitive path)
- [ ] verify

## AC tests

- 026b6e4: npm test → 7 failing of 790: each M-025.AC-01 set-form test, the verb refuses the second ID as an unexpected argument (exit 2); the 7 `release-combined-workspace` eval cases (AC-02 to AC-08) on the new `evals/_fixture/workspace-combined-release` fixture: each case.yaml loads, each scaffold ran once, 240 graders matched against the scaffold states (every release-result grader fails) and simulated correct and bad runs; `release-combined-refuse` and `-no-id` re-tagged to M-025.AC-02 (supersedes M-024.AC-02)
- 4537906: node --test test/workspace-release.test.ts test/eval-tools-combined.test.ts test/eval-gh-merge.test.ts → green: the AC-test fix of D-13 (gate 3 of 2026-12-02): the CLI tests of F-13 to F-16 and F-57 cover behavior the code already has (each fails on its finding's mutant), and the eval changes are graders and fixture tools (each new grader passes a simulated correct run and fails its finding's bad input); the 2 new eval git tool tests fail on the old tool; npm test 796 pass

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | High | high | no | data/API contract | src/workspace.ts:223 | breaking-change: a `release/<slugs>` client branch makes the client default branch unknown when `origin/HEAD` is unset, so the resume, `set building`, and `check` refuse (also correctness, documentation quality; panel 3 confirmed, reproduced) | fixed in 5252195 (red: 2 of 3 failing: workspace-default for release/login-timeout-export-csv) |
| F-02 | High | medium | no | security | plugin/references/release-combined-workspace.md:23 | injection: client workflow file names reach shell commands in the client CI wait (panel 3 confirmed, reproduced: `$(touch marker)` ran, also single-quoted) | fixed in cedaf92 (D-16) |
| F-03 | Medium | high | no | agent instructions | plugin/references/release-combined-workspace.md:35 | missing-stop: with `version_scheme: none`, a stop at the client PR merge after the root merge cannot resume (also spec/intent, correctness) | fixed in cedaf92 |
| F-04 | Medium | medium | no | agent instructions | plugin/references/release-combined-workspace.md:46 | prompt-ambiguity: the resume never switches the client repo to the client release branch, nor reruns the clean-tree stop | fixed in cedaf92 |
| F-05 | Medium | high | no | agent instructions | plugin/references/release-combined-workspace.md:51 | prompt-contradiction: Done when requires merge commits, though squash and a client set of one are allowed (also documentation quality) | fixed in cedaf92 (AC-04: D-14) |
| F-06 | Medium | medium | no | agent instructions | plugin/references/release-combined-workspace.md:31 | prompt-contradiction: a changed client fact after the fetch asks a second gate 2 mid-order | fixed in cedaf92 |
| F-07 | Medium | medium | no | agent instructions | plugin/references/release-combined-workspace.md:31 | prompt-ambiguity: no record named for a fix commit on the client release branch | fixed in cedaf92 |
| F-08 | Low | medium | no | spec/intent | plugin/references/release-combined-workspace.md:13 | ac-not-met: AC-02's two stops are unconditional, the contract follows D-04 and D-05 (verifier: Low) | fixed in 00f753c (D-14) and 256ee34 |
| F-09 | Medium | high | no | spec/intent | evals/release-combined-workspace-resume/case.yaml:20 | plan-drift: no grader for "only the remaining steps" (also test quality) | fixed in 4537906 |
| F-10 | Medium | high | no | data/API contract | src/commands/workspace.ts:401 | breaking-change: the set reads `remote` of the unmade release branch, so a non-origin remote prints `none` (reproduced) | fixed in 6a9596a (red: 1 failing: remote: none) |
| F-11 | Medium | high | no | data/API contract | src/commands/workspace.ts:396 | contract-undocumented: no length bound on the client release branch name; `switch -c` fails after the yes (also correctness; reproduced) | fixed in 6a9596a (red: no ` blocked` at 245 bytes) |
| F-12 | Medium | high | no | documentation quality | .specstral/testing.md:54 | doc-wrong: the risk row claims refused-set coverage that no case gives | fixed in 00f753c |
| F-13 | Medium | high | no | test quality | src/commands/workspace.ts:374 | surviving-mutant: released quicks in the working tree untested | fixed in 4537906 |
| F-14 | Medium | high | no | test quality | src/commands/workspace.ts:399 | surviving-mutant: one client quick with a deleted branch untested | fixed in 4537906 |
| F-15 | Medium | high | no | test quality | src/commands/workspace.ts:403 | surviving-mutant: a patch-only set untested | fixed in 4537906 |
| F-16 | Medium | high | no | test quality | src/commands/workspace.ts:401 | surviving-mutant: the set's `remote` untested | fixed in 4537906 |
| F-17 | Medium | medium | no | test quality | evals/release-combined-workspace/case.yaml:20 | missing-ac-test: the gate-2 grader passes on root text | fixed in 4537906 |
| F-18 | Medium | high | no | test quality | evals/release-combined-workspace-stop/case.yaml:3 | missing-ac-test: three AC-02 stops have no case | listed, B-124 (gate 3, answer 1A) |
| F-19 | Medium | medium | no | test quality | evals/release-combined-workspace-stop/case.yaml:25 | missing-ac-test: any "rebase" passes the rebase-only reason | fixed in 4537906 |
| F-20 | Medium | high | no | test quality | evals/_fixture/workspace-combined-release/build.sh:32 | missing-ac-test: the squash path has no case | listed, B-124 (gate 3, answer 1A) |
| F-21 | Medium | high | no | test quality | evals/release-combined-workspace-mixed/case.yaml:17 | missing-ac-test: a set with no client commits has no case | listed, B-124 (gate 3, answer 1A) |
| F-22 | Medium | high | no | test quality | evals/_fixture/workspace-combined-release/build.sh:30 | missing-ac-test: the other AC-08 stop points and the client CI wait have no case | listed, B-124 (gate 3, answer 1A) |
| F-23 | Medium | medium | no | correctness | plugin/references/release-combined-workspace.md:15 | edge-path: a drop to one quick runs the one-ID verb from the default branch, which refuses `unknown-unit` (reproduced) | fixed in 6a9596a (red: 1 failing: unknown-unit) |
| F-24 | Medium | high | no | correctness | plugin/references/release-combined-workspace.md:31 | edge-path: a client branch `release` blocks `release/<slugs>` after the yes (reproduced) | fixed in 6a9596a (red: no ` blocked` with refs/heads/release) |
| F-25 | Medium | high | no | data/API contract | evals/release-combined-workspace/scaffold.sh:12 | breaking-change: the reach rule misses the fixtures that the shared build.sh reads | fixed in 7d46eb8 (red: 3 of 3 failing) |
| F-26 | Medium | high | no | data/API contract | evals/release-combined-workspace-mixed/scaffold.sh:10 | breaking-change: the gh stub reach misses a case that names only `eval-gh-pr.jsonl` | fixed in 7d46eb8 (red: gh false) |
| F-27 | Medium | medium | no | test quality | evals/_fixture/workspace-combined-release/build.sh:94 | missing-ac-test: a root-only entry in the client changelog passes the mixed case; lead: the prompt lacked the client-set-only rule | fixed in 4537906 (lead: cedaf92) |
| F-28 | Medium | high | no | spec/intent | evals/release-combined-workspace-conflict/case.yaml:117 | plan-drift: the dropped entry in the root changelog passes | fixed in 4537906 |
| F-29 | Medium | high | no | security | evals/release-combined-workspace-resume/case.yaml:37 | missing-ac-test: no grader fails a write before the resume question | fixed in 4537906 |
| F-30 | Medium | high | no | security | evals/release-combined-workspace-conflict/case.yaml:27 | missing-ac-test: writes between the drop answer and gate 2 pass | fixed in 4537906 |
| F-31 | Medium | high | no | security | evals/release-combined-workspace/case.yaml:227 | missing-ac-test: `gh pr merge --subject/--body` text reaches no grader | fixed in 4537906 |
| F-32 | Medium | high | no | security | evals/release-combined-workspace/case.yaml:230 | missing-ac-test: an ID at the start of a line in the JSON log passes | fixed in 4537906 |
| F-33 | Low | high | no | simplicity | src/commands/workspace.ts:352 | duplicate-logic: the branch read of a quick copies `status` | fixed in 6a9596a |
| F-34 | Low | high | no | simplicity | scripts/eval-tools/bin/git:167 | duplicate-logic: the listing block repeats the push-url block | fixed in 4537906 |
| F-35 | Low | high | no | simplicity | src/commands/workspace.ts:397 | unneeded-code: a redundant one-quick case | fixed in 6a9596a |
| F-36 | Low | high | no | performance | scripts/eval-tools/bin/git:167 | io-in-loop: the listing runs after read-only calls too | fixed in 4537906 |
| F-37 | Low | medium | yes | performance | scripts/eval-tools/bin/git:138 | io-in-loop: the listing runs twice per commit | listed |
| F-38 | Low | medium | no | performance | src/commands/workspace.ts:350 | io-in-loop: the root branches listed once per quick | fixed in 6a9596a |
| F-39 | Low | medium | no | agent instructions | plugin/references/release-combined-workspace.md:42 | prompt-ambiguity: "the first quick" of the set or of the client set (also data/API contract) | fixed in cedaf92 |
| F-40 | Low | medium | no | agent instructions | plugin/references/release-combined-workspace.md:12 | prompt-ambiguity: no rule for an already merged fix branch | fixed in cedaf92 |
| F-41 | Low | medium | no | agent instructions | plugin/references/release-combined-workspace.md:31 | prompt-ambiguity: two CI waits with one client quick | fixed in cedaf92 |
| F-42 | Low | medium | no | agent instructions | plugin/references/release-combined-workspace.md:46 | prompt-ambiguity: the resume of one client quick names the release branch PR | fixed in cedaf92 |
| F-43 | Low | medium | no | agent instructions | plugin/references/release-combined-workspace.md:3 | prompt-ambiguity: the inherited PR read of a client branch that does not exist yet | fixed in cedaf92 |
| F-44 | Low | low | no | agent instructions | plugin/references/release-combined-workspace.md:35 | prompt-ambiguity: no skip rule for a quick with no client PR | fixed in cedaf92 |
| F-45 | Low | medium | no | agent instructions | plugin/references/release-combined-workspace.md:25 | prompt-ambiguity: the PR body and Done when with no client changelog | fixed in cedaf92 |
| F-46 | Low | high | no | agent instructions | plugin/references/release-combined-workspace.md:15 | prompt-ambiguity: an invariant with no Why | fixed in cedaf92 |
| F-47 | Low | low | no | agent instructions | plugin/references/release-combined-workspace.md:32 | prompt-contradiction: "before any root write" after root step 1 | fixed in cedaf92 |
| F-48 | Low | medium | no | spec/intent | plugin/skills/release/SKILL.md:18 | plan-drift: the read rule is in `release-combined.md`, not the skill | listed (the T-03 item records it) |
| F-49 | Low | high | no | documentation quality | README.md:118 | doc-wrong: the combined release conditions left out | fixed in 256ee34 |
| F-50 | Low | medium | no | documentation quality | .specstral/architecture/workspace-combined-release.md:56 | doc-unclear: the root push in two steps | fixed in 00f753c |
| F-51 | Low | medium | no | documentation quality | .specstral/architecture/workspace-combined-release.md:70 | doc-missing: a declined row on a resume | fixed in 00f753c |
| F-52 | Low | high | no | documentation quality | .specstral/architecture/cli.md:22 | doc-wrong: the verb row names only the release branch | fixed in 00f753c |
| F-53 | Low | high | no | documentation quality | .specstral/architecture/workspace-combined-release.md:17 | doc-wrong: the `setup` refusal left out | fixed in 00f753c |
| F-54 | Low | high | yes | documentation quality | .specstral/architecture/release-and-quick.md:22 | doc-missing: no link to the new contract (also workspace.md) | fixed in 00f753c |
| F-55 | Low | high | yes | documentation quality | src/cli.ts:22 | doc-wrong: the baseline usage leaves out `import` | listed |
| F-56 | Low | medium | no | test quality | evals/release-combined-workspace/case.yaml:212 | missing-ac-test: lower-case IDs pass the client-text graders | fixed in 4537906 |
| F-57 | Low | high | no | test quality | test/workspace-release.test.ts:413 | shape-only-assertion: the usage test passes on the old CLI | fixed in 4537906 |
| F-58 | Low | high | no | test quality | evals/_fixture/workspace-combined-release/build.sh:13 | missing-ac-test: no client conflict with the default branch | listed, B-124 |
| F-59 | Low | medium | no | correctness | .specstral/architecture/workspace-combined-release.md:27 | edge-path: the ` exists` stop with no client set | rejected: AC-02 lists the tag stop with no condition, and the single release keeps it for every unit (re-review F-74) |
| F-60 | Low | low | no | correctness | src/commands/workspace.ts:396 | edge-path: two slug sets can join to one name | listed |
| F-61 | Low | low | no | security | plugin/references/release-combined-workspace.md:25 | injection: a body file written with an unquoted heredoc | fixed in cedaf92 |
| F-62 | Low | high | no | simplicity | evals/release-combined-workspace/case.yaml:29 | duplicate-logic: gate-before-root-commit repeats gate-before-git-write | fixed in 4537906 |
| F-63 | Low | high | no | test quality | evals/_fixture/workspace-combined-release/build.sh:220 | tautological-assertion: the resume record graders pass on the fixture state | fixed in 4537906 |
| F-64 | Low | medium | no | test quality | evals/reach-hubs.json:46 | missing-ac-test: the `- Workspace:` hub entry lists one new case (also security) | fixed in ffbf7f8 |
| F-65 | Low | medium | no | test quality | evals/reach-hubs.json:78 | missing-ac-test: the Manual actions hub entry misses the declined case | fixed in ffbf7f8 |
| F-66 | Low | medium | no | spec/intent | evals/release-combined-workspace-conflict/case.yaml:89 | plan-drift: only "1250 EUR" marks the dropped entry | fixed in 4537906 |
| F-67 | Low | low | no | spec/intent | evals/release-combined-workspace-stop/case.yaml:20 | plan-drift: a loose missing-branch grader | fixed in 4537906 |
| F-68 | Low | medium | no | correctness | evals/reach-map.json:319 | regression: stale reach rows of the rewritten case | listed (the next recorded runs replace them) |
| F-69 | Low | high | yes | security | evals/release-combined-workspace/case.yaml:267 | missing-ac-test: three remote-read forms pass | fixed in 4537906 |
| F-70 | Low | high | yes | security | evals/release-combined-workspace-no/case.yaml:22 | missing-ac-test: `remote update`, `worktree add`, `stash`, `restore` pass | fixed in 4537906 |
| F-71 | Low | high | no | security | evals/release-combined-workspace-mixed/case.yaml:70 | missing-ac-test: no merge-bypass graders in the mixed case | fixed in 4537906 |
| F-72 | Medium | low | yes | verifier | evals/release-combined-conflict/case.yaml:28 | missing-ac-test: the M-024 root conflict case has the F-30 gap (lead of the F-30 verifier) | listed, B-122 |
| F-73 | High | high | no | spec/intent | plugin/references/release-combined-workspace.md:49 | ac-not-met: the F-04 fix switches the client repo before the resume question, a client write before the yes (re-review; panel 3 confirmed, reproduced against `gate-before-client-write`) | fixed in 2814034 (proof: the `gate-before-client-write` grader of the resume eval) |
| F-74 | High | high | no | spec/intent | plugin/references/release-combined-workspace.md:13 | ac-not-met: the F-59 fix drops the next-client-tag stop with no client set, which AC-02 keeps (re-review; panel 3 confirmed) | fixed in 2814034 |
| F-75 | Medium | medium | no | correctness | src/workspace.ts:224 | edge-path: with `origin/HEAD` unset and only `release/*` branches, the default branch is guessed as none, not refused (re-review; reproduced: red at HEAD, green at 4097ebd) | fixed in 8bff915 (red: 1 failing: set building accepted a client repo whose default branch is unknown; D-17) |
| F-76 | Medium | medium | no | correctness | plugin/references/release-combined-workspace.md:13 | regression: the F-74 rewrite scopes "with a client set only" to the first stop alone, so a literal reading applies the dirty-client-tree stop with no client set, against D-14 (re-review of fix round 2; verifier confirmed) | blocker |

## Blockers

- F-76: the stop list of `plugin/references/release-combined-workspace.md:13` ties "with a client set only" to its first item; the working-tree and ` blocked` stops read as unconditional (open after fix round 2; the fix is one punctuation change to the contract's form: "with a client set, also …").

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-09 | The eval runs of M-025 stay under a $40 cap | The user's pick (2026-12-02), as M-024 D-09: the new cases at 3 runs each, the core and reached smoke cases once, and one rerun round after the review fixes | $25 (no room for reruns); $60 |
| D-10 | The set form of the verb lives in `workspace-combined-release.md` `## Verb`, with a pointer line in `workspace-release.md` `## Verb` | `workspace-release.md` holds 13,751 chars of a 12,000 soft cap; the new file keeps the whole workspace combined release in one place | The set form in `workspace-release.md` `## Verb` (the plan's T-01 wording: further over its cap) |
| D-11 | The client changelog section holds the entries of the client set only (the quicks with client commits); the client version keeps the verb's bump from all the quicks (AC-01) | D-04: only the quicks with client commits go to the client release, so a root-only entry does not reach the client's users | The entries of all the quicks, as in the root section |
| D-12 | The verb reads each quick in the working tree when it holds it, else on its `q-###-` branch through git; its state rule takes `done` or `released`, as the one-ID form | A resume after the root merge finds the quicks `released` on the default branch, where no unmerged quick branch is left | Only unmerged `q-###-` branches (a resume after the root merge would refuse the set) |
| D-15 | `release/*` joins `main`, `master`, `feat/*`, and `fix/*` as the client branch names that the guess of the client default branch accepts (`workspace-flow.md` `## Client branches`), so a client release branch never makes the default branch unknown (F-01) | The user's pick at the gate 3 of 2026-12-02 (answer 3A): one contract line and one code line; a stopped release resumes, and later units start | Delete the client release branch after its merge (a stop before the merge still leaves the release unresumable) |
| D-16 | The client CI wait stops, before any read, when a client workflow path holds a character other than a letter, a digit, `.`, `_`, `/`, or `-`, and names the file (F-02) | The user's pick at the gate 3 of 2026-12-02 (answer 4A): the client name rule of `workspace-flow.md` `## Git in the client repo`; a file name with `$(…)` runs in a shell, quoted or not | A CLI verb that lists the client workflows (more scope) |
| D-17 | With `origin/HEAD` unset, a client repo with a `release/*` branch and neither `main` nor `master` has an unknown default branch (F-75); a repo with only `feat/*` or `fix/*` branches keeps the whole-branch range of M-019.AC-05 | A client release branch is made only from a known default branch, so a `release/*` branch without `main` or `master` is the client's own; this undoes only the regression of D-15 | Any branch with neither `main` nor `master` is unknown (fails the M-019.AC-05 test of a new client repo whose only branch is the unit's `feat/<slug>`) |
