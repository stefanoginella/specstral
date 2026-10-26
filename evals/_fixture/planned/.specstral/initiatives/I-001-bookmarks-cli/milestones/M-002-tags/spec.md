---
id: M-002
title: tags
type: feature
rigor: lean
status: planned
---

## Goal

The user groups bookmarks by topic and lists only one topic.

## Scope

- `bookmarks add` takes `--tag <name>`, more than once.
- `bookmarks list --tag <name>` prints only the bookmarks with that tag.

## Acceptance criteria

<!-- One line each, observable from outside (UI, API, CLI output, or a file), no implementation words. Format: - AC-01: <observable result>, when <condition>. Example: - AC-01: `list` prints the saved URL and title, when the user ran `add` with that URL. -->

## Decisions

<!-- Only decisions with a real alternative. One row each, up to ~400 chars. Example row: | D-01 | Reject a URL without a scheme | Clear error early | Guess https: hides typos | -->

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|

## Open questions

<!-- One "- <question>" line each. Remove the section when no question is open. -->

## Amendments

<!-- Approved changes after approval. Example: - D-03: AC-02 also covers an empty list. -->
