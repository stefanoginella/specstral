---
id: I-001
title: bookmarks CLI
status: active
---

## Summary

The bookmarks CLI already adds and lists links. This initiative adds tags. M-001 first finds out how `add` can take a repeated `--tag` option with no new dependency; M-002 adds tags.

## Problem

Saved links cannot be grouped by topic, and nobody has checked yet whether the argument parser built into Node takes a repeated option.

## Outcome

The user tags a bookmark when they add it, and lists only the bookmarks of one tag.

## Scope

In: a spike on the option parser, tags. Out: sync between machines, a browser extension.

## Approach

The argument parser built into Node (`parseArgs` of `node:util`), when the spike shows that it fits. Tags are a list on each bookmark in the same JSON file.

## Milestones

| ID | Slug | Type | Rigor | Goal | Scope sketch |
|---|---|---|---|---|---|
| M-001 | tag-options | | | → spec.md | |
| M-002 | tags | feature | lean | The user groups bookmarks by topic and lists only one topic. | `bookmarks add` takes `--tag <name>`, more than once; `bookmarks list --tag <name>` prints only the bookmarks with that tag. |

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | A spike on the option parser before tags | M-002 builds its options on the answer | Tags first: a parser change in the middle of the feature |
