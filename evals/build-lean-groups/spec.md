---
id: M-001
title: add and list
type: feature
rigor: lean
uat: yes
status: planned
---

## Goal

The user saves a link from the terminal and sees it again later, with clear errors for bad input and a broken data file.

## Scope

- `bookmarks add <url> [title]` saves a bookmark in the data file (`BOOKMARKS_FILE`, else `~/.bookmarks.json`).
- `bookmarks list` prints all bookmarks, newest first.

## Out of scope

- Tags: a later milestone.

## Acceptance criteria

- AC-01: `bookmarks list` prints each saved URL with its title, newest first, when the user ran `bookmarks add <url> [title]` before.
- AC-02: `bookmarks list` prints the URL only for a bookmark, when it was saved without a title.
- AC-03: `bookmarks add` exits with code 1 and prints "invalid URL" to stderr, when the URL has no scheme.
- AC-04: `bookmarks list` prints "No bookmarks yet.", when no bookmark is saved.
- AC-05: `bookmarks add` prints "Saved: <url>", when it saves a bookmark.
- AC-06: `bookmarks add` exits with code 1, prints "already saved: <url>" to stderr, and saves nothing, when the URL is saved already.
- AC-07: `bookmarks add` exits with code 1, prints "title too long" to stderr, and saves nothing, when the title has more than 200 characters.
- AC-08: `bookmarks add` saves the title without the spaces at its start and end, when the title has them.
- AC-09: `bookmarks list` exits with code 1 and prints "the data file is not valid JSON" to stderr, when the data file holds text that is not JSON.
- AC-10: `bookmarks` exits with code 2 and prints "usage: bookmarks add <url> [title] | bookmarks list" to stderr, when the command is missing or unknown.

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | Reject a URL without a scheme | A clear error early | Guess https: hides typos |
