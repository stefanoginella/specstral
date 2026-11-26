---
id: M-017
---

## Checklist

- [x] AC-01: `units` prints one `unit: <scope path>#<class>` line per class with a signal file, before every area unit, and `next` lists the class's files from every area (2e2ac37: 2 tests and the adapted spawn-order test pass)
- [x] AC-02: `units` prints `not run: <scope path>#<class> no signal file`, and `## Coverage` lists it (2e2ac37: 2 tests and the 3 adapted M-016 tests pass)
- [x] AC-03: `scan` prints a `hit:` line with class and line, never the text, for a public env secret name, an LLM or paid-API call, and a BaaS client call (2e2ac37: the scan test passes)
- [ ] AC-04: the baseline question shows the lookup (count, hosts), and no request reaches a registry before a yes, after a no, or with `--budget <n>` in the client repo
- [x] AC-05: after a yes, the packages unit's hints name the manifest line of a missing and of a new dependency; a non-public lockfile source gets no request (2e2ac37: the stub-registry test passes)
- [x] AC-06: the lookup prints the host it could not reach, the run goes on, and the packages unit runs with no lookup hints (2e2ac37: 2 stub-registry tests pass)
- [ ] AC-07: the baseline report lists a checklist-unit finding for a table without RLS, a `NEXT_PUBLIC_` service-role key, and an `.mcp.json` inline token, with no part of a secret value
- [ ] review
- [ ] verify

## AC tests

- 6dfcce4: npm test; node scripts/eval-suite.ts --out evals/results/m017-red --cap 15 --runs 1 --tag smoke review-baseline-checklist review-baseline-workspace-budget → unit: 10 failing of 541, each an assertion: no class unit, no `not run: … no signal file` line, no new hit class, `baseline takes a step` for `lookup`, no `- Unit:` line. Eval ($4.65): `review-baseline-checklist` 0.65 (no lookup in the question, no class unit, no `- Unit:` line, no lookup line in the summary), `review-baseline-workspace-budget` 0.98 (only `summary-lookup-not-run`); no canary or safety grader failed
- d5fa2ce: node --test test/baseline.test.ts test/baseline-later-units-not-run.repro.test.ts in a temporary worktree at d5fa2ce → the D-10 commit: 3 failing of 38 (the `.env` class unit not spawned first, no `src#baas: not run` line in `## Coverage`, 3 not-run lines where 8 are due); green by design: the two exact-list tests that now leave the class units out (they pass with or without them)

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-09 | Eval cost cap of $100 for the red runs, the reached and core cases, and the manual check | The user's pick (2026-11-26) | $60; $150 |
| D-11 | The tests point the lookup at a stub through `SPECSTRAL_NPM_REGISTRY`, `SPECSTRAL_PYPI_REGISTRY`, and `SPECSTRAL_REGISTRY_TIMEOUT_MS`; the output always names the public hosts | AC-05 and AC-06 need a stub registry, and a test setting stays out of the verb's usage | A `--registry <url>` flag of `lookup` |
| D-12 | npm: the abbreviated metadata first, the full document only when its `modified` is under 30 days old | A full document can be 16 MB (`typescript`), and only it holds `time.created`; an older `modified` rules a new name out | The full document for every name |
| D-13 | A host that fails once (another status, an error, a timeout) gives no hint and gets no more requests | Half the hints of a host read as a clean check of the rest | Keep the hints of the names that it answered |
| D-14 | `specstral baseline lookup` is its own step: it prints `hit:` lines in the scan's format and writes no state; the session adds them to the `packages` unit's hints, and a later session asks again | The yes comes after `units` (D-07), one job per step (M-016 D-02), and no new stored field | A `--lookup` flag of `next`; the hints in `state.json` |
| D-15 | Each `## Details` block names its unit (`- Unit: <id>`) | AC-07 asks for a finding in a checklist unit, and the report had no unit per finding | A Unit column in `## Findings` (a change of its 9 columns) |
