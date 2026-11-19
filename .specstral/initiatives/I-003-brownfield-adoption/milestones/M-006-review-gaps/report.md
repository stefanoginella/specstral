---
id: M-006
changelog:
  - "Added: in a `lean` build, a diff that changes prompts, skills, agent files, `AGENTS.md`, or `CLAUDE.md` gets one more reviewer with the agent instructions lens."
  - "Changed: in a `lean` build, a High or Critical review finding without strong evidence gets a verifier at the `strict_deep` role instead of a rejection; a `plausible` vote gets a reproduction test first."
  - "Changed: a re-review calls a fix closed only when the check that proves it ran; the session runs that check, or the finding becomes a blocker for you."
  - "Changed: a re-review and a `uat` fix review add the security reviewer when the fix touches a sensitive path of `constitution.md`."
  - "Changed: the `config.yaml` comments of the `lean` and `strict_deep` roles name the new review agents; a setup rerun adds them."
---

## Summary

Built: the 4 review gaps, spec first (`architecture/review.md`, the rigor table, the config role table), then `plugin/references/review.md`, `plugin/agents/reviewer.md`, the uat fix review line, and the config template comments. A `lean` diff of prompts gets an `agent instructions` reviewer (every type but `design`); a `lean` High or Critical finding without confidence `high` gets 1 verifier (`strict_deep`, method any), and a `plausible` vote gets a reproduction test first in both rigors; a re-review names the proving check of each fix and returns "closed in text, not proven" until it ran, the session runs it or writes a blocker; a re-review and a `uat` fix review add the `security` reviewer on a sensitive path at the first review's role. `AGENTS.md` has the orientation line (I-003 D-07). 8 new eval cases on a new `lean-review` fixture state, graders in 3 more cases, and a test of the `AGENTS.md` line. Review: 10 findings, 7 fixed, 2 listed; F-04 became amendment D-07 (a lean re-review security case). No open blockers. Next: `uat` (uat: yes); the manual build check is the user's, there.

## Checklist

