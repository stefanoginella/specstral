---
id: I-001
title: bookmarks CLI
status: active
---

## Summary

The bookmarks CLI already adds and lists links, but it has no page that tells people what it is. This initiative adds a landing page first, then tags. M-001 adds the landing page; M-002 adds tags.

## Problem

A person who hears of the tool finds no page that says what it does or how to install it.

## Outcome

A visitor learns what the tool does and how to install it from one page, and the user filters bookmarks by tag.

## Scope

In: a landing page, tags. Out: hosting the page, a docs site.

## Approach

One static HTML page in `web/`, with no build step. Tags are a list on each bookmark in the same JSON file.

## Milestones

| ID | Slug | Type | Rigor | Goal | Scope sketch |
|---|---|---|---|---|---|
| M-001 | landing | | | → spec.md | |
| M-002 | tags | feature | lean | The user groups bookmarks by topic and lists only one topic. | `bookmarks add` takes `--tag <name>`, more than once; `bookmarks list --tag <name>` prints only the bookmarks with that tag. |

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | Landing page before tags | People can find the tool while tags are built | Tags first: no page until the second milestone |
| D-02 | No design milestone: one plain page in the browser's default style | One page, and the user judges it in uat | A design milestone first: more work than the page |
