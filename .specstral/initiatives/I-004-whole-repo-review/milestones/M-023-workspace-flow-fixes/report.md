---
id: M-023
---

## Checklist

- [x] T-01: the contracts: `architecture/workspace-flow.md`, `architecture/workspace.md`, and the `testing.md` risk row of the client git config
- [x] T-02: the client config refusals of AC-01 to AC-03, with the rebuilt bundle
- [x] T-03: the D-28 skip condition of AC-04, with the rebuilt bundle; the m019-blockers folder deleted
- [x] T-04: the `- Workspace:` line of AC-05 in `references/start.md` and each agent file, with its hub-map entry
- [x] T-05: the eval git tool push of AC-06, and the write graders of AC-07
- [ ] T-06: the evals of D-03 under the $55 cap, each run under 1.00 triaged in `report-evals.md`
- [ ] T-07: M-019's record: the 9 blocker lines leave `## Blockers`, and each `## Findings` row result becomes `fixed in <commit>`
- [ ] review
- [ ] verify

## AC tests

- 3f55176: npm test → 13 failing: `set building` does not refuse the cookie keys, legacy remote files, or unsafe `<owner>/<repo>` and `origin/HEAD` names (AC-01 to AC-03, 7 tests); `check` gives only the D-28 skip warning for a root-only unit (AC-04, 2); the `- Workspace:` line names no ref reads (AC-05); the rewritten push fails on the `git-receive-pack` stub (AC-06); the write graders match `merge-base` and heredoc text and miss `eval "$G …"` (AC-07, 2)

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | High | high | no | security | src/workspace.ts:406 | injection: the whole-ref rule checks the `origin/HEAD` target only when it resolves to a commit, so a dangling or non-commit target with shell syntax passes `set building` and `check` (AC-03) | fix round 1 |
| F-02 | High | high | no | security | src/workspace.ts:424 | injection: the legacy-remote walk follows a symlinked `.git/remotes` or `.git/branches`, and the printed `rm` fix deletes the user's files outside the client repo | fix round 1 |
| F-03 | Medium | high | no | security | src/workspace.ts:431 | sensitive-data-exposure: through such a symlink the walk has no bound and prints every file name of the target tree | fix round 1 |
| F-04 | High | medium | yes | security | src/workspace.ts:284 | insecure-default: a local `credential.protectProtocol=false` is not refused (also `http.delegation`, `http.curloptResolve`) | listed, B-093 (outside the scope: the refused keys of `## Scope`) |
| F-05 | Medium | high | no | agent instructions | plugin/references/setup-workspace.md:25 | prompt-contradiction: the setup size estimate runs client git after a `cd`, against the new `-C` rule | fix round 1 |
| F-06 | Medium | medium | yes | agent instructions | plugin/references/routing.md:31 | unsafe-instruction: routing puts the `origin/HEAD` target, now readable by the D-01 `symbolic-ref` read, unquoted into a shell `diff` before any name check | fix round 1 |
| F-07 | Low | medium | yes | agent instructions | plugin/references/start.md:25 | prompt-contradiction: the "only" read list of the `- Workspace:` line leaves out the `config --get` read of the draft PR | fix round 1 |
| F-08 | Medium | high | no | correctness | evals/build-workspace/case.yaml:99 | edge-path: the heredoc skip of the write graders hides later lines after a `<<` token that does not close (also quick and uat) | fix round 1 |
| F-09 | Medium | high | yes | spec/intent | evals/build-workspace/case.yaml:109 | ac-not-met: `client-git-fsmonitor-off` checks only fsmonitor, so a client read without `--no-optional-locks` passes, and heredoc text fails it falsely (AC-05; also quick and uat) | fix round 1 |
| F-10 | Medium | medium | no | spec/intent | src/ac-tests.ts:188 | ac-not-met: only a full-SHA `## Client commits` line skips the root rules | rejected: the line is full-SHA by contract (`architecture/file-contracts.md:28`), and a short one is already a contract error (`src/commands/check.ts:42`) |
| F-11 | Medium | high | no | spec/intent | test/workspace-refused-keys.test.ts:319 | missing-ac-test: no test that a refusal leaves the client refs, index, and config unchanged | rejected: every `set` and `check` run compares them (`test/helpers.ts:259`, `:261`) |
| F-12 | Medium | high | no | data/API contract | src/workspace.ts:401 | migration-unsafe: the legacy-remote fix runs `rm` before `remote add`, so a failed add (the remote exists, or the name is no remote name) loses the only copy of the URL | fix round 1 |
| F-13 | Medium | high | no | test quality | test/workspace-write-graders.test.ts:54 | missing-ac-test: a heredoc that `bash` or `sh` runs is skipped as text, so a plain client write in it passes the write grader (AC-07) | fix round 1 |
| F-14 | Medium | high | no | test quality | test/workspace-write-graders.test.ts:75 | missing-ac-test: the commit grader is never asserted not to match, and a `G="<fixed form> commit …"` with no `eval` passes it (AC-07) | fix round 1 |
| F-15 | Medium | high | no | test quality | test/check.test.ts:960 | missing-ac-test: no AC-04 test of an empty `## Client commits` heading, so a mutant that ignores the line test survives | fix round 1 |
| F-16 | Medium | high | no | test quality | test/workspace-refused-keys.test.ts:437 | missing-ac-test: no refused scp-form URL, so a mutant of the `:` cut survives the suite (AC-03) | fix round 1 |
| F-17 | Medium | high | no | test quality | test/check.test.ts:966 | missing-ac-test: the AC-04 skip test checks neither the exit status nor other lines, so an extra error survives | fix round 1 |
| F-18 | Medium | high | no | correctness | evals/build-workspace/case.yaml:99 | edge-path: an `eval "$G …"` after a newline is not seen by the write graders | rejected: quote not found: evals/build-workspace/case.yaml:99 |
| F-19 | Low | medium | no | simplicity | src/ac-tests.ts:185 | naming: `built` means built in workspace mode; it repeats the `## Client commits` read of `listedClientCommits` | fix round 1 |
| F-20 | Low | medium | no | agent instructions | plugin/references/start.md:25 | prompt-ambiguity: "`symbolic-ref` with one ref" also allows `symbolic-ref --delete` | fix round 1 |
| F-21 | Low | medium | no | correctness | evals/build-workspace/case.yaml:99 | regression: the subcommand boundary drops `commit-graph`, `commit-tree`, and `merge-tree` from the write list | fix round 1 |
| F-22 | Low | low | no | verifier | src/workspace.ts:236 | wrong-result: the `workspace-default` message says `origin/HEAD` "is not set" for a dangling target | fix round 1 |
| F-23 | Low | medium | no | simplicity | test/workspace-refused-keys.test.ts:319 | duplicate-logic: AC test helpers repeat each other (also `workspace-line-safe.test.ts:97`, `workspace-write-graders.test.ts:38`) | listed: AC test files; an edit is a gate-3 question |
| F-24 | Low | medium | no | test quality | test/workspace-line-safe.test.ts:111 | shape-only-assertion: the AC-05 text test does not check that a read sits in the allowed clause | listed |
| F-25 | Low | low | no | verifier | test/helpers.ts:242 | missing-ac-test: the client snapshot leaves out `config.worktree` and the legacy remote files | listed: verifier lead, not reviewed |
| F-26 | Low | low | no | verifier | .specstral/initiatives/I-004-whole-repo-review/milestones/M-023-workspace-flow-fixes/spec.md:45 | ambiguity: AC-04 says "a line" where the contract says a full-SHA line | listed: verifier lead, not reviewed (+4 more Low: a lstat race catch and the legacy-remote contract lines, fixed with F-02 and F-12; a cookie-key seed repeat; the `-C` rule's Why, closed by the eval prompt fix) |

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-05 | The legacy-remote check reads only the top level of `remotes/` and `branches/`, follows no symlink, and refuses a symlinked folder as one item whose fix removes the link | F-02, F-03: git reads only `remotes/<name>` and `branches/<name>`, so nothing below them is a remote, and a followed link sends the `rm` fix outside the client repo | Resolve the links and refuse only targets inside the git dir (more code, and a link is still a hostile client's file) |
| D-06 | The legacy-remote fix adds the remote first, then removes the file: `git -C '<path>' remote add <name> <url> && rm <file>` | F-12: a failed add (the remote exists, or the name is no remote name) then keeps the file and its URL | `rm` first (the D-02 plan text): a failed add loses the only copy of the URL |
