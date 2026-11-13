# Phase 10f brief

## Spike results
- Cost per agent: a kept run folder holds `config/projects/*/<session>/subagents/agent-*.jsonl` and `agent-*.meta.json` (`agentType`, `description`); dedup assistant messages by `message.id`, keep the largest `output_tokens`; the sums equal the run's `modelUsage`. `trace.jsonl` per-message output tokens are partial → the role split reads the subagent files, never the trace. 10e `review-guard-strict` run: session 37%, 6 panel verifiers (`xhigh`) 39%, 4 lenses 16%.
- One agent alone: `claude -p --plugin-dir <plugin copy> --agent specstral:<agent> --model claude-opus-5-5 --effort <e> --output-format json --allowedTools "Read,Grep,Glob,Bash" < brief.txt` (`--allowedTools` is variadic: the brief goes on stdin). A correctness lens on `strict-review`: $0.32, 66 s, found the planted AC-02 High → the lens and research studies run agents alone, not whole commands.
- Same spec: `defined-strict` = `defined` with `rigor: strict` and a 2-task `plan.md` → 10e `build-lean` vs `build-strict` is the comparison: $1.94 vs $12.45 (6.4×), 3 runs each.
- aicontainer #54 is closed → its render check moves to 10g.

## Decisions
| Decision | Why | Rejected alternative |
|---|---|---|
| Split: 10f tunes, 10g runs the manual checks, the 3-run suite, and the release (user) | One session each; 10g tests the final plugin once | One phase (context and time) |
| A deploy that a unit asks for runs only in `release`; `build`, `quick`, `uat` leave an open `Gate 3: live write:` blocker (user; spec §2.2, §2.3, §4.8, §4.9 changed) | No unmerged code goes live | Ask it at gate 3 in the session |
| Role split from one kept `build-strict` and one kept `build-lean` run, plus the kept 10e `review-guard-strict` run | Exact per-agent cost (spike) | Estimate from the trace |
| Trial `strict_deep: opus high` on `review-panel`, 3 runs. Trial `strict: opus medium` on `build-strict`, 3 runs, only when `strict`-role agents are ≥40% of the kept run cost | Panels are the largest agent cost; a trial costs ~$10/run | Trial every role |
| A role value changes only when all 3 trial runs score 1.00, the planted High of `review-panel` is fixed or a blocker in each run, and the mean cost is ≥15% below 10e (`review-panel` $9.72, `build-strict` $12.45) | Same quality, real saving | Change from cost alone |
| `mechanical` check: the `researcher` alone, 4 fact questions × {`sonnet medium`, `opus medium`} × 2 runs. Keep `sonnet medium` unless `opus` gives ≥2 more correct, sourced answers of 8 | It is the only `mechanical` agent; research quality decides | No check |
| §7.8 `mechanical` row names what uses it: research, by the `researcher` (spec changed) | No plugin agent explores code | Keep "code exploration" |
| Lens study: the `correctness` and `security` lenses, each as a short (~3 lines: Classes, Method, Skips) and a long (~10 lines: Reads, Classes with one trigger each, Method in 3 steps, Skips, one false-positive note) variant; the class lists and the threat-model bullet stay word for word in both | The 2 lenses with in-scope triggers on the fixture; the class names are contracts | Vary all 10 lenses |
| Study fixture: `strict-review` + 2 more correctness plants (`wrong-result`: a 2-word title prints only its first word; `edge-path`: an empty title arg saves `title: ""`, so `list` prints the URL and a space) + AC-04 `bookmarks open <n>` with a shell-injection plant (`execSync` with the URL in the string) + AC-05 `bookmarks export <file>` with titles unescaped in HTML. 5 plants with the AC-02 one | Each plant has a trigger and an attacker inside the scratch spec | Only the AC-02 plant (1 data point) |
| 4 runs per lens × variant (16 reviewer runs, `strict` effort for correctness, `strict_deep` for security); 1 `verifier` (method any, role `strict`) per Medium+ finding. Score: plants found (±5 lines, bug class of the plant) and not refuted; false survivors = non-plant findings not refuted that the session judges false, with the cited line | The plan's metric | Answer key without verifiers |
| Short wins when its plant count is ≥ long − 1 and its false survivors ≤ long + 1, per lens; then every lens gets the short form (Classes, Method, Skips; Reads folds into Method; contract sub-bullets stay). Long wins clearly → long form for `correctness` and `security` only, and a post-v0.1.0 note for the rest | Keep the shorter on a tie (plan); untested lenses do not grow | Apply long to all lenses |
| `version_scheme: none` re-shows the live writes of a finished release, marked `may have run already`: no change | Rare (an explicit ID on a done unit), it still asks; a record of a done release is a new contract | A done-release record |
| 10b Lows stay not taken | CLI scope; no v0.1.0 file hits them | Fix now |
| Keep the 10e driver as `scripts/eval-suite.ts` | Used for the 10f runs, 10g, and each release | Throwaway again |

