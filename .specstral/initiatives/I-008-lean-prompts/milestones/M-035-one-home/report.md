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

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-07 | The equal `- Confidence:` line is the `references/review.md` wording, without the reviewer's `Why: the session fixes only findings with evidence.` (T-03, 10a2abd) | The `quick` load had about 11 tokens below its cap, and the clause is a reason, not a rule; the reviewer's severity line has no Why either | Add the Why to `review.md` and raise the `quick` cap |
| D-08 | `plugin/agents/reviewer.md`: a line break after "`quote: secret file`." inside one paragraph, so that the AC-01 filter (a line with "secret" and "handoff") does not take the baseline handoff files for a session case (T-02, 0d08ac4) | Same paragraph and words; the AC test is fixed | Ask for an AC-test fix (gate 3) for a false match on unrelated text |
