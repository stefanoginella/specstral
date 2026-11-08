---
id: M-001
title: landing
type: feature
rigor: lean
uat: yes
status: planned
---

## Goal

A person who hears of the bookmarks CLI opens one page, learns what the tool does, and finds the install command.

## Scope

- One static page, `web/index.html`, with no build step and no script.
- The copy:
  - Headline: "Every link, one command away"
  - Subline: "Save links from your terminal and find them again in seconds."
  - Card "Save in one line": "Keep any link and its title with one short command."
  - Card "Newest first": "The link you saved last is always at the top."
  - Card "One file you own": "Your links live in a plain JSON file on your disk."
  - Install link: "Install"
- An install section with the install command.

## Out of scope

- Hosting the page: a later milestone.
- A design system: D-02 of the initiative.

## Acceptance criteria

- AC-01: `web/index.html` shows a headline, a subline, and an install link that goes to `#install`, when a visitor opens the page.
- AC-02: The page shows 3 feature cards, each with a title and one line of text, when a visitor opens the page.
- AC-03: The install section (`id="install"`) shows the command `npm install -g bookmarks`, when a visitor follows the install link.
