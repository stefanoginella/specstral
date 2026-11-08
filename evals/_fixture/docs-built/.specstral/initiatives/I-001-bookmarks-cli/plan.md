---
id: I-001
title: bookmarks CLI
status: active
---

## Summary

The bookmarks CLI already adds and lists links, but nothing tells a new user how. This initiative documents the commands first, then adds tags. M-001 adds a usage section to the README; M-002 adds tags.

## Problem

A new user finds no description of the commands and has to read the code.

## Outcome

A new user learns each command from the README, and the user filters bookmarks by tag.

## Scope

In: a README usage section, tags. Out: a man page, a website.

## Approach

The README is the only user doc. Tags are a list on each bookmark in the same JSON file.

## Milestones

| ID | Slug | Type | Rigor | Goal | Scope sketch |
|---|---|---|---|---|---|
| M-001 | usage-docs | | | → spec.md | |
| M-002 | tags | feature | lean | The user groups bookmarks by topic and lists only one topic. | `bookmarks add` takes `--tag <name>`, more than once; `bookmarks list --tag <name>` prints only the bookmarks with that tag. |

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | Usage docs before tags | Tags then update a README that already describes the commands | Tags first: docs written for both at once |
