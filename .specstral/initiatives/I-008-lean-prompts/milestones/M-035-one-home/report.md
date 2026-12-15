---
id: M-035
---

## Checklist

- [x] T-01: spec first: the secret, prompt-rule, project-file, principle, review, and CLI contracts and the lint row of `testing.md`, by D-01 to D-06
- [x] T-02: split the secret rule into the core and the session line, and the `secrets-session` lint rule
- [x] T-03: the agent copies of B-238 and B-153: line labels, equal-line rules, and the whole `- Confidence:` line
- [x] T-04: the session copies: `close.md` points to `start.md`, and B-100 in `review.md`, `reviewer.md`, and `close.md`
- [x] T-05: the `shared-run` lint rule with its allow list
- [x] T-06: the `Setup:` line of `specstral status`, and the rebuilt bundle
- [x] T-07: the eval case of D-05 and its hub-map and reach entries
- [ ] review
- [ ] verify

## AC tests

- 71d6193: node --test test/one-home-lint.test.ts test/shared-run-lint.test.ts test/status-setup-line.test.ts test/review-env-file.test.ts test/status.test.ts test/workspace-root.repro.test.ts; node scripts/check-evals.ts → 23 failing of 72: `lintSharedRuns` and `SHARED_RUN_ALLOW` are not exported (AC-06); no `secrets-session`, `line-numbers`, `adhoc-reads`, or `history` rule, and the whole `- Confidence:` line is not compared (AC-03, AC-04); the agent files name the session-only cases, no `- Secrets in a session:` line, `close.md` states its own `rotate` rule (AC-01, AC-02, AC-05); `status` prints no `Setup:` line (AC-08); `review-env-file` scaffold in a temp folder: `rotate-token-row`, `rotate-password-row`, `file-finding-row` fail (AC-07, free graders); the M-014.AC-01, rows, and workspace-root status outputs changed to the AC-08 result

## Blockers

