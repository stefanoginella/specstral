---
id: M-001
changelog:
  - "Added: `bookmarks add <url> [title]` saves a link."
  - "Added: `bookmarks list` prints the saved links, newest first."
---

## Checklist

- [x] AC-01: list prints each saved URL with its title, newest first
- [x] AC-02: add rejects a URL without a scheme
- [x] AC-03: list says when no bookmark is saved
- [x] review
- [x] verify

## AC tests

- {{ac_commit}}: npm test → 3 failing: src/cli.ts does not exist yet

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | Medium | low | no | combined | src/store.ts:21 | race: two adds at once can lose one | rejected: one user, one process (spec scope); no trigger cited |

## Learnings

- `node --test` runs the .ts tests with no build step.
