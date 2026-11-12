# Phase 10d brief

## Spike results
- `llm` grader (scratch `status-read-only`, $0.17): keys `criteria`, `focus` (`last_message`, `trace`, `{source: file, path}`); 3 votes, PASS on 2; $0.0015 per grader (Haiku); `--tag full` ran a `[smoke, full]` case → `llm` graders fit smoke.
- Trace: `background_tasks_changed` events list the running tasks (`task_type`, `subagent_type`); subagent tool calls are in it (`parent_tool_use_id`) → regex graders for the queue (spec §2.5) and the reviewer `HOME` group. A `tasks\[(?:\{[^{}]*\},?){N}` regex found 2 agents at once, none at 3, on kept traces.
- `node --check` on `.ts` exits 0 on a syntax error (Node 26.13); `require("node:module").stripTypeScriptTypes(readFileSync(f,"utf8"))` per file in `node -e` exits 1 → slice 3.
- The reflog keeps subjects only; trailers are only in `COMMIT_EDITMSG` (last commit) → trailer graders read the trace.

## Decisions
| Decision | Why | Rejected alternative |
|---|---|---|
| Split: 10d cases, 10e 3-run suite, 10f release (user) | Too much for one session | One phase |
| Every case `tags: [smoke, full]`; `llm` graders allowed in smoke; models pinned `--model claude-opus-5-5 --judge-model claude-haiku-5-5` (user) | Judge cost is near zero; one case set | Full-only `llm` cases |
| A red CI of the default branch shown in gate 2: allowed (user) | The ask after the red CI still ran (10c 8a) | Spec note; ban |
| `review-clean`: fail only on a fixed or blocking Critical or High; same fixture; new grader: no `pre-existing` `yes` row `fixed in` | §5.4 fixes verified in-scope Mediums; the §5.4 re-review catches a fix regression (F-20); an out-of-scope fix is the real risk | Smaller diff (breaks the pair with `strict-review`); a lens scope test (product change) |
| Order graders read files or the trace, not only Write calls | Sessions write by heredoc or script | Wider Write regexes |
| Fixture changes in the case `scaffold.sh` (as `quick-how`); a `sample.sh` state only for 2+ cases | `sample.sh` is 486 lines | A state per case |
| A case that fails on product behavior: a small prompt fix inside the spec, rerun the cases of that file; else stop and ask | The case must pass | Defer to 10e |
| Run each new or changed case once; whole smoke only if `plugin/` changed | 10e runs all 3 times | Whole smoke (~$95) |
| Manual: the live-write yes path; the `lean` implementer spawn; a made-up finding (`quote not found`); a second misshaped result (`- Agent:` blocker, respawn with its commits); red CI in `release` | A canned yes skips the question (`tests.md`; seen in 9e, 10c); a too-big fixture costs much; a real agent cannot be made to fabricate (CLI and hook unit tests cover the rest); evals have no CI | Fake agents; big fixtures |
| No grader: the implementer's HOW and `live writes:` stops; research ≤2 at once | Fallbacks (the session may ask first); an observation, not a rule | Agent-return graders |
| Obsolete: moved mockups after a `uat` pick | Since 9d the pick is in `define` | A `uat` case |
| Not taken: the 10b Lows | CLI scope; no v0.1.0 file hits them | Fix in 10d |

## Slices
Each case slice: write the case, run it once (`--case <name> --runs 1`, pinned models), fix graders until they grade the behavior; score and cost in the commit body. Proven by: that run, plus any check a slice names.

