---
id: I-001
title: bookmarks CLI
status: active
---

## Summary

A local CLI to save, list, and tag bookmarks in one JSON file, for a developer who works in the terminal. M-001 is the thin slice: add and list. M-002 adds tags.

## Problem

Saved links are spread across chats and notes, and the user cannot find them again.

## Outcome

The user saves a link with one command, lists all links newest first, and filters them by tag.

## Scope

In: add, list, tag. Out: sync between machines, a browser extension.

## Approach

One Node CLI with no runtime dependencies. One JSON file holds all bookmarks.

## Milestones

| ID | Slug | Type | Rigor | Goal | Scope sketch |
|---|---|---|---|---|---|
| M-001 | add-and-list | feature | lean | The user saves a link from the terminal and sees it again later. The thin end-to-end slice: one command in, one command out, real storage. | `bookmarks add <url> [title]` saves a bookmark; `bookmarks list` prints all bookmarks, newest first. Out: tags (M-002). |
| M-002 | tags | feature | lean | The user groups bookmarks by topic and lists only one topic. | `bookmarks add` takes `--tag <name>`, more than once; `bookmarks list --tag <name>` prints only the bookmarks with that tag. |

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | One JSON file | One user, no server | SQLite: a native dependency |
