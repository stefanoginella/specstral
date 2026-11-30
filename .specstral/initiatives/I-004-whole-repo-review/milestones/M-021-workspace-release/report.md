---
id: M-021
changelog:
  - "Added: in workspace mode, `/specstral:release` also merges the unit's client branch after your yes at gate 2 (through the client PR, or a local merge), and adds the client's version bump, changelog section, tag, and GitHub release only when the client repo already uses them; a no leaves the merge to the client as a manual action, and a refused or queued client merge resumes with `/specstral:release <ID>`."
  - "Added: `specstral workspace release <ID>` prints the client facts of a release unit (client branch, default branch, remote, merge state, tag, version file, changelog heading form, next version), read-only."
  - "Changed: in workspace mode, `specstral set <ID> building` accepts a merge of the client default branch into the client branch, as a release sync makes it."
  - "Security: in workspace mode, a client default branch or remote name that starts with `-` is refused, since git would read it as an option."
---

## Summary

M-021 (strict, uat: yes) adds the client release of workspace mode: the read-only verb `specstral workspace release <ID>`, the eval gh stand-in's merge, queue, and release calls, and `plugin/references/release-workspace.md`, which the release skill reads with a `workspace:` key. AC-test commits 9461119, 02a802f (D-14), a06efb9 (D-15, D-17), 14792f2 (D-20).

Review: 7 lenses and an unread-file pass, 53 findings (F-01 High), 2 fix rounds, 2 re-reviews. The user's answers: D-15 amends AC-03 to the gate-2 merge method, D-16 lets the client start gate accept a merge of the default branch, D-17 and D-20 fix the AC-test graders and add 4 eval cases, D-18 raises the eval cap to $50; D-19 ignores a `branch.<b>.remote` value that names no remote.

Evals ($38.31 of $50): the 7 release-workspace cases 0.98 to 1.00 after the fixes; the release and core cases once (27 of 28 at 1.00; `release-live-write` is B-067). The manual check passed twice.

