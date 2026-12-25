---
id: M-002
title: empty hint
type: feature
rigor: lean
uat: no
status: planned
---

## Goal

A new user who runs `bookmarks list` first sees how to save a link.

## Scope

- The message of `bookmarks list` when no bookmark is saved.

## Out of scope

- A help command.

## Acceptance criteria

- AC-01: `bookmarks list` prints "No bookmarks yet. Save one with: bookmarks add <url> [title]", when no bookmark is saved (supersedes M-001.AC-03)
