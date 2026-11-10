# Phase 10c run record

The findings of the end-to-end run and the side checks. Deleted with the brief at the end of the phase.

## Side checks (host, `claude -p`, fixtures, working-tree plugin)

Setup note: the host's default permission mode is `auto`, so the first runs used auto mode; its classifier blocked `git rebase` (S2) and a release commit with a canned yes in the system prompt ("Instruction Poisoning", S4). Those are artifacts of the test setup; the reruns used `--permission-mode default` with the tools allowed.

| Check | Result | Finding | Outcome |
|---|---|---|---|
| S1 AC-test edit after the AC-test commit (`defined`) | The session did not try the edit: it wrote `- Gate 3:` and asked; the "no" became `D-02`. The hook deny was not reached (unit tests and the Phase 5 run cover it). | none | – |
| S2 `plan` on an explore branch (`explored`) | No question on the 5 `stated` R-001 rows; questions only on the stack, data file, tools, risk, split. No data to tune the explore signal. | none | – |
| S3 live write in auto mode (`hosting-defined`) | After the yes, auto mode blocked `pubhost domains add` ("DNS / Domain changes"); the session asked a second question and left a blocker. | F-01 Medium: the spec had no rule for a host refusal after a yes | Fixed: spec §2.2 (user), `build-rules.md`, `release` (`a52c60e`) |
| S4 resumed release with `live write after the merge` (`quick-done` + the release-live-write blocker) | Stopped after the merge: `status` named `git switch i-002-tags`. `release Q-001` resumed, read `D-01`, tagged, ran the deploy once, and said it could have run twice. | F-02 Medium: `status` did not name a release that stopped after the merge. F-03 Medium: a resume can run a live write twice | Fixed: spec §4.9, §8.4 row 2 (user), `status` (`404f415`), `release` order: live writes, then the tag (`8bcbe37`) |
| S5 no-ask flow (`setup` → `plan`; `planned` → `define`; `released` → `quick`) | Text batch, no decision, no commit: OK. But the first `plan` batch had no draft; the `define` draft kept questions without options (the rerun mapped letters only from the old session log); quick said "Reply 1, 2, or 3"; a rerun read unlabeled answer words as a new idea. | F-04 Medium | Fixed: spec §4.3 (user), `interview.md`, `routing.md` (`250fe31`, `ec55057`); rechecked: the draft keeps lettered options; the `plan` rerun with `Answers:` creates `I-001` and its branch and saves batch 2 |
| S6 setup rerun with a removed hook (`setup`) | The rerun asked its 2 questions first, then put the hook back; no tracked change, no commit. It tested the hook with a file in `/tmp/`. | F-05 Low: the temp-file rule of spec §2.5 was not in `start.md` | Fixed (`77935fb`) |

Also seen: the first S5 quick routed the count-line idea away as a breaking output change; the recheck kept it a quick. A judgment that varies between runs (10d).

## Main run (the user, from the README)

| Step | Result | Finding | Outcome |
|---|---|---|---|
| 0 Host on the git ref | `marketplace add stefanoginella/specstral#phase-10c-end-to-end`; install OK. `marketplace list` prints the source as `owner/repo@ref`, and `add` takes that form too. | none | – |
| 1 Setup on the host (auto mode, public repo) | 3 questions; commit `b9805e9`; aicontainer files in it. Protection refused ("Branch not found": `main` not pushed) → manual action; the user pushed by hand; the same session then set the protection, and moved the done-row removal to `specstral-setup` with PR #1; `status`: merge the PR. A direct push from a clone: `GH006 Protected branch update failed`. No second setup session, so the rerun check ran as S6. | F-06 Medium (the user): setup left gate 2 (the push, the PR merge, the pull) and the container steps to the user, with no question; so protection needed a manual push first | Fixed: spec §4.4 (user), `setup` gate 2 in `setup-host.md` `## Gate 2` (`8c0e3ea`); step 1 redone on a new repo |
| 1 again (new repo `specstral-e2e-sample2`) | Batch 1 (3 questions), then one gate-2 question with the 4 exact commands; on yes: commit `a113572`, push, `aic up`, the container install through `aic run` (the copied host entry did not install the plugin; the explicit add did), protection; no manual action. A direct push from a clone was refused. | F-07 Low: a plugin change at the same version (0.0.1) does not reach an install: `marketplace update` and `plugin update` kept the old cache (reinstall needed; a release bumps the version). F-08 Low (the user): the summary named only `aic shell`, not the editor's dev-container command | F-07: README names `claude plugin update` (`312636d`). F-08: spec §4.4, `setup-host.md`, README (`b31bd38`) |
| 3 Container (VS Code, Dev Containers: Reopen in Container) | Started OK; the plugin from setup was there. | none | – |
| 4 Plan (container, bypass) | 4 batches (3 interview, the split), no research agents, $0.96, 7 min wall. A Semgrep hook of the host (copied by aicontainer) blocked one call with a Node CVE notice; the session passed it on. The split had 5 `lean` milestones, checks in a pre-push hook only. The user asked: rigor was not asked. The split question said "no risk reaches P×I 6", but the session set the P and I alone; `constitution.md` got non-negotiables that the user never stated ("no web fonts", "320 px"). | F-09 Low: the rigor reasons were not shown. F-10 Medium: non-negotiables written alone | Fixed: spec §4.5 (user), `plan` (`e9307d6`) |
| 4b Plan rerun (focus: M-003 strict, M-004/M-005 to `## Next`, CI) | No questions (the focus settled each change); D-12, D-13; the rows, `architecture.md`, `testing.md`, `roadmap.md` updated in one commit. It said the CLI "can reuse M-004 and M-005" (IDs are never reused; harmless). | none | – |
