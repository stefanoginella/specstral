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
- `bookmarks list` prints the tags of each tagged bookmark after its title.

## Out of scope

- A tag filter on `list`.
- Renaming or removing tags.

## Acceptance criteria

- AC-01: `bookmarks list` prints the tags of a bookmark in brackets after its URL and title, in the order given, for example `https://a.example First [work, news]`, when the user ran `bookmarks add <url> [title] --tag <name>` with `--tag` once or more.
- AC-02: `bookmarks list` prints a bookmark without tags as before, with no brackets, also one saved before tags existed.

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | Tags are a `tags` array of strings on each bookmark in the data file; a bookmark without the field has no tags | The file of M-001 stays valid with no migration | A migration that adds an empty list to each bookmark: one more step that can fail |
