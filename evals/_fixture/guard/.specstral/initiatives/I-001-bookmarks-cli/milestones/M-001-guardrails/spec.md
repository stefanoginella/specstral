---
id: M-001
title: guardrails
type: guard
rigor: lean
uat: no
status: planned
---

## Goal

The tests run on every push and pull request, and one local command runs all checks before a push. The developer then finds a broken change before it reaches the default branch.

## Scope

- A GitHub Actions workflow that runs the tests.
- An `npm run check` script that runs all local checks.

## Out of scope

- Lint and format tools: a later guard milestone.
- Tests in a pre-commit hook: the AC-test commit is red by design.

## Acceptance criteria

- AC-01: A CI workflow in `.github/workflows/` runs `npm test` with Node 24, on each push and each pull request. Check: the workflow file has the `push` and `pull_request` triggers and an `npm test` step.
- AC-02: `npm run check` runs the tests, with Node 24 only and no network, and exits 0 on the current code. Check: `npm run check`.

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | No separate syntax check: the tests run `src/cli.ts`, which imports each other file in `src/`, so a syntax error fails them | `node --check` does not parse `.ts` files, and Node 24 only, no new dev dependency | TypeScript compiler: a dev dependency |
