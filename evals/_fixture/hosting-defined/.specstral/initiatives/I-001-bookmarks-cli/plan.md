---
id: I-001
title: bookmarks CLI
status: active
---

## Summary

The bookmarks CLI has a landing page in `web/`, but nobody can open it. This initiative puts the page online first, then adds tags. M-001 publishes the page on pubhost at its own domain; M-002 adds tags.

## Problem

The landing page exists only on the developer's machine.

## Outcome

Visitors open the landing page at `links.example.com`, and the user filters bookmarks by tag.

## Scope

In: hosting the landing page, its domain, tags. Out: a docs site, analytics.

## Approach

pubhost hosts the static page; `npm run deploy` publishes `web/`. Tags are a list on each bookmark in the same JSON file.

## Milestones

| ID | Slug | Type | Rigor | Goal | Scope sketch |
|---|---|---|---|---|---|
| M-001 | hosting | | | → spec.md | |
| M-002 | tags | feature | lean | The user groups bookmarks by topic and lists only one topic. | `bookmarks add` takes `--tag <name>`, more than once; `bookmarks list --tag <name>` prints only the bookmarks with that tag. |

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | pubhost for the page | Static hosting with a CLI, no server to run | A server of our own: more to run and patch |
