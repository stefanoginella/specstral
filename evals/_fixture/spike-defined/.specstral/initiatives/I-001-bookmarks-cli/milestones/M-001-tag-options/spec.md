---
id: M-001
title: tag options
type: spike
rigor: lean
uat: no
status: planned
---

## Goal

Find out whether `bookmarks add` can take a repeated `--tag` option with the argument parser built into Node, `parseArgs` of `node:util`, before M-002 builds tags on it. The answer decides the option shape of M-002, with no new dependency.

## Scope

- A throwaway prototype of the `add` options, run with Node 24.

## Out of scope

- Tags in the CLI: M-002.

## Acceptance criteria

- AC-01: The research file answers whether `parseArgs` of `node:util` returns both values of `--tag work --tag news` as a list, and which option setting that needs, with the command and the output of a prototype run.
- AC-02: The research file answers what `parseArgs` does when `--tag` has no value, with the command and the output of a prototype run.
- AC-03: The research file names the option shape that M-002 uses, and says whether the M-002 row changes.

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | No new dependency for the argument parser | The CLI has no runtime dependency, and Node 24 ships a parser | A parser library: one more dependency to update |
