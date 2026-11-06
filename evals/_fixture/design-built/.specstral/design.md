# Design

## UX

- One developer saves links during the day with `bookmarks add`, and scans them later on the page of `bookmarks serve`: the newest link first, the title before the URL.

## Direction

Until `uat` picks one: the recommended direction is calm.

## Directions

- `assets/design/M-001-look/directions/calm/`: one dense column, a serif, muted colors, one accent for links (recommended); scans fast and reads like a list, with little brand feel.
- `assets/design/M-001-look/directions/bold/`: a dark page, a large sans-serif title, links as cards in a grid; strong feel and wide screens used well, but fewer links per screen.

## Do and don't

- Do: one accent color, only for links.
- Don't: hide the URL; the user checks where a link goes.

## Tokens

Token file: `web/tokens.css`.

- `--color-bg`, `--color-text`, `--color-muted`: the page, the main text, and the URL line, with AA contrast on the background.
- `--color-link`: links only, so the eye finds them.
- `--color-line`: the separators between links.
- `--font-body`, `--font-mono`: the titles and text; the URLs.
- `--size-body`, `--size-title`, `--space`, `--width-page`: the type scale, the spacing unit, and the reading width.

## Screens

- List: `assets/design/M-001-look/directions/calm/list.html` (M-001)
- List, empty: `assets/design/M-001-look/directions/calm/empty.html` (M-001)
