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

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | One JSON file | One user, no server | SQLite: a native dependency |
