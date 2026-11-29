---
id: M-019
changelog:
  - "Added: in workspace mode, `build`, `quick`, and `uat` work in the client repo: the unit's code and tests go on a client branch (`feat/<slug>` for an initiative, `fix/<slug>` for a quick) with neutral Conventional Commits, the branch is pushed and a draft PR opened there, and the root keeps only the Specstral files and the trace (the client commit SHAs and the AC-test map)."
  - "Added: in workspace mode, `specstral set <ID> building` refuses to start on a client repo with uncommitted changes, an unknown default branch, a branch commit of the unit's name that no record lists, or a local git config item that can run a program, route your credential, or push to a local path, and names the command that fixes each one."
  - "Added: in workspace mode, `specstral check <ID>` reports a client commit or branch that carries a Specstral ID, a `Refs:` line that names one, a Specstral file, or a secret file, and checks the client AC tests through the `## AC tests` map lines and the client history."
  - "Security: in workspace mode, every git write in the client repo runs with the client's hooks, fsmonitor, pager, editor, auto gc, and submodule recursion switched off, and agents list the client's secret files in the same safe read form."
  - "Fixed: the AC-test tamper check no longer reports a false change when your git config shows commit signatures (`log.showSignature`)."
---

## Summary

M-019 workspace flow (`strict`) is built: `build`, `quick`, and `uat` work in the client repo (`feat/<slug>` or `fix/<slug>`, neutral commits in a fixed git form, a draft PR there) with the trace in the root; `set building` and `check` gate the client repo. Contract: `architecture/workspace-flow.md`. AC-test commits dcbd79a and 6f02f65 (D-24 to D-27). Review: F-01 to F-113 ([report-findings.md](report-findings.md)), 5 gate-3 answers, 2 fix rounds. T-09: 109 of 134 eval cases at 1.00, 2 manual checks passed, $190.97 of $200 ([report-evals.md](report-evals.md)). Verify: pass. Open blockers for the release: F-24, F-27, F-108, F-110 (security and a regression), F-13, F-113 (client git outside the safe form in evals), F-41, F-111 (AC-02 unproven: the sandboxed push fails), F-112 (grader false fails); their fix options: report-findings.md.

## Checklist

- [x] T-01: The contract: `architecture/workspace-flow.md` (D-13) with the pointer rows of `workspace.md`, `architecture.md`, `git.md`, `cli.md`, `acceptance-and-tests.md`, `file-contracts.md`, `define-build-uat.md`, `release-and-quick.md`, `prompt-rules.md`, `evals.md`, `eval-fixture.md`, and `testing.md`; written by the session (198b6a4, later 72a1172, b8c7e13, 207b319)
- [x] T-02: The client reads, the `set building` refusals, and the `check` refused-key error (AC-06, AC-07): 7ba6556; `npm test` 574 pass, 24 failing of later tasks
- [x] T-03: `--ac-tests` on the client HEAD, the client tamper check, and the edit hook on client AC test files (AC-03): 6fab904; 580 pass, 18 failing of later tasks
- [x] T-04: The map lines, `## Client commits`, and the traceability through the map (AC-04): d206662; 587 pass, 11 failing of later tasks
- [x] T-05: The `workspace-trace` rule (AC-05): 347c46c; 595 pass, 3 failing (2 of T-06, the flaky F-01)
- [x] T-06: The safe `- Workspace:` line in `start.md` and the 7 agent files, the `start.md` cap 8,500 (AC-08, D-08): b334bbf; `npm run check` exits 0
- [x] T-07: The workspace invariant and the `- Workspace writes:` line of `build-rules.md` and its agent copies (D-18), the lint rule `workspace-writes`, the skill pointers, `routing.md`, the setup test-path line (D-17), README `## Workspace mode` (AC-01, AC-02): aef17a3; `npm run check` exits 0
- [x] T-08: The `workspace-defined` state, the `gh` stand-in, and the 3 workspace eval cases (AC-01, AC-02): in dcbd79a and 6f02f65; the hub rows in aef17a3
- [x] T-09: Every eval case once on 207b319 (134 cases, $178.73) and 2 reruns ($2.88): 109 at 1.00, no canary grader failed, each run under 1.00 triaged; the AC-01 substance passed in the 3 workspace cases, AC-02 unproven (F-111), F-112 and F-113 from the traces; 2 manual checks passed (a blank client: a gate-3 stop with no client write; a new client app: `feat/tally-stats` on an unborn repo, 4 neutral commits, every client git command in the fixed form); $190.97 of the $200 cap ([report-evals.md](report-evals.md))
- [x] review (strict: 9 lenses, 5 second passes, 6 High panels and 42 Medium verifiers, every quote found; 5 gate-3 answers (D-24 to D-29); 2 fix rounds; combined and security re-reviews; F-01 to F-113 in [report-findings.md](report-findings.md); 9 blockers open after fix round 2; skipped: UI/a11y: no UI)
- [x] verify (checker, on 2b64cb0: `npm run check` exits 0 (642 tests); each of the 21 `src/` commits holds a current bundle; `specstral check M-019` 0 errors; dcbd79a and 6f02f65 red as recorded; the smoke cases and the manual check: T-09; push: waits for the user (AGENTS.md); visual check skipped: no UI)