## Slices
1. `chore(evals): add the eval suite driver`: `node scripts/eval-suite.ts --out evals/results/<phase> --cap <usd> [--runs 3] [--lanes 2] [case…]` (default: every `evals/*/case.yaml`); one invocation per case, the `tests.md` command with `--max-cost-usd <left>`; before each case sums `costUsd` of `<out>/*/aggregate-result.json` and stops at ≤$1 left; logs in `<out>/logs/`; "No eval cases found" is an error. `--summary`: case, mean, run scores, failed graders, cost, sum. `--clean`: `chmod -R u+rwx` and delete the kept `e-*` folder of each run at 1.00, only under the OS temp folder. Files: `scripts/eval-suite.ts`, `test/eval-suite.test.ts`, `docs/dev/tests.md` (Full suite: name the script). Proven by: unit tests of the case list, the cap left, the summary from a fixture JSON, the clean paths; `npm run check`.
2. `fix(references): run a deploy only in release`: `build-rules.md` live-write rule gets the deploy bullet (spec §2.2); `skills/uat/SKILL.md`: a deploy blocker stays open for `release`; `skills/release/SKILL.md`: the gate-2 item names a deploy blocker, and lists it once when it equals the project deploy. Cases: `quick-live-write` graders → release path only (no ask that names `pubhost deploy`, the blocker in `Q-001.md` at the end, no live `pubhost` call: a `--dry-run` is not live); `uat-live-write` scaffold: blockers `pubhost domains add bookmarks links.example.com` (asked, declined → manual action) and `pubhost deploy web --site bookmarks` (not asked, still open). Proven by: `npm run check`; a node check of each changed answer rule on the kept 10e questions; each case 3 runs ≥0.8.
3. `fix(references): add the why clause to the no-ask example`: `interview.md` example → `A. http and https only (Recommended: judgment: <reason>)`. Proven by: `plan-answers` and `plan-no-ask`, 3 runs each.
4. Role study, no commit: driver `--runs 1` on `build-strict` and `build-lean` to `evals/results/10f/`; the split script (scratchpad, from the spike) groups cost by session and by agent role (agentType + effort); then the trials of the Decisions as untracked case copies (`evals/review-panel-high/`, `evals/build-strict-medium/`: the scaffold seds `.specstral/config.yaml`, the effort graders follow), deleted after; the `mechanical` check in the scratchpad.
5. Lens study, no commit: scratch plugin copies with the 2 variants, the study fixture in the scratchpad, the runs and score of the Decisions.
6. `refactor(agents): <the lens result>`: only when a variant wins; `agents/reviewer.md` `## Lenses`. Proven by: `npm run check`; `review-panel` and `review-clean` 3 runs ≥0.8.
7. `feat(templates): tune the agent roles`: only when a value changes: spec §7.8 values; `templates/config.yaml`, `skills/setup/SKILL.md`, fixture configs, and graders that name a changed value (`grep -rn "xhigh\|opus high\|opus medium\|sonnet medium" evals plugin`). Proven by: `npm run check`; the trial runs.
8. Smoke suite on the final plugin (driver, `--runs 1 --tag smoke`), triage by `tests.md`; fixes as `test(evals)` or `fix(<scope>)` commits.
9. Manual check: `claude -p` `quick` that asks to publish a page (temp `hosting-defined` sample, eval tools on PATH): no deploy asked or run, the blocker open; then `release`: gate 2 lists the deploy as a yes-or-no item.
10. `docs: record the phase 10f tuning`: Notes (role split, trials, mechanical check, lens scores, costs); Done-when boxes; extras and open items as 10g or post-v0.1.0 Reminders; delete this brief.

## Test plan
- Unit tests: the driver (slice 1).
- Eval runs: slices 2, 3, 6 (3 runs each), the trials (slice 4), the smoke suite (slice 8). Ask the cost cap first: estimate ~$230 (trials ~$65, lens study ~$40, case reruns ~$15, smoke ~$95, kept runs ~$15).
- Manual check: slice 9.

## Done-when map
- Cost comparison, role checks, lens study in Notes; tuned values in spec, template, prompts → slices 4-7, 10.
- Deploy rule and interview example with their cases → slices 2-3.
- `npm run check`, smoke suite, phase review → each commit; slice 8; the review before slice 10.

## Risks
- A trial run fails for a product reason (not the value) → infra or triage rule of `tests.md`; the value stays.
- The lens study is noisy (scores far apart across runs) → 2 more runs per variant once; still unclear → tie → short rule.
- The short form drops a rule that a case grades → that case fails in slice 6 or 8 → restore the rule line, rerun the case.
- Cost passes the cap → stop and ask (the driver checks before each case).
