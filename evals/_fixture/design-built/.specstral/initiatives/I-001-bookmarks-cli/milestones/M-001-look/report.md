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
| F-01 | Low | medium | no | UI/a11y | assets/design/M-001-look/list.html:32 | focus: the focus ring uses the link color, not a separate focus token | rejected: the link color has AA contrast on the page, and a second token adds no role |

## Learnings

- Render check: a headless Chrome screenshot of each mockup at 375 and 1280 wide.