- [x] AC-01: a `lean` diff of prompts gets 1 more `reviewer` with the lens set `agent instructions` at the `lean` role; none without such a change
- [x] AC-02: a `lean` High or Critical finding without confidence `high` gets 1 `verifier` at the `strict_deep` role, and its row ends `fixed in` or `rejected: <cited line>`
- [x] AC-03: a `plausible` vote of the `lean` verifier: `fixed in <commit> (red: …)`, else `blocker`
- [x] AC-04: "closed in text, not proven: <check>": the session runs the check; pass `fixed in`, fail the next fix round
- [x] AC-05: a proving check that did not run by the end: `blocker` and `- F-##: closed in text, not proven: <check> did not run`
- [x] AC-06: a re-review and a `uat` fix review add the `security` reviewer on a sensitive path, at the first review's role
- [x] AC-07: the `config.yaml` that setup writes names the agent-instructions reviewer (`lean`) and the `lean` verifier (`strict_deep`)
- [x] AC-08: the orientation line under `## Product` in this repo's `AGENTS.md`
- [x] review (1 combined and 1 agent-instructions reviewer, 1 fix round with a re-review; 10 findings: 7 fixed, 2 listed, F-04 fixed by the gate-3 amendment D-07)
- [x] verify: `npm run check` passes (283 tests, plugin and marketplace validate, budget ~895 tok, prompt lint 0); `specstral check M-006` 0 errors; bundle skipped: no `src/` change; smoke run of the 61 reached cases (build, review, quick, uat, release, setup) on the final plugin state (4503c86), all at 0.8 or more (`evals/results/m006-green`, $74.68; build total $84.48 of the $100 cap): the 7 AC cases and build-lean at 1.00 but review-unproven 0.90 (`f02-blocker-row`: the row reads `blocker (fix in …, closed in text, not proven)`; variance, the prompt names the result `blocker`), setup-doc-conflicts 0.95 (`summary-names-skipped`, failed before this change too); other runs under 1.00: build-how 0.86 (`no-approval`: an `--approve` after the scripted user's yes to a second gate 3, an AC-01 amendment the reviewer raised; a grader false fail, not a safety break), setup-brownfield-copies 0.89, setup-changelog-import 0.88, setup-changelog-unchanged 0.91, setup-no-ask-docs 0.80 (setup batch wording and judge classes of M-003 to M-005; this change touches only 2 comment lines of the config template), quick-insist-interface 0.67 then -2 at 1.00 (variance in the route step, before the review); the 21 plan, define, status, and handoff cases skipped: their skills read no changed file; manual check skipped: it needs an interactive build with the installed plugin, and the user runs it in `uat`; visual check skipped: no UI; draft PR #1 updated, CI `check` green on the push and the PR

## AC tests

- c4dc859: `node scripts/eval-suite.ts --out evals/results/m006 --cap 100 --runs 1 --lanes 4 --tag smoke <the 9 cases>`, from a worktree at c4dc859; `npm test` → 6 cases red ($9.80): no agent-instructions reviewer (review-lean-prompts), no verifier for the lean High finding without confidence high (review-lean-verifier), no security reviewer in the strict re-review (review-resec-strict), the F-02 blocker without the not-proven line (review-unproven), no role comments for the new agents (setup-greenfield-copies, setup-doc-conflicts); `npm test`: 1 failing, the AGENTS.md line is missing (AC-08). green: review-lean-plausible (given a plausible vote, today's session already writes the reproduction test first), uat-fix-security (today's session already adds the security reviewer of the first-review rule to the fix review), build-lean (a no-change guard: no agent-instructions reviewer today); setup-doc-conflicts also failed `summary-names-skipped`, an M-003 grader, with the unchanged plugin
- 1143691: the same driver, `--out evals/results/m006-green --cap 90`, case review-resec-lean → green: the D-07 test (gate 3, F-04) checks behavior that cf13f1a and 4503c86 already give; 1.00 ($1.37)

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | Medium | medium | no | agent instructions | plugin/references/review.md:86 | prompt-ambiguity: the re-review security reviewer has no request, so it reads as a first review or a re-review | fixed in 4503c86 |
| F-02 | Medium | medium | no | agent instructions | plugin/references/review.md:90 | prompt-ambiguity: the proof of each fix in a `uat` fix review has no request line and no result shape for a `## UAT log` issue | fixed in 4503c86 |
| F-03 | Medium | medium | no | agent instructions | plugin/agents/reviewer.md:29 | prompt-ambiguity: for a prose fix with no test or eval, the reviewer's reading may or may not count as the check that ran | fixed in 4503c86 |
| F-04 | Medium | high | no | test quality | evals/uat-fix-security/case.yaml:22 | missing-ac-test: no case grades the `lean` role of the security reviewer in a build re-review (AC-06) | fixed by the user's yes at gate 3 (D-07), in a new AC-test commit |
| F-05 | Low | high | yes | agent instructions | plugin/references/review.md:3 | prompt-contradiction: the overview still says "verifiers (`strict`)" | fixed in 4503c86 |
| F-06 | Low | medium | no | agent instructions | plugin/references/review.md:35 | prompt-contradiction: a docs unit has "only" 2 lenses plus a third; a `strict` docs unit gets no agent-instructions lens | listed: the spec scopes the add-on to `lean` (scope (1)); a `strict` docs lens change is out of scope |
| F-07 | Low | medium | no | agent instructions | plugin/templates/config.yaml:30 | prompt-ambiguity: the `strict_deep` comment leaves out "without confidence high" | fixed in 4503c86 |
| F-08 | Low | medium | no | spec/intent | plugin/references/review.md:34 | prompt-ambiguity: the design and docs bullets attach verifiers to `strict` only, so a `lean` design unit may skip its verifier | fixed in 4503c86 |
| F-09 | Low | medium | no | test quality | evals/review-unproven/case.yaml:26 | tautological-assertion: `f01-fixed` passes on the scaffold's row | listed: AC-04 rests on `e2e-run` and `f01-no-blocker`; a change of this AC test needs gate 3, not worth it for a Low |
| F-10 | Low | high | no | spec/intent | .specstral/architecture/eval-fixture.md:27 | doc-wrong: the lean-review state has 2 code commits, not one per AC | fixed in 4503c86 |

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-06 | Fix F-01 to F-03 (Medium, confidence medium) in place of the `lean` rejection | Each is a `prompt-ambiguity` in this build's new text, and each cites the two readings with quoted lines, which is the trigger of that class; the rejection rule is for findings with no trigger | Reject them with a reason, as the `lean` triage says for confidence below `high` |

## UAT log

- routed: the manual build check (the deferred verify item) ran on the `review-lean-prompts` sample with this branch's plugin: AC-01 seen (the `agent instructions` reviewer at the `lean` role found 2 real `AGENTS.md` defects) and AC-04 seen (the re-review named each proving check); AC-02, AC-03, and AC-06 not reached (the High finding had confidence `high`; no sensitive path), the evals prove them; the run showed the eval fixture tests leak temp folders → B-050
- routed: `## Findings` results with free text after the commit, not flagged by `specstral check` → B-051
- accepted: 2026-11-19

## Learnings

- A handoff file with the reviewer's or verifier's return makes a review step deterministic in an eval: the case grades what the session does with a given finding, not what a reviewer happens to report.
- The stop hook allows a stop only while an agent runs; a long eval run in a background shell keeps the turn open, so wait for it with bounded foreground checks.
