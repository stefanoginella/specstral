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
- Motion: only small hover feedback on links.
- Platforms and widths: a desktop browser and a phone browser.
- Token file: `web/tokens.css` (`architecture.md`).
- Design pins:
  - The link underline fades in over 120ms on hover.

## Out of scope

- The server and the page code: M-002.
- Dark mode: a later milestone.

## Acceptance criteria

- AC-01: The design shows the bookmark list with the newest link first, each with its title and URL, when the user opens the page of `bookmarks serve`.
- AC-02: The design shows the empty state with a hint to run `bookmarks add`, when no bookmark is saved.
- AC-03: The design shows the list on a phone-width screen with no horizontal scroll, when the window is narrow.

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | The calm direction: one dense column like a reading list, a serif for titles, the URL in a mono line, one blue accent for links | The user scans many links at night; a plain list reads fastest | Bold: a dark page with link cards in a grid, fewer links per screen; card index: titles on index cards, too much frame for a list |
