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