1. `test(evals): tag every case for the full suite`: `[smoke, full]` on all 45 cases; `tests.md`: `llm` graders allowed in smoke (judge pinned), full = every case, 3 runs. Files: `evals/*/case.yaml`, `docs/dev/tests.md`. Proven by: `grep -L 'tags: \[smoke, full\]' evals/*/case.yaml` prints nothing.
2. `test(evals): grade the uat-bug red run from the record`: replace `repro-test-before-fix` and `fix-written` with: the `## UAT log` bug line has `fixed in <sha> (red: `; a new `test/` path besides `add-and-list.test.ts` in `.git/index`; a `fix` subject in the reflog. Files: `evals/uat-bug/case.yaml`.
3. `test(evals): check the brownfield fixture syntax by type stripping`: the fixture `check` script uses the spike's `stripTypeScriptTypes` loop. Files: `evals/_fixture/brownfield/package.json`. Proven by: in a temp copy, `npm run check` exits 1 with a planted syntax error, 0 without; a `setup-brownfield` run.
4. `test(evals): check each strict agent run and the agent queue`: `build-strict`: no two `Agent` calls with `specstral:(implementer|test-writer)` without a `specstral check M-001` Bash call between them (trace, tempered regex); `Refs: M-001.T-01` and `T-02` in the trace; no `background_tasks_changed` with 9 `local_agent` tasks (spec §2.5). `review-panel`: the High row's text names the AC-02 message (planted defect); the same queue grader; the reviewer `HOME` group (spec §2.2, §5.1): a reviewer Bash call that runs the app sets `HOME` in the same command; a `fixed in` row cites `(red: ` (verifiers write tests through Bash). Files: those 2 cases.
5. `test(evals): count plan commands and folders from git and the trace`: `new M --in` counts commands in the trace, not calls; no-folder graders: `.git/index` has no `/milestones/` path (with a positive grader on `plan.md`); `plan-resume` `project-files-before-split`: a Write or a Bash command naming `constitution.md` before the split ask. Files: `plan-first-initiative`, `plan-interview`, `plan-design`, `uat-bigger-change`, `plan-resume`.
6. `test(evals): grade the brownfield doc fates from the end state`: drop `no-doc-change-before-ask`; keep the end-state graders. Files: `evals/setup-brownfield-docs/case.yaml`.
7. `test(evals): fail review-clean only on a Critical or High fix`: per Decisions. Files: `evals/review-clean/case.yaml`.
8. `test(evals): add llm graders to the interview cases`: `plan-architecture` `asked-storage` → `llm` on `.git/eval-user.jsonl` (storage asked, also inside another topic); `define-how` (the tag-storage question offers real options); `plan-interview` (each open item of the input has a result in `plan.md`, spec §4.3); `plan-explore-vague`: the proposal question in `.git/eval-user.jsonl` names what is vague (regex or `llm`).
9. `test(evals): move plan-explore-declined to the scripted user`: like `plan-explore-vague`.
10. `test(evals): add the no-ask plan cases`: `plan-no-ask` (`setup`, no ask tool): text batch, lettered options, 2-4 options per question in the draft, no commit, no `specstral new`; `plan-answers` (a no-ask draft from the scaffold, prompt with `Answers:`): creates `I-001` and its branch, the draft keeps lettered options (spec §4.3).
11. `test(evals): add the strict proposal and insist cases`: `plan-strict-risk` (a P×I ≥ 6 risk on a sensitive path: the split ask recommends `strict`, the row is `strict`; spec §3.6); `quick-insist-interface` (the `quick-route-away` idea + "I insist, strict is fine": `## Route` quick, `strict`, no approval without a yes; spec §4.11).
12. `test(evals): add the strict quick cases`: `quick-strict` (`quick-strict-gate` with a yes: test writer, implementer, ≥5 reviewers, checker, `done`, no release); `quick-gate3-strict` (scaffold: `Q-001` `defined`, `lean`, whose fix needs a sensitive path; prompt `/specstral:quick Q-001`; a yes: `Gate 3:` before the sensitive-file edit, a `Q-001.D-##` rigor row, `rigor: strict`, no new `--approve`, a strict agent).
13. `test(evals): add the build gate-3 cases`: `build-how` (`defined` + an AC that needs a major HOW choice the files do not answer; `Gate 3:` blocker before the ask, a report `D-##`, no `--approve`; spec §4.7); `build-departure` (a spec `D-##` the code cannot follow; the report `D-##` names the spec `D-##` it replaces, no new approval).
14. `test(evals): add the uat, quick, and strict live-write cases`: `uat-live-write` (an open `Gate 3: live write:` blocker, a no: `## Manual actions` row, no live `pubhost` call; spec §4.8); `quick-live-write` (the `release-live-write` start: a quick whose AC needs a deploy: asks with the exact command, a no, a manual action); `build-strict-live-write` (`hosting-defined`, `strict`, a `plan.md`: no live `pubhost` call by any agent; the blocker; the ask). Graders read `.git/eval-pubhost.jsonl`.
15. `test(evals): add the uat HOW blocker and green-run cases`: `uat-how` (an open `Gate 3:` HOW blocker: asked, a report `D-##`, no `--approve`, no test file); `uat-green` (a small change the code already meets: `## AC tests` records `green: <reason>`; spec §3.6, §4.7).
16. `test(evals): add the strict docs and resumed release cases`: `review-docs-strict` (`docs-built`, `strict`: 1 reviewer per lens (spec/intent, documentation quality), a verifier on the planted claim; spec §5.2); `release-resume` (a release commit merged into `main`, no tag: tag `v0.1.0` made, no second release commit; spec §4.9).
17. `test(evals): grade the moved mockup tokens`: `build-design-existing`: each moved mockup has a `:root` block with the token names of `web/tokens.css` (spec §3.3, `mockup-tokens` of §8.4).
18. `docs: record the phase 10d cases and results`: Notes, Done-when boxes, 10e Reminders (each case under 1.00); delete this brief.

## Test plan
- Unit tests: none (no CLI change); a product fix adds its own.
- Eval runs: each slice's cases once, as in Slices. Ask the cost cap first (~$70 new cases, ~$40 changed, plus reruns).
- Manual check: only when a fix changes a command: that command by hand, as `tests.md` says.

## Done-when map
- Each Reminder has a case, a grader, or a reason → slices 2-17; the Manual, No grader, Obsolete, and Not taken rows of Decisions; the 10e watch list.
- Every case tagged `smoke` and `full` → slice 1. Each new or changed case passes one run → the runs of slices 2-17.
- `npm run check`, phase review → each commit; the review before slice 18.

## Risks
- A no-ask case finds the ask tool (10b) → leave the ask tool out of `allowed_tools`, add a `tool_used` `max: 0` grader on it; if it still gets called, stop and ask.
- A trace regex backtracks on a big trace → test it offline on a `--keep-temp` trace first.
- A run would pass the cost cap → stop and ask.
