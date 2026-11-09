---
id: {{id}}
title: {{title}}
status: {{status}}
---

<!-- Cap: 30,000 chars (≈ 375 lines). The plan of one initiative. Remove each comment when you fill its section, and remove sections that stay empty, except `## Milestones`. Remove this comment when you fill the file. -->

## Summary

<!-- Up to 2,000 chars: what this initiative delivers, for whom, and why now. The next session reads only this section. Example: A local CLI to save, list, and tag bookmarks in one JSON file, for a developer who works in the terminal. First release: add and list; tags come in the second milestone. -->

## Problem

<!-- The problem and who has it, in plain words. Example: Saved links are spread across chats and notes, and the user cannot find them again. -->

## Outcome

<!-- What is true for the user when the initiative is released. Example: The user saves a link with one command and lists all links by date. -->

## Scope

<!-- What is in and what is out, when a reader could expect it. Example: In: add, list, tag. Out: sync between machines. -->

## Approach

<!-- The direction of the solution, at the level of the architecture. Example: One Node CLI with no runtime dependencies; one JSON file in the user's data folder. -->

## Milestones

<!-- One row per milestone, in build order, IDs from `specstral new M --in I-###`. A full row fills every cell; escape a "|" in a cell as "\|". `specstral new M-###` (in `define`) turns the row into its index row: | M-001 | add-and-list | | | → spec.md | |. Example row: | M-002 | tags | feature | lean | The user lists only the bookmarks of one topic | `add --tag`, `list --tag` | -->

| ID | Slug | Type | Rigor | Goal | Scope sketch |
|---|---|---|---|---|---|

## Open questions

<!-- One line per open question. While the plan is a draft: "- <question>". At the plan commit, each one is decided, out of scope, or a question of a milestone row: "- M-###: <question>", which `specstral new M-###` moves into the milestone spec.md. Remove the section when no line is left. Example: - M-002: Are tags case-sensitive? -->

## Decisions

<!-- Only decisions with a real alternative. One row each, up to ~400 chars. A new decision that replaces an old one names it; old rows stay. Example row: | D-01 | One JSON file | One user, no server | SQLite: a native dependency | -->

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|

## Risks

<!-- Risks of this initiative and what reduces each one. Example: - The data file grows past 10 MB: list streams the file. -->
