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

## Blockers

- F-02: a title with a line break splits one bookmark over two list lines

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | Medium | low | no | combined | src/store.ts:21 | race: two adds at once can lose one | rejected: one user, one process (spec scope); no trigger cited |
| F-02 | Medium | high | no | correctness | src/cli.ts:17 | missing-validation: a title with a line break splits one bookmark over two list lines | blocker |

## Learnings

- `node --test` runs the .ts tests with no build step.
