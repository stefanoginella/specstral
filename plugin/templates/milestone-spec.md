---
id: {{id}}
title: {{title}}
type: {{type}}
rigor: {{rigor}}
status: {{status}}
---

<!-- Cap: 30,000 chars (≈ 375 lines). The WHAT of one milestone, frozen at approval. Never drop facts to fit the cap, because a later session needs them: link to another file. Remove each comment when you fill its section, and remove sections that stay empty. Remove this comment when you fill the file. -->

## Goal

<!-- One paragraph: what and why, the problem and who it is for. Example: The user saves a link from the terminal and sees it again later. This is the thin end-to-end slice: one command in, one command out, real storage. -->

{{goal}}

## Scope

<!-- What this milestone delivers. Example: - `add <url> [title]` saves a bookmark. - `list` prints all bookmarks, newest first. -->

{{scope}}

## Out of scope

<!-- What it does not deliver, when a reader could expect it. Example: - Tags: the next milestone. -->

## Acceptance criteria

<!-- One line each, observable from outside (UI, API, CLI output, or a file), no implementation words. Format: - AC-01: <observable result>, when <condition>. Example: - AC-01: `list` prints the saved URL and title, when the user ran `add` with that URL. -->

## Decisions

<!-- Each major HOW choice that no project file answers, also one with only one sensible option; another decision only with a real alternative. One row each, up to ~400 chars. Example row: | D-01 | Reject a URL without a scheme | Clear error early | Guess https: hides typos | -->

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|

## Open questions

<!-- One "- <question>" line each. Remove the section when no question is open. -->

{{questions}}

## Amendments

<!-- Approved changes after approval. Each ends with its mark: (no question asked: <reason>; not taken: <options, or none>), (the user asked for it), or (the user said yes). Example: - D-03: AC-02 also covers an empty list (no question asked: a missing case; not taken: none) -->