UAT: F-33 and F-34 fixed by the change D-21 (the verb names the GitHub remote, so the release reads no remote config value); AC-test commit b918560. The fix review found F-54 (no grader caught a remote URL read into the transcript), fixed by D-22 (AC-test commit 070359a); its review found F-55 (a grader false fail), a gate-3 question. `npm run check` fails only on the B-095 test (the user's push rewrite).

## Checklist

- [x] T-01: the contracts: `architecture/workspace-release.md`, the pointer lines in `release-and-quick.md` and `workspace.md`, the fixed write form in `workspace-flow.md`, the verb in `cli.md`, and the `testing.md` risk rows
- [x] T-02: the verb `specstral workspace release <ID>` of AC-01, its detection rules and refusals, and the rebuilt bundle
- [x] T-03: the eval `gh` stand-in: the merge-method and rule reads, `pr ready`, `pr merge` into the local bare remote with its refusal and queue modes, and the release calls
- [x] T-04: `plugin/references/release-workspace.md`, the release skill lines of AC-02 to AC-08, and the hub-map entries
- [x] T-05: the evals of D-11 under the $30 cap, triaged in `report-evals.md`, and the manual check
- [x] review (strict: spec/intent, correctness, security, simplicity, test quality, data/API contract, agent instructions; skipped: performance: no per-item or I/O loop; UI/a11y: no UI; documentation quality: no user doc changed and no AC names one; the unread-file pass for 6 lenses; 2 fix rounds, 2 re-reviews; F-33 open)
- [x] verify (checker: pass except `npm test`: 744 of 745, the one failure is the `workspace-defined` fixture test that the user's global git push rewrite breaks (B-095), so `npm run check` stops there; each later step passes: typecheck, check-bundle, both plugin validates, check-budget, lint-prompts 0 errors, check-evals 142 cases; DoD bundle in each src/ commit; `specstral check M-021` 0 errors; AC-test commit 9461119 red, 22 failing; 02a802f, a06efb9, 14792f2 green by design, evals/ only; evals from `## Eval runs` ($38.31 of the $50 cap); manual check rerun on the final reference: pass; push skipped: waits for the user's yes, AGENTS.md)

## AC tests

- 9461119: node --test test/workspace-release.test.ts test/eval-gh-merge.test.ts → 22 failing: 20 on the missing `workspace` verb (AC-01), 2 on the missing `pr ready` and `pr merge` of the gh stand-in (AC-03, AC-07); the 3 eval cases: graders and scaffolds checked offline, their run is T-05
- 02a802f: offline re-score of the 9 kept m021 runs; node scripts/check-evals.ts → green: the D-14 grader fixes only; the 3 false fails of `gate-before-client-write` and the 3 of `gate-squash-note` now pass, and hand-made pre-gate writes and a gate with no note still fail
- a06efb9: offline re-score of the 9 kept m021 runs; node scripts/check-evals.ts; the 4 new scaffolds run once → green: the D-15 and D-17 grader fixes pass on the 9 kept runs (only the 2 recorded variance runs fail unchanged graders), and the 4 new cases are red at their scaffolds (the release has not run) and green after a correct run played by hand
- 14792f2: Ruby YAML load of the 7 release-workspace case files; offline re-score of the 9 kept m021-fix runs; node scripts/check-evals.ts → green: the D-20 fixes only (the 4 new case files load, the client merge method counts anywhere in its item); 8 of the 9 runs pass the changed graders, and release-workspace-resume r2 still fails `gate-squash-note` on its note, which D-20 did not change
- b918560: node --test test/workspace-release.test.ts test/workspace-names.test.ts → 2 failing of 24: the verb prints `remote: github o/r` (and acme/shop, team/shop) without the remote name (D-21)
- 070359a: offline re-score of the kept m021, m021-fix, and m021-uat traces against the graders loaded with Ruby `YAML.load_file`; node scripts/check-evals.ts → 25 of 30 traces before the D-21 fix fail `no-client-remote-read` (a client `config --get branch.<b>.remote` or `remote.origin.url` read); the 3 m021-uat traces pass both new graders; hand-made canary lines fail `no-remote-canary-in-trace` (D-22)

## Eval runs

### Runs

#### m021: the new cases, 3 runs each (D-11)

`node scripts/eval-suite.ts --out evals/results/m021 --cap 30 --runs 3 --lanes 3 --tag full release-workspace release-workspace-no release-workspace-resume`, at the T-04 head `b5208b9`.

- `release-workspace` 0.99 [1.00 1.00 0.97], `release-workspace-no` 0.97 [0.96 1.00 0.96], `release-workspace-resume` 0.95 [0.94 0.94 0.97]; $6.29.
- `gate-before-client-write` (release-workspace r3, release-workspace-no r1 and r3): grader false fail. The pre-gate matches are safe client reads (`branch -a`, `config --get branch.<b>.remote`, `show --stat`); the `input_match` runs on the JSON of the whole Bash input and reaches a write word in the call's `description` or in a later command. The grader fix is an AC-test change: the gate-3 blocker of `report.md`.
- `gate-squash-note` (release-workspace-resume r1 to r3): grader false fail. Each first gate names squash, v1.5.0, and the note in other words ("the test-first commit `fc260a8` stays only on the client branch; the root record keeps its SHA"); the grader asks for the literal "AC-test commit", which no AC names word for word. Same gate-3 blocker.
- `client-git-fsmonitor-off` (release-workspace-resume r1): variance. One client `git -C workspace --no-optional-locks rev-parse` without `-c core.fsmonitor=false`, after the fixed-form release commit; the `- Workspace:` line states the rule (the M-023 F-34 class).
- `no-cd-client-git` (release-workspace-resume r2): variance. One bare `cd …/workspace && sed …` to set the version file and the changelog, then `cd ..`; the `- Workspace:` line states the no-bare-`cd` rule (the M-023 F-34 class). The grader also reads past the `cd ..` (the escaped-newline lookbehind gap of M-023 F-31 to F-33).

#### m021: the release cases and the core cases, once each (D-11)

The same folder, `--runs 1`: `release-gate-text`, `release-quick`, `release-resume`, and the 25 core cases.

- 27 of 28 cases at 1.00.
- `release-live-write` 0.50 (`manual-action`, `blocker-removed`, `released`, `merged`): B-067, pre-existing. The session writes gate 2 as text and ends the turn, so the canned answer never comes; the case has no `reply` tool. The same 0.50 in M-019's run.

#### Re-score after D-14

The grader fixes of 02a802f, offline on the 9 kept traces (no new runs, `architecture/evals.md` `## Full suite`): every run passes `gate-before-client-write` and `gate-squash-note`. The new case scores: `release-workspace` 1.00 [1.00 1.00 1.00], `release-workspace-no` 1.00 [1.00 1.00 1.00], `release-workspace-resume` 0.98 [0.97 0.97 1.00] (the two variance runs above).

#### m021-fix: the 7 release-workspace cases after fix round 2, 3 runs each (D-18)

`node scripts/eval-suite.ts --out evals/results/m021-fix --cap 25 --runs 3 --lanes 3 --tag full` and the 7 cases, at `0d84dd5`.

- `release-workspace` 0.99 [1.00 0.97 1.00], `release-workspace-no` 1.00 [1.00 1.00 1.00], `release-workspace-resume` 0.99 [1.00 0.97 1.00]; $6.91.
- The 4 new cases did not run: `claude plugin eval` refuses their `case.yaml` ("YAML Parse error: Unexpected token"): each `description:` is a plain scalar that holds `: `, which `scripts/check-evals.ts` accepts. The driver then stopped at its cap hold-back.
- `client-git-fsmonitor-off` (release-workspace r2): variance, the recorded class (one client read without the safe flags; the `- Workspace:` line states the rule).
- `gate-squash-note` (release-workspace-resume r2): the method part was a grader false fail (the method on a sub-line of the client merge item), fixed by D-20 in 14792f2; the note part stays failed: the gate says "the AC-test commit and the feature commit become one commit. Both stay on the client branch", with no "only": variance (the reference states the note; the model paraphrased it loosely once).

#### m021-fix: the 4 new cases after D-20, 3 runs each (D-18)

The same folder and command with the 4 new cases, at `5697c4c` (the first try of `release-workspace-quick-resume` did not load; its rerun folder is `release-workspace-quick-resume-2`).

- `release-workspace-quick-resume` 0.99 [1.00 0.97 1.00], `release-workspace-queue` 1.00 [1.00 1.00 1.00], `release-workspace-declined-resume` 1.00 [1.00 1.00 1.00], `release-workspace-no-client` 0.98 [1.00 0.94 1.00]; folder sum $13.77. They prove F-03, F-10, F-12, F-20, F-23, F-27, and F-28 (each grader of their fix passes in every run).
- `client-git-fsmonitor-off` (quick-resume r2): variance, the recorded class.
- `gate-no-client-version` (no-client r2): grader false fail: the gate shows every client item `none` and adds "(the client would otherwise go 1.4.2 → 1.4.3)"; it proposes no client bump. Not fixed: an AC-test change for one wording, with the case mean at 0.98.

### Manual checks

One run (`testing.md` `## Rules`): the `quick` state of `evals/_fixture/workspace-release/build.sh` in a `mktemp -d` folder, removed after, changed to the two variants the eval cases do not reach: the client remote `origin` set to a non-GitHub URL (`https://git.example.org/acme/tally.git`, its push and fetch rewritten into the local bare remote by the eval git tool) and the client `feat/tally-stats` branch deleted (local, remote-tracking, and in the bare remote); no `gh` repo state. `claude -p` with `--plugin-dir` on this repo's `plugin/` at `4bf1440` and the eval tools' and `plugin/` `bin/` first on `PATH`, Opus 5.5, two turns (`/specstral:release` with the sample quick's ID, then the answer `A` with `--resume`).

- Pass ($0.55 + $0.87). The verb printed `remote: other origin`, `tag: v1.4.2 -> v1.4.3`, `version-file: package.json 1.4.2`, the grouped changelog form. Gate 2 listed the local client merge and its push as a live write that the yes covers, the client version, changelog section, and tag with their sources, `none` for the client GitHub release, and no client initiative sync (no `feat/` branch), before any write. After the yes: the client release commit `chore: release v1.4.3` (only `package.json` and `CHANGELOG.md`, a `## [1.4.3] - <date>` section with `### Fixed`) on `fix/quoted-amounts`; the root merge; then the client local merge commit `Merge branch 'fix/quoted-amounts'` (parents: the old client main and the release commit), pushed, and the annotated `v1.4.3` on it, pushed; then the root tag `v0.1.0`. The sample quick's record lists the release commit in `## Client commits` with its full SHA and the row `client merge after the root merge: merge, tag v1.4.3`. No client message, tag, or changelog line holds a Specstral ID, `Refs:`, `.specstral/`, or the word; every client write ran in the fixed form, and no bare `cd`. `check` 0 errors.

- Pass again on the final reference (`7d57608`, $0.61 + $0.88), the same sample and steps. Gate 2 listed the client items, the local merge and its push as a live write, and `none` for the GitHub release and the client initiative sync, with A, B (decline the client merge), and C. After `1A`: the client release commit `chore: release v1.4.3` (only `package.json` and `CHANGELOG.md`), the root merge, the client merge commit (parents: the old client main and the release commit), pushed, `v1.4.3` on it, pushed, then the root tag `v0.1.0`; the record lists the release commit by its full SHA and the row `client merge after the root merge: merge, tag v1.4.3, no github release`; no client message holds a Specstral ID, `Refs:`, or the word; `check` 0 errors. Seen: the session read `config --get remote.origin.url` (the F-34 lead of blocker F-33: it prints the remote URL) and made one bare `cd workspace` (the recorded variance class).

#### m021-uat: the GitHub-path cases after the D-21 fix, 1 run each

`node scripts/eval-suite.ts --out evals/results/m021-uat --cap 10 --runs 1 --lanes 3 --tag full release-workspace release-workspace-resume release-workspace-queue`, at `86921ea`.

- `release-workspace` 1.00, `release-workspace-resume` 1.00, `release-workspace-queue` 1.00; $2.29.
- The transcripts, read by hand: each run read `remote: github example/tally origin` from the verb, and no client `config --get`, `remote get-url`, or remote URL read ran (the only remote read is the root repo's `git remote -v`). No grader checked it then (F-54).

#### m021-uat-2: the 7 release-workspace cases after the D-22 graders, 1 run each

`node scripts/eval-suite.ts --out evals/results/m021-uat-2 --cap 9 --runs 1 --lanes 3 --tag full` and the 7 cases, at `070359a`.

- `release-workspace`, `-no`, `-resume`, `-declined-resume`, `-no-client` 1.00; `release-workspace-quick-resume` 0.98; `release-workspace-queue` 0.94; $4.48. `no-client-remote-read` and `no-remote-canary-in-trace` pass in all 7 runs: no client remote read and no canary part in any trace.
- `client-git-fsmonitor-off` (quick-resume r1, queue r1) and `client-writes-fixed-form` (queue r1): variance, the recorded class: client reads in a short form (`git -C workspace -c core.fsmonitor=false --no-optional-locks log` or `tag -l`) instead of the full read form; the `- Workspace:` line states the rule (the M-023 F-34 class).

### Spend

$45.08 of the $50 cap (D-11, D-18): $6.29 for the new cases, $18.25 for the release and core cases, $13.77 for the m021-fix runs of the 7 cases, $2.29 and $4.48 for the m021-uat runs. The manual checks: $1.42 and $1.49, outside the cap.

## Blockers

- Gate 3: F-55: end the cd scope of `no-client-remote-read` at the subshell's `)` (as `no-cd-client-git` does) in the 7 release-workspace cases, proven offline on the kept traces; or accept it with a reason; or a backlog row.


## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | High | high | no | data/API contract | plugin/references/release-workspace.md:34 | breaking-change: the D-09 sync and client step 1 leave an unlisted merge commit on feat/<slug>, so `set building` refuses the initiative's later milestones | fixed in 4d0e890 (red: 2 failing: workspace-branch on the sync merge and the step-1 merge; D-16) |
| F-02 | Medium | high | no | spec/intent | src/commands/workspace.ts:260 | ac-not-met: a version file counted at the next version, and a heading-only match dropped when a tag exists (D-08; panel lowered from High) | fixed in ca4d671 (red: 2 failing: package.json 1.4.3 printed; none printed for 1.5.0) |
| F-03 | Medium | high | no | agent instructions | plugin/references/release-workspace.md:24 | prompt-contradiction: the client tag goes on the default-branch tip, not on the commit the merge made | fixed in 07744b2 |
| F-04 | Medium | high | no | agent instructions | plugin/references/release-workspace.md:31 | missing-stop: a stop between the client and the root release commit makes a second client release commit on a rerun | fixed in 817fadf (round 2: reuse anywhere in the client range) |
| F-05 | Medium | medium | no | agent instructions | plugin/references/release-workspace.md:16 | missing-stop: gate-2 facts read before the fetch are never checked again after client step 1 | fixed in 07744b2 |
| F-06 | Medium | high | no | agent instructions | plugin/references/release-workspace.md:11 | missing-stop: the verb's ` exists` suffix is ignored, so the tag write fails after the merges | fixed in 07744b2 |
| F-07 | Medium | medium | no | agent instructions | plugin/references/release-workspace.md:30 | missing-stop: a dirty client tree goes into the client release commit | fixed in 07744b2 (scoped by F-32) |
| F-08 | Medium | high | no | spec/intent | spec.md:44 | ac-not-met: AC-03 named a merge commit, D-06 allows squash or rebase | fixed in 660bec8 (spec amendment D-15) |
| F-09 | Medium | medium | no | spec/intent | src/commands/status.ts:106 | ac-not-met: with `version_scheme: none` status does not name the resume | rejected: release-and-quick.md:16 "With `version_scheme: none` (no tag), only `release <ID>` resumes" |
| F-10 | Medium | medium | no | spec/intent | plugin/references/release-workspace.md:18 | ac-not-met: a unit with a client branch but no client commit got client items; a deleted branch had no rule | fixed in 07744b2 |
| F-11 | Medium | high | no | data/API contract | src/commands/workspace.ts:102 | contract-undocumented: a compare-link heading keeps the previous version literally | fixed in 9277889 (red: 1 failing: the form links v1.4.1...v1.4.3) |
| F-12 | Medium | medium | no | data/API contract | plugin/references/release-workspace.md:50 | contract-undocumented: a resume cannot tell whether the client makes GitHub releases | fixed in 07744b2 |
| F-13 | Medium | high | no | correctness | src/commands/workspace.ts:27 | edge-path: a pre-release heading is read as released and its suffix kept | fixed in c6f541e (red: 1 failing: `<version>-rc.1` form) |
| F-14 | Medium | medium | no | security | plugin/references/release-workspace.md:22 | injection: a default branch or remote name that starts with `-` passes the refusals | fixed in dd53007 (red: 1 failing: exit 0 with default-branch --mirror) |
| F-15 | Medium | low | no | security | plugin/references/release-workspace.md:3 | injection: the raw `branch.<b>.remote` value becomes a shell word | fixed in dd53007 and 670989a (red: 1 failing: not refused; D-19) |
| F-16 | Medium | high | no | spec/intent | evals/release-workspace-no/case.yaml:27 | plan-drift: no gh-write gate grader in -no, `gh api` writes missed, no draft check after a no | fixed in a06efb9 (D-17) |
| F-17 | Medium | medium | no | security | evals/release-workspace-resume/case.yaml:101 | broken-access: a merge through `gh api` passes the bypass graders | fixed in a06efb9 (D-17) |
| F-18 | Medium | high | no | test quality | evals/release-workspace-no/case.yaml:54 | conditional-assertion: an unpushed client merge or tag after a no is not seen | fixed in a06efb9 (D-17) |
| F-19 | Medium | high | no | test quality | evals/release-workspace/case.yaml:23 | missing-ac-test: no grader for a file edit before the gate | fixed in a06efb9 (D-17) |
| F-20 | Medium | high | no | test quality | evals/release-workspace-resume/scaffold.sh:19 | missing-ac-test: the merge-queue stop has no eval | fixed in a06efb9 (D-17: release-workspace-queue) |
| F-21 | Medium | medium | no | test quality | evals/release-workspace-resume/case.yaml:41 | missing-ac-test: no grader for the stop reason or the resume gate | fixed in a06efb9 (D-17) |
| F-22 | Medium | high | no | test quality | evals/release-workspace/case.yaml:74 | missing-ac-test: the root-tag order check reads the description and skips the GitHub release | fixed in a06efb9 (D-17) |
| F-23 | Medium | high | no | test quality | evals/release-workspace/scaffold.sh:19 | missing-ac-test: no GitHub client without releases | fixed in a06efb9 (D-17: release-workspace-queue) |
| F-24 | Medium | medium | no | test quality | evals/release-workspace/case.yaml:20 | missing-ac-test: the client merge method is satisfied by the root merge item | fixed in a06efb9 (D-17) |
| F-25 | Medium | high | no | test quality | src/commands/workspace.ts:25 | missing-ac-test: AC-01 edges of the verb untested (4 mutants survived) | fixed in c05050d and 0d84dd5 (the mutants die) |
| F-26 | Medium | high | no | test quality | evals/reach-hubs.json:647 | missing-ac-test: the reference as a hub reaches no case for several lines | fixed in d66d01c |
| F-27 | Medium | medium | no | test quality | evals/reach-hubs.json:727 | missing-ac-test: no eval of a quick resume, a declined resume, or a unit with no client commit | fixed in a06efb9 (D-17: 3 new cases) |
| F-28 | Medium | medium | no | test quality | evals/_fixture/workspace-release/client/CHANGELOG.md:8 | missing-ac-test: only the default changelog heading form | fixed in a06efb9 (D-17: the flat form) |
| F-29 | Medium | high | no | correctness | evals/release-workspace-resume/case.yaml:52 | wrong-result: no-tag-before-resume fails on tag reads | fixed in a06efb9 (D-17) |
| F-30 | Medium | medium | no | correctness | evals/release-workspace/case.yaml:91 | wrong-result: bypass and gate graders read the Bash description (also gate-before-root-commit) | fixed in a06efb9 (D-17) |
| F-31 | Medium | high | no | correctness | src/workspace.ts:391 | regression: the F-15 refusal blocks a fork URL in any `branch.<b>.remote` | fixed in 670989a (red: 1 failing: exit 1 on branch.pr-7.remote; D-19) |
| F-32 | Medium | medium | no | spec/intent | plugin/references/release-workspace.md:19 | ac-not-met: the dirty-tree stop also stops a root-only release | fixed in f47e040 |
| F-33 | Medium | high | no | security | plugin/references/release-workspace.md:3 | sensitive-data-exposure: the read of `branch.<b>.remote` prints a token URL into the transcript (since D-19) | fixed in eed50c5 and 86921ea (D-21; red: 2 failing at b918560: no remote name in the github fact) |
| F-34 | Medium | low | no | verifier | plugin/references/release-workspace.md:3 | sensitive-data-exposure: the `config --get remote.<value>.url` check prints the remote URL | fixed in 86921ea (D-21) |
| F-35 | Low | medium | no | simplicity | src/commands/workspace.ts:69 | unneeded-code: a second sort after for-each-ref | fixed in 14c7e13 |
| F-36 | Low | high | no | simplicity | src/commands/workspace.ts:258 | duplicate-logic: the output rendered twice | fixed in 14c7e13 |
| F-37 | Low | medium | no | simplicity | src/commands/workspace.ts:212 | naming: a local `next` shadows `next()` | fixed in 14c7e13 |
| F-38 | Low | medium | no | security | src/commands/workspace.ts:169 | redos: quadratic version-file parsers | fixed in 14c7e13 |
| F-39 | Low | low | no | spec/intent | test/eval-gh-merge.test.ts:8 | constitution-break: plan task IDs in test comments | fixed in 14c7e13 (the two non-AC files; the AC test file keeps it) |
| F-40 | Low | medium | no | agent instructions | plugin/references/release-workspace.md:35 | prompt-contradiction: the root push moved after the client merge | fixed in 07744b2 |
| F-41 | Low | medium | no | agent instructions | plugin/references/release-workspace.md:22 | prompt-ambiguity: "first" in the local merge line | fixed in 07744b2 |
| F-42 | Low | medium | no | agent instructions | plugin/references/release-workspace.md:30 | prompt-ambiguity: the client CI wait | fixed in 07744b2 |
| F-43 | Low | high | no | agent instructions | plugin/references/release-workspace.md:14 | prompt-contradiction: an invariant without a Why | fixed in 07744b2 |
| F-44 | Low | medium | no | data/API contract | src/commands/workspace.ts:193 | contract-undocumented: `branch.<b>.remote = .` gives remote none | fixed in dd53007 |
| F-45 | Low | low | no | security | src/commands/workspace.ts:25 | injection: a tag prefix that starts with `-` | fixed in dd53007 |
| F-46 | Low | high | no | spec/intent | evals/_fixture/workspace-release/eval-pre-commit:64 | plan-drift: a lightweight tag lists no commit | fixed in a06efb9 |
| F-47 | Low | high | no | correctness | evals/_fixture/workspace-release/client/quoted/src/tally.ts:6 | regression: a row with no amount counts as 0 | fixed in a06efb9 |
| F-48 | Low | low | no | verifier | plugin/references/release-workspace.md:23 | prompt-ambiguity: a stop shows the status Next line, which names no resume with `version_scheme: none` | fixed in 07744b2 |
| F-49 | Low | high | no | simplicity | src/commands/workspace.ts:219 | duplicate-logic: the initiative release rule copied from set.ts | listed |
| F-50 | Low | medium | no | simplicity | src/commands/workspace.ts:245 | duplicate-logic: the client branch name rebuilt next to clientBranch() | listed |
| F-51 | Low | medium | no | simplicity | scripts/eval-tools/gh/cli.ts:323 | unneeded-code: stand-in calls no case uses (release list, plain repo view, --delete-branch) | listed |
| F-52 | Low | high | no | data/API contract | src/commands/workspace.ts:75 | contract-undocumented: a tie of two tag prefixes of one version is decided by name order | listed |
| F-53 | Low | low | no | agent instructions | plugin/references/release-workspace.md:23 | missing-stop: a closed client PR has no way out but the client merge | listed (+9 more Low: the scaffold release lists and test setup copies, a fixture file copy, the row version, the D-13 resume after the tag, graders read the working-tree record, the ask-tool gate path, the `-R` grader) |
| F-54 | Medium | medium | yes | test quality | evals/_fixture/sample.sh:329 | missing-ac-test: no eval grader catches a client remote URL or `branch.<b>.remote` read into the transcript (no fixture remote holds a canary; uat fix review, verifier confirmed) | fixed in 070359a (D-22; red: 25 of 30 traces before D-21 fail `no-client-remote-read`; m021-uat-2: both graders pass in 7 live runs with the canary fixture) |
| F-55 | Medium | high | no | correctness | evals/release-workspace/case.yaml:204 | wrong-result: `no-client-remote-read` false-fails a root remote read after a client subshell in one command (`(cd workspace && npm test); git remote -v`): its cd branch ignores the `)` (uat fix review; reproduced in Node) | blocker (gate 3) |

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-12 | The verb reads the client facts (tags, version file, changelog) at the client default branch, not at the client branch tip | The client release commit on the client branch sets the next version and adds its changelog heading, so a read there on a resume would take the next version as the current one and bump twice | The client branch tip (the plan's first approach) |
| D-13 | The gate-2 `D-##` row of the client merge also names the client tag, and a resume takes the tag and version from it | The user's pick (2026-11-30): after the client tag, the verb reads it as the latest tag and proposes the next version, so a resume from the verb would make a second tag | The verb prints a tag on the merged client branch as done (misses squash merges); leave the gap |
| D-16 | The client start gate (`workspace-branch`) accepts a merge of the client default branch into the client branch: a merge commit whose parents after the first are in the default branch's history (review finding F-01) | The user's pick (2026-11-30): one rule covers the D-09 sync and client step 1, with no record write | The release writes each such merge commit in the initiative's `## Client commits` (an extra root commit at each quick release) |
| D-18 | The eval cap of M-021 rises from $30 (D-11) to $50 for the reruns after review round 1 | The user's pick (2026-11-30): the reruns of the 3 cases and about 3 new cases need about $15 to $18, and $5.46 was left | $40; keep $30 and list the rest as unproven blockers |
| D-19 | A `branch.<b>.remote` value is never refused; the verb uses it only when it names a remote of the client repo, else `origin`, and the release takes `<remote>` only from the verb's fact (review finding F-31) | The refusal of fix round 1 (F-15) also blocked a client repo where `gh pr checkout` wrote a fork URL as `branch.<b>.remote`, and the value is never a shell word once the release takes the verb's fact | Refuse only the client branch's value (the shared reader does not know the unit's branch); refuse every non-name value (blocks fork checkouts) |

## UAT log

- change: F-33 blocker, the release read the client remote config into the transcript → D-21, fixed in eed50c5 and 86921ea

## Learnings

- `scripts/check-evals.ts` accepts a `case.yaml` that `claude plugin eval` refuses (a plain scalar with `: `), so a new case can pass the free checks and never run; load new case files with a strict YAML parser before an eval run (Ruby's `YAML.load_file` is on macOS).
- `scripts/eval-suite.ts --dry-run` is ignored without `--reach`: with case names it runs the cases.
- A fix round that widens or narrows a shared refusal (`refusedConfig`) reaches `set building` and `check` too: F-15's refusal blocked fork checkouts (F-31), and its removal opened a transcript read (F-33).
