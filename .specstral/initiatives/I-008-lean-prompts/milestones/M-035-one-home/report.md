---
id: M-035
---

## Checklist

- [x] T-01: spec first: the secret, prompt-rule, project-file, principle, review, and CLI contracts and the lint row of `testing.md`, by D-01 to D-06
- [ ] T-02: split the secret rule into the core and the session line, and the `secrets-session` lint rule
- [ ] T-03: the agent copies of B-238 and B-153: line labels, equal-line rules, and the whole `- Confidence:` line
- [ ] T-04: the session copies: `close.md` points to `start.md`, and B-100 in `review.md`, `reviewer.md`, and `close.md`
- [ ] T-05: the `shared-run` lint rule with its allow list
- [ ] T-06: the `Setup:` line of `specstral status`, and the rebuilt bundle
- [ ] T-07: the eval case of D-05 and its hub-map and reach entries
- [ ] review
- [ ] verify

## AC tests

- 71d6193: node --test test/one-home-lint.test.ts test/shared-run-lint.test.ts test/status-setup-line.test.ts test/review-env-file.test.ts test/status.test.ts test/workspace-root.repro.test.ts; node scripts/check-evals.ts → 23 failing of 72: `lintSharedRuns` and `SHARED_RUN_ALLOW` are not exported (AC-06); no `secrets-session`, `line-numbers`, `adhoc-reads`, or `history` rule, and the whole `- Confidence:` line is not compared (AC-03, AC-04); the agent files name the session-only cases, no `- Secrets in a session:` line, `close.md` states its own `rotate` rule (AC-01, AC-02, AC-05); `status` prints no `Setup:` line (AC-08); `review-env-file` scaffold in a temp folder: `rotate-token-row`, `rotate-password-row`, `file-finding-row` fail (AC-07, free graders); the M-014.AC-01, rows, and workspace-root status outputs changed to the AC-08 result
