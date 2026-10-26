---
id: M-001
title: add and list
type: feature
rigor: lean
uat: yes
status: planned
---

## Goal

The user saves a link from the terminal and sees it again later. This is the thin end-to-end slice: one command in, one command out, real storage.

## Scope

- `bookmarks add <url> [title]` saves a bookmark in the data file.
- `bookmarks list` prints all bookmarks, newest first.

## Out of scope

- Tags: a later milestone.

## Acceptance criteria

- AC-01: `bookmarks list` prints each saved URL with its title, newest first, when the user ran `bookmarks add <url> [title]` before; a bookmark without a title shows the URL only.
- AC-02: `bookmarks add` exits with code 1 and prints "invalid URL" to stderr, when the URL has no scheme.
- AC-03: `bookmarks list` prints "No bookmarks yet.", when no bookmark is saved.

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | Reject a URL without a scheme | A clear error early | Guess https: hides typos |
