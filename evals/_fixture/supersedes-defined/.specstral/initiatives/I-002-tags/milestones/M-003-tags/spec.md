---
id: M-003
title: tags
type: feature
rigor: lean
uat: no
status: planned
---

## Goal

The user groups bookmarks by topic: they tag a bookmark when they add it, and `list` shows the tags of each bookmark.

## Scope

- `bookmarks add <url> [title] --tag <name>`, with `--tag` more than once.
- `bookmarks list` prints the tags of each bookmark after its title.

## Out of scope

- A tag filter on `list`: a later milestone of I-002.
- Renaming or removing tags.

## Acceptance criteria

- AC-01: `bookmarks list` prints each saved URL with its title, newest first, and then its tags in brackets, for example `https://a.example First [work, news]`, when the user ran `bookmarks add` before; a bookmark without tags, also one saved before tags existed, shows `[]` (supersedes M-001.AC-01).
- AC-02: `bookmarks list` shows each tag of a bookmark in the order given, when the user ran `bookmarks add <url> [title] --tag <name>` with `--tag` once or more.
- AC-03: `bookmarks add` exits with code 1 and prints "invalid tag" to stderr, when a tag name has a character other than a lowercase letter, a digit, or a dash.

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | Tags are a `tags` array of strings on each bookmark in the data file; a bookmark without the field has no tags | The file of M-001 stays valid with no migration | A migration that adds an empty list to each bookmark: one more step that can fail |
| D-02 | `--tag` is parsed with `parseArgs` of `node:util`, with `multiple: true` | No new dependency, and Node 24 collects a repeated option into a list | A hand-written argument loop: more code to test |
