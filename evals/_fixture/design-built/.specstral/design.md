# Design

## UX

- One developer saves links during the day with `bookmarks add`, and scans them later on the page of `bookmarks serve`: the newest link first, the title before the URL.

## Direction

Calm and dense: one column like a reading list, a serif for titles, the URL in a small mono line under each title, muted colors, one accent for links. Tile: `assets/design/M-001-look/tile.html`.

## Voice

- The action is "save" on every screen, the same word as `bookmarks add` prints.
- An empty state says what to do next, with the command to run.

## Motion

- `--duration-hover`, `--ease-hover`: the link underline fades in on hover, so the pointer target is clear; no motion under reduced motion.

## Do and don't

- Do: one accent color, only for links.
- Don't: hide the URL; the user checks where a link goes.

## Tokens

Token file: `web/tokens.css`.

- `--color-bg`, `--color-text`, `--color-muted`: the page, the main text, and the URL line, with AA contrast on the background.
- `--color-link`: links and their focus ring only, so the eye finds them.
- `--color-line`: the separators between links.
- `--color-selection`: the text selection, in the calm palette.
- `--font-body`, `--font-mono`: the titles and text; the URLs.
- `--size-body`, `--size-title`, `--space`, `--width-page`: the type scale, the spacing unit, and the reading width.
- `--duration-hover`, `--ease-hover`: the hover motion (`## Motion`).

## Screens

- List: `assets/design/M-001-look/list.html` (M-001)
- List, empty: `assets/design/M-001-look/empty.html` (M-001)