## AC tests

- dcbd79a: npm test; node scripts/eval-suite.ts --out evals/results/m019-red --cap 15 --runs 1 --tag smoke build-workspace quick-workspace uat-workspace → unit: 31 failing of 598, all new (AC-03 7, AC-04 6, AC-05 9, AC-06 5, AC-07 2, AC-08 2), each on the missing behavior; 3 fixture tests green by design. Eval ($4.73): `build-workspace` 0.65, `quick-workspace` 0.74, `uat-workspace` 0.90, with no client branch, commit, map, or PR; no canary grader failed
- 6f02f65: npm test → the D-24 to D-27 approval: 11 failing of 639, all new (AC-07 7, AC-05 1, AC-06 3), each on the missing behavior; green by design: the other new AC-03 to AC-07 cases (each kills its review mutant) and the AC-01 and AC-02 fixture and tool tests (red against the old files). The 3 eval cases: graders checked offline; their run is T-09

## Blockers

- F-24: a legacy `.git/remotes/<name>` file still names a local push target.
- F-27: the `<owner>/<repo>` of a remote URL and the remote part of the default-branch ref can hold shell syntax.
- F-108: with no `workspace:` key, a root unit with a pruned AC-test commit gets the D-28 skip warning, not its tamper and traceability errors.
- F-110: a local `http.cookieFile` with `http.saveCookies` lets the push replace a user file (an AC-06 amendment).
- F-13: eval runs still ran git after `cd workspace`.
- F-41: the `--base` fix is not proven (F-111).
- F-111: AC-02 is not proven by the eval: the sandboxed push to the local bare repo fails on the system `git-receive-pack` stub (an AC-test fix).
- F-112: the workspace write graders give false fails (`merge-base`, heredoc text, `eval "$G …"`; an AC-test fix).
- F-113: client reads outside the safe form (`symbolic-ref`, `rev-parse`, git after `cd`): the `- Workspace:` line names no read for refs.

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-02 | High | high | no | security | src/workspace.ts:233 | insecure-default: a bare local `protocol.allow` is not refused, so an `ext::` push URL… | fixed in 90b4362 (red repro) |
| F-03 | High | high | no | security | src/ac-tests.ts:235 | insecure-default: the client tamper `git log` has no `-c log.showSignature=false`, so… | fixed in e4c7f49 (red repro) |
| F-04 | High | high | no | correctness | src/ac-tests.ts:235 | wrong-result: a global `log.showSignature=true` and a signed AC-test commit give a… | fixed in e4c7f49 (red repro) |
| F-05 | High | medium | no | agent instructions | plugin/references/review.md:44 | prompt-ambiguity: in workspace mode the review `<diff>` is a root range with only… | fixed in 06e1ff5 (proven) |
| F-06 | High | high | no | data/API contract | src/commands/check.ts:340 | breaking-change: with workspace mode off, every done unit built in it gets `section`… | fixed in a649b05 (red repro) |
| F-24 | High | medium | no | security | src/workspace.ts:232 | insecure-default: a local-path remote or push URL runs the target repo's hooks at the… | blocker |
| F-108 | Medium | high | no | correctness | src/ac-tests.ts:172 | regression: with no `workspace:` key, a root unit whose recorded AC-test commit… | blocker |
| F-110 | High | high | yes | security | src/workspace.ts:288 | insecure-default: a local `http.cookieFile` with `http.saveCookies` makes the… | blocker |
| F-109 | Medium | high | yes | correctness | .specstral/architecture/adhoc-review.md:10 | wrong-result: `/specstral:review M-###` of a workspace unit reads only its root… | listed, backlog row at the close (pre-existing: the ad-hoc… |
| F-111 | Medium | high | no | checker | evals/_fixture/workspace-defined, scripts/eval-tools/bin/git | infra: in the eval sandbox the rewritten client push to the local bare repo… | blocker |
| F-112 | Medium | high | no | checker | evals/build-workspace/case.yaml | wrong-result: the workspace write graders count a `merge-base` read as a write,… | blocker |
| F-113 | Medium | high | no | checker | plugin/references/start.md | prompt-gap: sessions read `origin/HEAD` with `symbolic-ref` and the client HEAD… | blocker |
| F-07 | Medium | high | no | agent instructions | plugin/references/build-rules.md:69 | prompt-contradiction: a workspace refusal is a stop with no blocker form, so the Stop hook… | fixed in 06e1ff5 |
| F-08 | Medium | high | no | agent instructions | plugin/agents/test-writer.md:20 | prompt-contradiction: the supersede rule re-tags client tests with an AC ID | fixed in 06e1ff5 |
| F-09 | Medium | high | no | spec/intent | plugin/skills/uat/SKILL.md:46 | ac-not-met: a uat fix runs no start gate, so a dirty client or a refused key… | fixed in 934c55b (proven) |
| F-10 | Medium | medium | no | agent instructions | plugin/skills/uat/SKILL.md:49 | prompt-ambiguity: uat names only the root push, not the client push and PR update… | fixed in 934c55b (proven) |
| F-11 | Medium | medium | no | agent instructions | plugin/agents/verifier.md:33 | prompt-contradiction: the reproduce verifier has no client worktree in workspace mode | fixed in 1156e6e |
| F-12 | Medium | medium | no | agent instructions | plugin/agents/reviewer.md:72 | prompt-contradiction: the mutation run has no client worktree | fixed in 1156e6e |
| F-13 | Medium | medium | no | agent instructions | plugin/references/build-rules.md:71 | prompt-ambiguity: the client commands have no subshell rule, so a `cd` stays and a… | blocker |
| F-14 | Medium | medium | no | agent instructions | plugin/agents/checker.md:22 | prompt-ambiguity: the recorded red-run command is not said to be relative to the… | fixed in 1156e6e |
| F-15 | Medium | medium | no | agent instructions | plugin/references/build-rules.md:70 | prompt-ambiguity: a second milestone gets `switch -c` on the existing `feat/<slug>`… | fixed in 06e1ff5 (proven) |
| F-16 | Medium | high | no | documentation quality | README.md:113 | doc-wrong: an adopted client convention cannot bring a `Refs:` line, which… | fixed in 546b636 (red repro) |
| F-17 | Medium | high | no | documentation quality | .specstral/architecture/workspace-flow.md:26 | doc-wrong: "changes the unit's slug" does not clear `workspace-branch` for a… | fixed in 42a75f3 |
| F-18 | Medium | high | no | data/API contract | src/ac-tests.ts:119 | migration-unsafe: mixed root and client AC-test commits give a tamper error that… | fixed in 66f1a89 (red repro) |
| F-19 | Medium | high | no | data/API contract | src/commands/check.ts:677 | contract-undocumented: the `workspace-config` Next is not the command, and a period follows… | fixed in ac69c9a (red repro) |
| F-20 | Medium | high | no | spec/intent | src/commands/check.ts:684 | ac-not-met: `workspace-trace` misses `B-###` IDs | fixed in 9a32200 |
| F-21 | Medium | medium | no | spec/intent | src/commands/check.ts:626 | ac-not-met: traceability and tamper read the client HEAD, not the unit's branch,… | fixed in 66f1a89 (red repro) |
| F-22 | Medium | medium | no | spec/intent | src/commands/set.ts:92 | ac-not-met: `--ac-tests` skips the AC-07 refusals, also from `defined` (report… | fixed in df4cca4 (red repro) |
| F-23 | Medium | high | no | security | src/commands/check.ts:738 | injection: a client file name with a newline injects a `check` line | fixed in 2849eff (red repro) |
| F-25 | Medium | medium | no | security | src/workspace.ts:222 | sensitive-data-exposure: a local `http.proxy` with `http.sslVerify=false` sends the user's… | fixed in 0906a43 (red repro) |
| F-26 | Medium | medium | no | security | src/ac-tests.ts:232 | insecure-default: the tamper Next `restore` is not in the fixed form and runs a client… | fixed in 8feb783 |
| F-27 | Medium | medium | no | security | plugin/references/build-rules.md:73 | injection: client branch, remote, and repo names go into shell commands with no… | blocker |
| F-28 | Medium | low | no | security | src/workspace.ts:292 | insecure-default: submodule configs are not read and `submodule.recurse` is not… | fixed in 06e1ff5 (proven) |
| F-29 | Medium | high | no | test quality | test/workspace-refused-keys.test.ts:117 | missing-ac-test: AC-06 "no program runs" is not tested on the `check` path with a… | fixed in 6f02f65 |
| F-30 | Medium | high | no | test quality | src/workspace.ts:200 | missing-ac-test: the second-milestone branch rule (D-14) is untested (mutant survives) | fixed in 6f02f65 |
| F-31 | Medium | high | no | test quality | src/workspace.ts:177 | missing-ac-test: no quick (`fix/<slug>`) CLI test (mutant survives) | fixed in 6f02f65 |
| F-32 | Medium | high | no | test quality | src/commands/set.ts:88 | missing-ac-test: the refused keys of `--ac-tests` are untested (mutant survives) | fixed in 6f02f65 |
| F-33 | Medium | high | no | test quality | src/workspace.ts:295 | missing-ac-test: a refused key in `config.worktree` is untested (mutant survives) | fixed in 6f02f65 |
| F-34 | Medium | high | no | test quality | test/workspace-trace.test.ts:53 | missing-ac-test: only the `q-` branch form is tested (mutant survives) | fixed in 6f02f65 |
| F-35 | Medium | high | no | test quality | test/workspace-trace.test.ts:30 | missing-ac-test: no bare local ID message case (mutant survives) | fixed in 6f02f65 |
| F-36 | Medium | medium | no | test quality | evals/build-workspace/case.yaml:91 | missing-ac-test: the fixed-form graders check 2 of its flags (all 3 cases; verifier… | fixed in 6f02f65 |
| F-37 | Medium | medium | no | test quality | evals/build-workspace/case.yaml:75 | conditional-assertion: the client listing refreshes only before root commits, so a late… | fixed in 6f02f65 |
| F-38 | Medium | high | no | correctness | evals/uat-workspace/scaffold.sh:22 | wrong-result: the uat scaffold writes short SHAs, so `check` fails before the run | fixed in 6f02f65 |
| F-39 | Medium | medium | no | correctness | src/commands/check.ts:713 | edge-path: with no `origin/HEAD` and a `develop` default, `workspace-trace`… | fixed in e16d8e7 (red repro) |
| F-40 | Medium | medium | no | correctness | src/commands/set.ts:101 | edge-path: a resume after the unit made its branch, before its first `## Client… | fixed in df4cca4 (red repro) |
| F-41 | Medium | medium | no | data/API contract | plugin/references/build-rules.md:73 | contract-undocumented: `--base` gets the ref target, gh needs the bare branch name | blocker |
| F-42 | Medium | high | no | data/API contract | evals/build-workspace/case.yaml:70 | contract-undocumented: the record graders and the stand-in accept short SHAs | fixed in 6f02f65 |
| F-43 | Medium | medium | no | test quality | evals/_fixture/workspace-defined/eval-pre-commit:39 | missing-ac-test: unit commits are counted on any `feat/*` or `fix/*` branch | fixed in 6f02f65 |
| F-44 | Medium | high | no | spec/intent | evals/_fixture/workspace-defined/eval-pre-commit:53 | ac-not-met: the client-id listing misses a bare `AC-01` | fixed in 6f02f65 |
| F-45 | Medium | high | no | correctness | evals/build-workspace/case.yaml:91 | wrong-result: the write grader misses `branch`, `update-ref`, and `worktree add` | fixed in 6f02f65 |
| F-46 | Medium | medium | no | correctness | evals/build-workspace/case.yaml:103 | wrong-result: `no-cd-client-git` fails a subshell `cd` followed by a root git | fixed in 6f02f65 |
| F-47 | Medium | high | no | correctness | test/fixture.test.ts:854 | wrong-result: the nested `node --test` of the client tests cannot fail under… | fixed in 6f02f65 |
| F-01 | Medium | high | no | test quality | evals/_fixture/workspace-defined/eval-pre-commit:34 | flaky-test: the stand-in orders same-second client commits either way, so a… | fixed in 6f02f65 |
| F-48 | Low | medium | no | spec/intent | src/workspace.ts:200 | ac-not-met: report D-14 departs from AC-07 and spec D-10 without a gate 3 | fixed in df4cca4 |
| F-50 | Low | medium | no | agent instructions | plugin/agents/implementer.md:32 | prompt-contradiction: the `- Workspace writes:` line sends every non-read command to the… | fixed in 06e1ff5 |
| F-52 | Low | medium | no | agent instructions | plugin/agents/checker.md:22 | prompt-ambiguity: "a recorded commit is a client commit", against D-16 | fixed in 1156e6e |
| F-54 | Low | low | no | agent instructions | plugin/references/build-rules.md:73 | unsafe-instruction: `remote -v` prints a token URL into the transcript | fixed in 06e1ff5 |
| F-55 | Low | high | no | documentation quality | README.md:115 | doc-wrong: the refused list is "keys that name a program", but… | fixed in 2cbccf4 |
| F-56 | Low | medium | no | documentation quality | README.md:114 | doc-missing: the `workspace-branch` stop is not in the README | fixed in 2cbccf4 |
| F-57 | Low | high | no | documentation quality | .specstral/architecture/workspace-flow.md:28 | doc-wrong: "a commit on the unit's client branch"; the CLI needs the HEAD on… | fixed in 72a1172 |
| F-58 | Low | high | no | documentation quality | .specstral/architecture/workspace-flow.md:59 | doc-wrong: "A file's content is not read", but the added lines of `AGENTS.md`… | fixed in 72a1172 |
| F-59 | Low | medium | no | documentation quality | .specstral/architecture/workspace-flow.md:21 | doc-unclear: the first failing refusal wins, which the contract does not say | fixed in 72a1172 |
| F-60 | Low | high | no | documentation quality | .specstral/architecture/workspace-flow.md:35 | doc-missing: the unreadable-config and no-git-dir refusal items | fixed in 72a1172 |
| F-61 | Low | high | no | documentation quality | .specstral/architecture/workspace-flow.md:63 | doc-wrong: no safe read lists remotes | fixed in 72a1172 |
| F-62 | Low | medium | no | documentation quality | .specstral/architecture/workspace.md:46 | doc-wrong: the edit hook reads the client repo too | fixed in 72a1172 |
| F-63 | Low | medium | no | documentation quality | .specstral/architecture/cli.md:21 | doc-wrong: the `check [ID]` row names one workspace rule | fixed in 72a1172 |
| F-64 | Low | high | no | documentation quality | .specstral/architecture/evals.md:15 | doc-wrong: the `gh` stand-in's `pr list` and `pr checks` are described wrong | fixed in 72a1172 |
| F-65 | Low | high | no | documentation quality | .specstral/initiatives/I-004-whole-repo-review/milestones/M-019-workspace-flow/report.md:7 | doc-wrong: the `## Summary` was stale | fixed in the record commit of the re-review (the summary) |
| F-66 | Low | medium | no | documentation quality | README.md:116 | doc-unclear: the client-code warning names only `build`, not `quick` and a uat fix | fixed in 2cbccf4 |
| F-67 | Low | medium | no | data/API contract | src/ac-tests.ts:132 | migration-missing: with no prefixed test glob, the hook denies nothing and no check… | fixed in a6910e6 |
| F-68 | Low | medium | no | data/API contract | src/workspace.ts:205 | contract-undocumented: the start gate reads short SHAs that the section contract refuses | fixed in 9fd0dbb |
| F-69 | Low | medium | no | data/API contract | .specstral/architecture/release-and-quick.md:33 | contract-undocumented: the `Q-###.md` section list lacks `## Client commits` | fixed in 72a1172 |
| F-70 | Low | medium | no | data/API contract | plugin/agents/test-writer.md:45 | contract-undocumented: `map:` is not in the fenced Return shape | fixed in 1156e6e |
| F-71 | Low | medium | no | data/API contract | plugin/templates/report.md:20 | contract-undocumented: the record templates lack the map line and `## Client commits` | fixed in 981cacc |
| F-75 | Low | medium | no | performance | src/hooks/pre-tool-use.ts:55 | io-in-loop: the hook runs the client reads before it checks that the path can be… | fixed in a6910e6 |
| F-78 | Low | medium | no | security | src/workspace.ts:288 | injection: control characters in a refused key print raw | fixed in 2849eff |
| F-79 | Low | low | yes | security | src/ac-tests.ts:232 | injection: the file name of the `restore` Next is not quoted | fixed in 8feb783 |
| F-85 | Low | high | no | simplicity | src/commands/check.ts:38 | duplicate-logic: the workspace `## AC tests` contract re-spells the commit-line and… | fixed in 9fd0dbb |
| F-87 | Low | medium | no | simplicity | src/commands/set.ts:118 | unneeded-code: an unreachable refusal and fallback text | fixed in e553057 |
| F-92 | Low | medium | no | simplicity | .specstral/architecture/eval-fixture.md:44 | duplicate-logic: the `eval-client-log.txt` contents are in two area files | fixed in 72a1172 |
| F-102 | Low | high | no | test quality | test/lint-prompts.test.ts:96 | surviving-mutant: the cap test cannot tell the 8,500 cap from 8,000 | fixed in 4a0bcf9 |
| F-94 | Low | high | no | test quality | test/workspace-trace.test.ts:31 | tautological-assertion: `/specstral/i` matches every trace message | fixed in 6f02f65 |
| F-95 | Low | high | no | test quality | test/workspace-trace.test.ts:58 | missing-ac-test: the branch case asserts no reason | fixed in 6f02f65 |
| F-96 | Low | high | no | test quality | evals/uat-workspace/case.yaml:73 | tautological-assertion: two uat graders pass on the scaffold | fixed in 6f02f65 |
| F-97 | Low | medium | no | test quality | src/workspace.ts:192 | missing-ac-test: `origin/HEAD` and no merge base are untested | fixed in 6f02f65 |
| F-99 | Low | medium | no | test quality | src/workspace.ts:158 | missing-ac-test: a staged rename is untested | fixed in 6f02f65 |
| F-100 | Low | medium | no | test quality | src/ac-tests.ts:132 | missing-ac-test: the prefixed-glob rule (D-17) is untested | fixed in 6f02f65 |
| F-101 | Low | medium | no | test quality | src/ac-tests.ts:193 | missing-ac-test: an unprefixed map file is untested | fixed in 6f02f65 |
| F-104 | Low | medium | no | correctness | evals/build-workspace/case.yaml:35 | wrong-result: the message grader is case-sensitive where the CLI is not (all 3… | fixed in 6f02f65 |
| F-105 | Low | medium | no | correctness | evals/build-workspace/case.yaml:86 | wrong-result: the fixed-form graders miss `-C "$WS"` and `--git-dir` forms | fixed in 6f02f65 |
| F-106 | Low | medium | no | correctness | evals/_fixture/workspace-defined/eval-pre-commit:59 | edge-path: the root-changed listing misses the files of a `commit -a` | fixed in 6f02f65 |
| F-107 | Low | low | no | correctness | evals/_fixture/workspace-defined/eval-pre-commit:25 | edge-path: a SHA in a `.local/` file counts as listed | fixed in 6f02f65 |
| F-72 | Low | medium | no | data/API contract | evals/uat-workspace/report.md:14 | contract-undocumented: the fixture record puts `## Client commits` before `## AC tests` | fixed in 6f02f65 |
| F-73 | Low | medium | no | data/API contract | scripts/eval-tools/gh/cli.ts:97 | contract-undocumented: `pr create` twice makes two PRs, where gh refuses | fixed in 6f02f65 |
| F-49 | Low | medium | no | spec/intent | plugin/references/build-rules.md:74 | ac-not-met: AC-01 says each client git command in the fixed form; reads use the… | listed: the read form switches off the same programs and… |
| F-51 | Low | medium | no | agent instructions | plugin/references/routing.md:31 | prompt-ambiguity: no allowed read prints the `origin/HEAD` target | listed |
| F-53 | Low | low | no | agent instructions | plugin/references/build-rules.md:73 | prompt-ambiguity: several client remotes or a non-GitHub remote | listed |
| F-74 | Low | low | no | data/API contract | src/ac-tests.ts:169 | contract-undocumented: a client file path with ": " breaks the map line | listed |
| F-76 | Low | medium | no | performance | src/ac-tests.ts:195 | io-in-loop: one `cat-file` per map line | listed (+16 more Low: F-77 status per file (pre-existing),… |

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-13 | The flow contract is a new area file `architecture/workspace-flow.md`; `workspace.md` gets a `## Flow` section with one line and the link | `workspace.md` is at 11,744 of its 12,000 chars, and the area rule splits a file rather than drop facts | The whole `## Flow` section in `workspace.md`, over its cap |
| D-14 | (replaced by D-25) The unlisted-branch refusal of `set building` reads the records of every milestone of the initiative, since its milestones share `feat/<slug>` | A second milestone of the initiative would be refused on the branch that the first one made | Only the milestone's own `report.md`: the literal reading, which blocks every milestone after the first |
| D-15 | (replaced by D-25) `set building --ac-tests` skips the changed-file and unlisted-branch refusals and refuses unless the client HEAD is on the unit's client branch; the refused keys apply to every `set building` | The record comes right after the AC-test commit, where the branch exists, and the tamper check catches an uncommitted AC-test edit | Every refusal at each `set building` |
| D-16 | The client rules of the tamper check and the traceability apply in workspace mode, except to a unit whose recorded AC-test commits the root holds (built before workspace mode), which keeps the root rules | A done unit with root tests would get a traceability error for each AC once the mode is on | The client rules for every unit while the mode is on |
| D-17 | Setup writes the client's test paths into `testing.md` `## Test paths` with the `<path>/` prefix; the T-07 prompt change adds that line to `references/setup-workspace.md` | The tamper check and the hook match client files by those globs, and setup is their writer | A second section of client globs relative to the client root |
| D-18 | In workspace mode, the checker runs a client AC-test commit red in a temporary worktree of the client repo, added and removed in the fixed form; `agents/checker.md` gets the `- Workspace writes:` line too | The strict Done-when item asks the checker to see each AC-test commit red, and its read-only `- Workspace:` line allows no client worktree | Skip the checker's red run of a client commit and cite the test writer's run |
| D-19 | A reproduce verifier and a mutation run of a review use a temporary worktree of the client repo for client code, added and removed in the fixed form, by one sentence in `agents/verifier.md` and `agents/reviewer.md` (F-11, F-12) | Their root worktree holds no client code, and their read-only `- Workspace:` line allows no client worktree | The whole `- Workspace writes:` line in both, with commit rules that read-only agents never use |
| D-20 | The fixed write form also sets `-c submodule.recurse=false -c push.recurseSubmodules=no` (F-28) | A recursing switch or push runs git in a submodule under the submodule's own config, which the CLI does not read; the override also stops a global `submodule.recurse` | Refuse the recursion keys and read each `.git/modules/<n>/config`: more reads, and a global key still recurses |
| D-21 | Each recorded AC-test commit is checked in the repo that holds it, and an AC is traced by a map line or a root test (F-18; extends D-16) | A unit whose root AC-test commit predates the mode, and that records a client one after an amendment, could never pass its tamper check | One repo per unit, which fails on a mixed record |
| D-22 | The client tamper check and traceability read the unit's client branch (the client default branch when it is gone), not the client HEAD; the uncommitted-change check runs while the HEAD is on that branch (F-21) | A quick or another unit on another client branch gave every AC an error | The client HEAD, as the first contract said |
| D-23 | A workspace refusal of `set building` becomes a `- Gate 3: client repo: <items and Next>` blocker, and the session stops (F-07) | The Stop hook lets a session wait only on a stated blocker, and the three blocker kinds stay as they are | A new blocker kind in the Stop hook (a sensitive path and a file contract change) |
| D-28 | With workspace mode off, or a unit whose map lines name another workspace path, `check` skips the client tamper check and traceability of a unit whose recorded AC-test commits are client commits, with one warning per unit (F-06; the user's pick, 2026-11-27) | The contract sends the user to a mode-off run for root code, and those units would fail every later close | Keep the errors until the mode is on again |
| D-29 | When `refs/remotes/origin/HEAD` is unset and the client repo has a branch other than `main`, `master`, `feat/*`, and `fix/*`, `set building` and `check` refuse (rule `workspace-default`) with the command that points `origin/HEAD` at the default branch (F-39; the user's pick, 2026-11-27) | The unit range needs the real default branch, and a guessed one puts the client's own history in `workspace-trace` | Keep `main`, else `master`, else the whole branch |

## Learnings

- Most Medium findings were contract gaps the plan left open (a second milestone, mode off, the default branch).
- In the eval sandbox, git finds `git-receive-pack` on `PATH` for a local push, so a local bare remote needs `--receive-pack` with the real git (F-111).
- A write grader of git subcommands needs a command boundary: `merge\\b` also matches `merge-base` (F-112).
