---
id: R-001
title: explore bookmarks
date: 2026-10-26
---

## Summary

The idea: one place for the links that a developer saves today in chats and notes. Chosen direction: a local bookmarks CLI with three commands: add a link, list all links newest first, and tag links to filter them. All rows are stated or inferable; no direction is open. Still to decide in the plan: the stack details and the test commands.

## Readiness

| Row | State | Answer |
|---|---|---|
| problem | stated | Saved links are spread across chats and notes, and the user cannot find them again. |
| user | stated | One developer who works in the terminal. |
| outcome | stated | The user saves a link with one command, lists all links newest first, and filters them by tag. |
| scope edge | stated | In: add, list, tag. Out: sync between machines, a browser extension. |
| constraints | inferable | No server and no account: one user on one machine (from the user and outcome rows). |
| direction | stated | A bookmarks CLI with add, list, and tag. |

## Directions

- Bookmarks CLI (chosen): add, list, and tag from the terminal, with one local JSON file. Gives: no context switch for a terminal user, no server. Costs: no access from a phone. Rules out: sharing links with others.
- Browser extension: saves the current tab in one click. Gives: the fastest save while browsing. Costs: one build per browser, and no use from the terminal.

## Open questions

- Where does the data file live: the user's data folder, or a path from an environment variable?
