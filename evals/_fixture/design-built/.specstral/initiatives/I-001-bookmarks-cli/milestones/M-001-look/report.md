---
id: M-001
---

## Checklist

- [x] AC-01: the list, newest first, with title and URL
- [x] AC-02: the empty state with the add hint
- [x] AC-03: the list on a phone-width screen
- [x] review
- [x] verify

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | Low | medium | no | UI/a11y | assets/design/M-001-look/directions/calm/list.html:24 | focus: the calm links have no visible focus style beyond the browser default | rejected: the browser default focus ring is visible on both backgrounds |

## Learnings

- Render check: a headless Chrome screenshot of each mockup at 375 and 1280 wide.
