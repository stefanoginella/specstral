---
id: I-002
title: tags
status: active
---

## Summary

Tags for the bookmarks CLI: the user groups bookmarks by topic and lists one topic at a time. M-003 adds the `--tag` option to `add` and `list`.

## Problem

With many saved links, `list` prints too much, and the user cannot see the links of one topic.

## Outcome

The user tags a bookmark when they add it, and lists only the bookmarks of one tag.

## Scope

In: tags on add, a tag filter on list. Out: renaming or removing tags, search.

## Approach

Tags are a list of strings on each bookmark in the same JSON file. A bookmark without tags stays valid.

## Milestones

| ID | Slug | Type | Rigor | Goal | Scope sketch |
|---|---|---|---|---|---|
| M-003 | tags | feature | lean | The user groups bookmarks by topic and lists only one topic. | `bookmarks add` takes `--tag <name>`, more than once; `bookmarks list --tag <name>` prints only the bookmarks with that tag. |

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | Tags live on each bookmark | One file, one read | A separate tag index: two files to keep in sync |
