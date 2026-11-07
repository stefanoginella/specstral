---
id: I-001
title: bookmarks CLI
status: active
---

## Summary

A local CLI to save and list bookmarks in one JSON file, for a developer who works in the terminal. M-001 is the thin slice: add and list. Tags moved to the next initiative.

## Problem

Saved links are spread across chats and notes, and the user cannot find them again.

## Outcome

The user saves a link with one command and lists all links newest first.

## Scope

In: add, list. Out: tags (next initiative), sync between machines, a browser extension.

## Approach

One Node CLI with no runtime dependencies. One JSON file holds all bookmarks.

## Milestones

| ID | Slug | Type | Rigor | Goal | Scope sketch |
|---|---|---|---|---|---|
| M-001 | add-and-list | | | → spec.md | |

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | One JSON file | One user, no server | SQLite: a native dependency |
| D-02 | Release add and list first; tags in the next initiative | Users get the core sooner | Wait for tags |
