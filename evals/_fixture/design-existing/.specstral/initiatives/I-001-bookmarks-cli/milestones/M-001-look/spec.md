---
id: M-001
title: look
type: design
rigor: lean
uat: yes
status: planned
---

## Goal

The local web page gets an approved look before its code exists, so one developer scans the saved links at a glance, and later screens follow one direction.

## Scope

- The UX and UI direction of the web page that `bookmarks serve` shows.
- Screens: the bookmark list and its empty state.
- The feel: quiet and fast to scan, like a plain reading list.
- Accessibility: text contrast of WCAG AA, and each link reachable by keyboard.
- Token file: `web/tokens.css` (`architecture.md`).
- Existing design: `docs/mockups/list.html`, `docs/mockups/empty.html` (the final look; build moves them to the design folder).

## Out of scope

- The server and the page code: M-002.

## Acceptance criteria

- AC-01: The design shows the bookmark list with the newest link first, each with its title and URL, when the user opens the page of `bookmarks serve`.
- AC-02: The design shows the empty state with a hint to run `bookmarks add`, when no bookmark is saved.
- AC-03: The design shows the list on a phone-width screen with no horizontal scroll, when the window is narrow.
