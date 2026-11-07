---
id: I-001
title: bookmarks CLI
status: active
---

## Summary

A local CLI to save, list, and tag bookmarks in one JSON file, for a developer who works in the terminal. Draft: the milestones are not split yet.

## Problem

Saved links are spread across chats and notes, and the user cannot find them again.

## Outcome

The user saves a link with one command, lists all links newest first, and filters them by tag.

## Scope

In: add, list, tag. Out: sync between machines, a browser extension.

## Milestones

<!-- One row per milestone, in build order, IDs from `specstral new M --in I-###`. A full row fills every cell; escape a "|" in a cell as "\|". `specstral new M-###` (in `define`) turns the row into its index row: | M-001 | add-and-list | | | → spec.md | |. Example row: | M-002 | tags | feature | lean | The user lists only the bookmarks of one topic | `add --tag`, `list --tag` | -->

| ID | Slug | Type | Rigor | Goal | Scope sketch |
|---|---|---|---|---|---|

## Open questions

- Are tags case-sensitive?

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | TypeScript on Node 24, no runtime dependencies | The user's daily stack; nothing to install | Python: a second toolchain |
| D-02 | One JSON file holds all bookmarks | One user, no server | SQLite: a native dependency |
