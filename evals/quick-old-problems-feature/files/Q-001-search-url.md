---
id: Q-001
title: search in the URLs
type: feature
rigor: lean
status: planned
---

## Spec

`bookmarks search` looks only at the titles, so a link that was saved without a title, or with a short one, is hard to find. It also looks at the URLs.

### Acceptance criteria

- AC-01: `search <word>` also prints each bookmark whose URL holds the word.

## Route

quick
