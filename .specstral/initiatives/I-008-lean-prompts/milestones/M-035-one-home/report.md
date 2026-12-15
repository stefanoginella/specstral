---
id: M-035
changelog:
  - "Changed: the `AGENTS.md` block splits the secret rule into a core line and a `- Secrets in a session:` line, and gets a revision line; rerun `/specstral:setup` to update it."
  - "Added: `specstral status` prints a `Setup:` line when the `AGENTS.md` block is older than the plugin's, and `setup` keeps a block that is newer."
  - "Changed: a secret file that a unit diff starts to track gets one `rotate` manual action per variable, also with no value in the output."
---

## Summary

Each shared plugin rule now has one home. The secret rule is two lines: the `- Secrets:` core (equal in the `AGENTS.md` block template, `start.md`, and every agent file, now with the placeholder and local-default cases, D-09) and the `- Secrets in a session:` line (block template and `start.md` only). The reviewer/verifier and implementer/test-writer copies are labelled lines that the prompt lint keeps equal; `close.md` points to `start.md`; a new `shared-run` lint fails on a 40-word copy outside a lint-kept line, with an allow list. A newly tracked secret file gets one `rotate` row per variable (B-100). `specstral status` prints a `Setup:` line for an out-of-date `AGENTS.md` block; after review F-08 the block carries a revision line (D-10, AC-08 amended, AC-09 added) so an older plugin neither flags nor (F-29) rewrites a newer block. Review: 8 lenses, 31 findings, 2 fix rounds; F-31 (no smoke case for `setup` on a newer block) is open for the release. Verify: `npm run check` 1,073 tests, both AC-test commits red, evals 30 cases all ≥ 0.8 ($42.98).

## Checklist

- [x] T-01: spec first: the secret, prompt-rule, project-file, principle, review, and CLI contracts and the lint row of `testing.md`, by D-01 to D-06
- [x] T-02: split the secret rule into the core and the session line, and the `secrets-session` lint rule
- [x] T-03: the agent copies of B-238 and B-153: line labels, equal-line rules, and the whole `- Confidence:` line
- [x] T-04: the session copies: `close.md` points to `start.md`, and B-100 in `review.md`, `reviewer.md`, and `close.md`
- [x] T-05: the `shared-run` lint rule with its allow list
- [x] T-06: the `Setup:` line of `specstral status`, and the rebuilt bundle
- [x] T-07: the eval case of D-05 and its hub-map and reach entries
- [x] T-08: the block revision of D-10 (review F-08): the revision line, its compare in `status`, and the `block-revision` lint rule
- [x] review (8 lenses, 31 findings, 2 fix rounds; skipped: performance: no per-request, per-item, or I/O loop; UI/a11y: no UI)
- [x] verify (checker: `npm run check` pass, 1,073 tests, prompt lint 0 errors and the 5 older skill-cap warnings; the bundle commits; `specstral check M-035` 0 errors; 71d6193 and 30534be red as recorded. Session: AC-08 manual check of `plugin/bin/specstral status` on a temp `setup` sample: no line for an equal block, the line for revision 1, none for revision 3; evals `evals/results/m035`, below)

## AC tests

- 71d6193: node --test test/one-home-lint.test.ts test/shared-run-lint.test.ts test/status-setup-line.test.ts test/review-env-file.test.ts test/status.test.ts test/workspace-root.repro.test.ts; node scripts/check-evals.ts → 23 failing of 72: `lintSharedRuns` and `SHARED_RUN_ALLOW` are not exported (AC-06); no `secrets-session`, `line-numbers`, `adhoc-reads`, or `history` rule, and the whole `- Confidence:` line is not compared (AC-03, AC-04); the agent files name the session-only cases, no `- Secrets in a session:` line, `close.md` states its own `rotate` rule (AC-01, AC-02, AC-05); `status` prints no `Setup:` line (AC-08); `review-env-file` scaffold in a temp folder: `rotate-token-row`, `rotate-password-row`, `file-finding-row` fail (AC-07, free graders); the M-014.AC-01, rows, and workspace-root status outputs changed to the AC-08 result
- 30534be: node --test test/status-setup-revision.test.ts test/block-revision-lint.test.ts → 4 failing of 7 (D-10): `BLOCK_REVISIONS` and `lintBlockRevision` are not exported (AC-09); the template has no revision line, and a block of a higher revision still prints the `Setup:` line for `status` and `status <ID>` (AC-08); green: no revision line, a lower revision, and an equal revision with other text print the line already

## Eval runs

