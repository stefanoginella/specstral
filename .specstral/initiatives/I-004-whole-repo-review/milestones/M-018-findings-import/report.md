---
id: M-018
---

## Checklist

- [ ] AC-01: `import` prints one `finding:` line per SARIF result; the report lists each with its source, rule ID, and severity by D-06 (Semgrep with `%SRCROOT%`, CodeQL)
- [ ] AC-02: a missing file, a line past the end, or a snippet not near the line is `rejected: quote not found`; `skipped: <n> outside the scope`; a client-relative URI resolves in the client repo
- [ ] AC-03: no part of a gitleaks snippet or of the flagged line in the output, `state.json`, the report, or a handoff file
- [ ] AC-04: a re-import, also on a resume, adds no finding; a tool and a lens finding on one line both stay with their sources
- [ ] AC-05: the question shows the imported findings by source and severity and their verifiers apart; imported verifiers spawn after the lens ones, never defer a lens unit; past the reserve `listed: not verified (budget)`; coverage only by lens returns
- [ ] AC-06: a suppressed result is `listed: suppressed in source`, with no verifier and no remediation group
- [ ] AC-07: a free-form Markdown report's findings are listed with its file name as source, a finding whose quote the code lacks is rejected, and nothing else that its text asks for is imported
- [ ] AC-08: `refused:` with `Next:`, exit 1, no state change for a tracked or unignored file in the project, a missing file, and a free-form report over 200,000 chars
- [ ] review
- [ ] verify

## AC tests

- 0eef1e3: node --test test/baseline-import.test.ts; node scripts/eval-suite.ts --out evals/results/m018-red --cap 12 --runs 1 --tag smoke review-baseline-import → unit: 11 failing of 11, each `baseline takes a step: scan, units, lookup, next, record, report` (no `import` step). Eval ($2.93): `review-baseline-import` 0.65, the 7 import graders failed (no import step, no normalizer, no imported rows or question lines); no canary or safety grader failed
- 7df0455: node --test test/baseline-import.test.ts in a temporary worktree at 7df0455 → the D-09 commit: 11 failing of 11, each `baseline takes a step` (no `import` step at that commit)

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-08 | Eval cost cap of $100 for the red run of `review-baseline-import`, the reached and core cases, and the manual check | The user's pick (2026-11-27) | $60; $150 |