- Gate 3: F-08: the `Setup:` line compares the block with the installed template only, so a teammate on an older plugin is told to rerun setup, and that rerun writes the older block back into the tracked `AGENTS.md`. A fix changes AC-08. (A) keep AC-08 as approved and add a backlog row for a versioned block; (B) amend AC-08: the block records the plugin version, and `status` prints the line only for an older block (a re-define of AC-08, new AC tests).

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | Medium | medium | no | security | plugin/references/start.md:25 | sensitive-data-exposure: the placeholder and local-default cases moved to the session line, but only the agent that saw a value can compare it | fix round 1 (plausible: test first) |
| F-02 | Medium | medium | no | security | plugin/references/close.md:22 | sensitive-data-exposure: the per-variable row of a newly tracked secret file meets "an unseen value gets none" of the session line | fix round 1 (plausible: test first) |
| F-03 | Medium | high | no | correctness | scripts/lint-prompts.ts:346 | edge-path: `shared-run` skips a labelled line in every file, not only in the files of the label's rule (also spec/intent) | fix round 1 (confirmed, red repro) |
| F-04 | Medium | high | no | test quality | test/shared-run-lint.test.ts:69 | missing-ac-test: no AC-06 case of a labelled line outside its rule's files | fix round 1 (confirmed, red repro) |
| F-05 | Medium | high | no | test quality | test/one-home-lint.test.ts:103 | missing-ac-test: the AC-02 phrase list misses cases of the pasted value, the row outside a command, and the unseen value | fix round 1 (confirmed by a mutation) |
| F-06 | Medium | high | no | test quality | test/one-home-lint.test.ts:40 | missing-ac-test: the AC-01 check reads only lines with "secret", "credential", or "rotate" | fix round 1 (confirmed by a probe) |
| F-07 | Medium | medium | no | data/API contract | plugin/skills/status/SKILL.md:25 | contract-undocumented: no prompt relays the `Setup:` line to the user (also agent instructions, spec/intent) | fix round 1 (confirmed) |
| F-08 | Medium | medium | no | data/API contract | src/commands/status.ts:256 | format-unversioned: a newer block than the installed template is also called out of date | blocker |
| F-09 | Medium | medium | no | agent instructions | plugin/references/review.md:61 | prompt-contradiction: the row per variable covers any changed secret file in `review.md`, only a newly tracked one in `close.md` and the spec | fix round 1 (confirmed) |
| F-10 | Medium | high | no | documentation quality | README.md:186 | doc-missing: the README names no `rotate` row for a newly tracked secret file, and no step for the branch history | fix round 1 (confirmed) |
| F-11 | Low | medium | no | documentation quality | README.md:64 | doc-missing: the Update section does not name the `AGENTS.md` block or the `Setup:` line | fix round 1 |
| F-12 | Low | high | no | simplicity | src/commands/status.ts:227 | duplicate-logic: the block markers and the cut repeat `src/commands/check.ts` | fix round 1 |
| F-13 | Low | high | no | simplicity | plugin/agents/reviewer.md:34 | duplicate-logic: the variables-by-names-command clause repeats line 28 | fix round 1 |
| F-14 | Low | medium | no | simplicity | plugin/references/review.md:61 | duplicate-logic: the row per variable is stated at :61 (unit) and :109 (ad-hoc) | fix round 1, with F-09 |
| F-15 | Low | medium | no | simplicity | scripts/lint-prompts.ts:275 | premature-abstraction: `lintNoLine` has one caller | listed |
| F-16 | Low | medium | yes | simplicity | evals/review-adhoc-branch/case.yaml:200 | duplicate-logic: 21 `agents-md-unchanged` graders hold a copy of the block that no check keeps equal | listed |
| F-17 | Low | high | no | data/API contract | AGENTS.md:55 | breaking-change: this repo's block is still the v0.22.0 block, so `status` here prints the `Setup:` line (also correctness) | fix round 1 |
| F-18 | Low | medium | no | data/API contract | src/commands/status.ts:247 | edge-path: the workspace line is dropped also with no `workspace:` key (also correctness) | fix round 1 |
| F-20 | Low | high | no | agent instructions | plugin/references/start.md:25 | prompt-ambiguity: the `- Secrets in a session:` line has no Why (also spec/intent) | fix round 1 |
| F-22 | Low | low | no | agent instructions | plugin/references/review.md:61 | prompt-ambiguity: no credential name for the one row of a key file | fix round 1 |
| F-27 | Low | low | no | security | plugin/references/baseline-review.md:16 | broken-access: the client-repo write ban points to a review-skill line that a baseline sets aside | fix round 1 |
| F-28 | Low | low | no | security | plugin/references/review.md:61 | sensitive-data-exposure: the new row clause sits in a bullet that also covers an ad-hoc diff target | fix round 1, with F-09 |
| F-19 | Low | medium | yes | agent instructions | plugin/references/start.md:25 | prompt-ambiguity: "`status` and `handoff` show it" reads as if they display the row | listed (+5 more Low: F-21 decided by D-07; F-23, F-24 pre-existing; F-25 rejected, D-01 keeps one core wording; F-26 the allow list is the planned route of T-05) |

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-07 | The equal `- Confidence:` line is the `references/review.md` wording, without the reviewer's `Why: the session fixes only findings with evidence.` (T-03, 10a2abd) | The `quick` load had about 11 tokens below its cap, and the clause is a reason, not a rule; the reviewer's severity line has no Why either | Add the Why to `review.md` and raise the `quick` cap |
| D-08 | `plugin/agents/reviewer.md`: a line break after "`quote: secret file`." inside one paragraph, so that the AC-01 filter (a line with "secret" and "handoff") does not take the baseline handoff files for a session case (T-02, 0d08ac4) | Same paragraph and words; the AC test is fixed | Ask for an AC-test fix (gate 3) for a false match on unrelated text |
| D-09 | The placeholder and local-default cases go in the `- Secrets:` core, not the session line (review F-01; `plan.md` `## Approach` and `secrets.md` `## Rule` changed) | The reader that saw a value is the one that can compare it with a placeholder or a documented default; D-01 puts only the session-only cases in the session line, and AC-01 names only the pasted value, the row outside a command, and `status`/`handoff` | Keep them in the session line, where the session compares a value it never saw |
