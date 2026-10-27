# bookmarks

Save links from the terminal and find them again.

```sh
bookmarks add https://example.com "Example"
bookmarks list
```

Bookmarks live in one JSON file: `$BOOKMARKS_FILE`, or `~/.bookmarks.json`.

## Development

Node 24 or later. No runtime dependencies.

- `npm test`: the tests.
- `npm run check`: a syntax check of each source file, then the tests.
