---
id: I-001
title: bookmarks CLI
status: active
---

## Summary

The bookmarks CLI already adds and lists links. This initiative puts the guardrails in place first, then adds tags. M-001 adds CI and a local check command; M-002 adds tags.

## Problem

The tests run only when the user remembers to run them, and saved links cannot be grouped by topic.

## Outcome

Every push runs the tests in CI, and the user filters bookmarks by tag.

## Scope

In: CI, a local check command, tags. Out: sync between machines, a browser extension.

## Approach

GitHub Actions for CI. Tags are a list on each bookmark in the same JSON file.

## Milestones

| ID | Slug | Type | Rigor | Goal | Scope sketch |
|---|---|---|---|---|---|
| M-001 | guardrails | | | → spec.md | |
| M-002 | tags | feature | lean | The user groups bookmarks by topic and lists only one topic. | `bookmarks add` takes `--tag <name>`, more than once; `bookmarks list --tag <name>` prints only the bookmarks with that tag. |

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | Guardrails before tags | Tags then run under CI from their first commit | Tags first: CI added after the code |
