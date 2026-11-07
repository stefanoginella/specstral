---
id: I-001
title: bookmarks CLI
status: active
---

## Summary

The bookmarks CLI already adds and lists links. This initiative adds a local web page to read them: M-001 sets the look, M-002 serves the list.

## Problem

A long list of links is hard to scan in the terminal.

## Outcome

`bookmarks serve` shows all saved links, newest first, on a local web page.

## Scope

In: the look of the web page, the web list. Out: editing from the web page, sync, accounts.

## Approach

Node's `http` module serves one HTML page; the design tokens live in `web/tokens.css`.

## Milestones

| ID | Slug | Type | Rigor | Goal | Scope sketch |
|---|---|---|---|---|---|
| M-001 | look | design | lean | The local web page gets an approved look before its code exists, so the list reads at a glance and later screens follow one direction. | The UX and UI direction of the page that `bookmarks serve` shows; screens: the bookmark list and its empty state. Out: the server and the page code (M-002). |
| M-002 | web-list | feature | lean | The user reads the saved links on a local web page, newest first, because a long list is hard to scan in the terminal. | `bookmarks serve` serves the list page on localhost; the list page and its empty state, in the M-001 look. Out: editing from the web page. |