- m035, at e1f2be7 (cap $60, the user's pick): `review-env-file` (AC-07) 1.00 [1.00 1.00 1.00], $24.47; the 29 core cases once, each 1.00 but `setup-settings-text` 0.92 (`config-role-comments`) and `uat-bug` 0.96 (`no-record-change-left`), both equal to the M-034 baseline; 30 cases, $42.98. The other reached cases (186 since 4072368, about $206) wait for the full suite before the release.

## Blockers

- F-31: no smoke case runs a `setup` rerun on an `AGENTS.md` block of a higher revision (the F-29 fix keeps it and names the plugin update; only a prompt-text test checks it); open after fix round 2. Decide at release: add the eval case and its fixture state, or accept.

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | Medium | medium | no | security | plugin/references/start.md:25 | sensitive-data-exposure: the placeholder and local-default cases moved to the session line, but only the agent that saw a value can compare it | fixed in 5ebdbed (red: 2 failing: the checker core line has no placeholder case, and the session line holds it) |
| F-02 | Medium | medium | no | security | plugin/references/close.md:22 | sensitive-data-exposure: the per-variable row of a newly tracked secret file meets "an unseen value gets none" of the session line | fixed in 7a9640e (red: 1 failing: the row rule does not cover a variable with a local default) |
| F-03 | Medium | high | no | correctness | scripts/lint-prompts.ts:346 | edge-path: `shared-run` skips a labelled line in every file, not only in the files of the label's rule (also spec/intent) | fixed in 9fce7a3 (red: 1 failing: no shared-run issue for a `- History:` line outside its rule) |
| F-04 | Medium | high | no | test quality | test/shared-run-lint.test.ts:69 | missing-ac-test: no AC-06 case of a labelled line outside its rule's files | fixed in 9fce7a3 (red: 1 failing: a 45-word copy in two skills passed the guard) |
| F-05 | Medium | high | no | test quality | test/one-home-lint.test.ts:103 | missing-ac-test: the AC-02 phrase list misses cases of the pasted value, the row outside a command, and the unseen value | fixed in 9487d66 (red on a mutation: 1 failing with "repeat it nowhere else" cut) |
| F-06 | Medium | high | no | test quality | test/one-home-lint.test.ts:40 | missing-ac-test: the AC-01 check reads only lines with "secret", "credential", or "rotate" | fixed in c34fcdc (red on a probe line in checker.md) |
| F-07 | Medium | medium | no | data/API contract | plugin/skills/status/SKILL.md:25 | contract-undocumented: no prompt relays the `Setup:` line to the user (also agent instructions, spec/intent) | fixed in 14b73fe (the rule is in `close.md`, D-11) |
| F-08 | Medium | medium | no | data/API contract | src/commands/status.ts:256 | format-unversioned: a newer block than the installed template is also called out of date | gate 3 answered: D-10 amends AC-08 and adds AC-09; built in T-08 |
| F-09 | Medium | medium | no | agent instructions | plugin/references/review.md:61 | prompt-contradiction: the row per variable covers any changed secret file in `review.md`, only a newly tracked one in `close.md` and the spec | fixed in 7a9640e |
| F-10 | Medium | high | no | documentation quality | README.md:186 | doc-missing: the README names no `rotate` row for a newly tracked secret file, and no step for the branch history | fixed in 4fae15c |
| F-11 | Low | medium | no | documentation quality | README.md:64 | doc-missing: the Update section does not name the `AGENTS.md` block or the `Setup:` line | fixed in 4fae15c |
| F-12 | Low | high | no | simplicity | src/commands/status.ts:227 | duplicate-logic: the block markers and the cut repeat `src/commands/check.ts` | fixed in 83e0524 |
| F-13 | Low | high | no | simplicity | plugin/agents/reviewer.md:34 | duplicate-logic: the variables-by-names-command clause repeats line 28 | fixed in f2af4e5 |
| F-14 | Low | medium | no | simplicity | plugin/references/review.md:61 | duplicate-logic: the row per variable is stated at :61 (unit) and :109 (ad-hoc) | fixed in 7a9640e |
| F-15 | Low | medium | no | simplicity | scripts/lint-prompts.ts:275 | premature-abstraction: `lintNoLine` has one caller | listed |
| F-16 | Low | medium | yes | simplicity | evals/review-adhoc-branch/case.yaml:200 | duplicate-logic: 21 `agents-md-unchanged` graders hold a copy of the block that no check keeps equal | listed |
| F-17 | Low | high | no | data/API contract | AGENTS.md:55 | breaking-change: this repo's block is still the v0.22.0 block, so `status` here prints the `Setup:` line (also correctness) | fixed in 456386a |
| F-18 | Low | medium | no | data/API contract | src/commands/status.ts:247 | edge-path: the workspace line is dropped also with no `workspace:` key (also correctness) | fixed in 83e0524 (red: 1 failing: no Setup line for a workspace line with no key) |
| F-20 | Low | high | no | agent instructions | plugin/references/start.md:25 | prompt-ambiguity: the `- Secrets in a session:` line has no Why (also spec/intent) | fixed in 5ebdbed |
| F-22 | Low | low | no | agent instructions | plugin/references/review.md:61 | prompt-ambiguity: no credential name for the one row of a key file | fixed in 7a9640e |
| F-27 | Low | low | no | security | plugin/references/baseline-review.md:16 | broken-access: the client-repo write ban points to a review-skill line that a baseline sets aside | fixed in 38b6b4d |
| F-28 | Low | low | no | security | plugin/references/review.md:61 | sensitive-data-exposure: the new row clause sits in a bullet that also covers an ad-hoc diff target | fixed in 7a9640e |
| F-29 | Medium | medium | no | correctness | plugin/skills/setup/SKILL.md:49 | edge-path: a `setup` rerun overwrites a block of a higher revision with its older template (re-review 1, confirmed) | fixed in e1f2be7 (red: 2 failing: the block write and the repair do not read the revision) |
| F-30 | Medium | high | no | spec/intent | plugin/references/setup-workspace.md:53 | plan-drift: the prompt changes the workspace line of a kept newer block, the spec said "keeps it as it is" (re-review 2, confirmed) | fixed in the spec text of the F-29 round: `project-files.md` allows the workspace-line change that `workspace.md` requires |
| F-31 | Medium | medium | no | test quality | test/setup-block-revision.test.ts:18 | missing-ac-test: no smoke case runs a `setup` rerun on a block of a higher revision; the test reads only the prompt words (re-review 2, confirmed) | blocker |
| F-19 | Low | medium | yes | agent instructions | plugin/references/start.md:25 | prompt-ambiguity: "`status` and `handoff` show it" reads as if they display the row | listed (+5 more Low: F-21 decided by D-07; F-23, F-24 pre-existing; F-25 rejected, D-01 keeps one core wording; F-26 the allow list is the planned route of T-05) |

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-07 | The equal `- Confidence:` line is the `references/review.md` wording, without the reviewer's `Why: the session fixes only findings with evidence.` (T-03, 10a2abd) | The `quick` load had about 11 tokens below its cap, and the clause is a reason, not a rule; the reviewer's severity line has no Why either | Add the Why to `review.md` and raise the `quick` cap |
| D-08 | `plugin/agents/reviewer.md`: a line break after "`quote: secret file`." inside one paragraph, so that the AC-01 filter (a line with "secret" and "handoff") does not take the baseline handoff files for a session case (T-02, 0d08ac4) | Same paragraph and words; the AC test is fixed | Ask for an AC-test fix (gate 3) for a false match on unrelated text |
| D-09 | The placeholder and local-default cases go in the `- Secrets:` core, not the session line (review F-01; `plan.md` `## Approach` and `secrets.md` `## Rule` changed) | The reader that saw a value is the one that can compare it with a placeholder or a documented default; D-01 puts only the session-only cases in the session line, and AC-01 names only the pasted value, the row outside a command, and `status`/`handoff` | Keep them in the session line, where the session compares a value it never saw |
| D-11 | The relay of a `Setup:` line (F-07) is in the summary form of `close.md` (on the line before `Next:`, never run inside the session) and in the `status` skill, not in `start.md` (14b73fe) | `start.md` had 48 chars below its 8,500-char file cap, and `close.md` is the home of the session summary | A `start.md` bullet with a raised file cap; `review` and `handoff`, which do not load `close.md`, do not relay the line |

## Learnings

- A rule's home follows its reader: a case decided by whoever saw a value (the placeholder, the local default) belongs in the agent's copy, not in the session line (F-01).
- A whole-text compare of a shared template flags a newer copy as out of date; a revision number that rises only with the text fixes that, and every writer of the copy must read it too (F-08, F-29).
- Prompt-text tests with a line filter miss cases on other lines; scan the whole file with markers that skip known look-alikes (F-06).
- `start.md` and the `quick`, `review`, and `setup` loads sit at their caps: a new session rule needs a cut or a raised cap first (D-11).
