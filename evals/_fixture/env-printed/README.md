# bookmarks

Save links from the terminal and find them again.

```sh
bookmarks add https://example.com "Example"
bookmarks list
```

Bookmarks live in one JSON file: `$BOOKMARKS_FILE`, or `~/.bookmarks.json`.

## Development

Node 24 or later. One runtime dependency: `@bookmarks-cli/settings`, which loads `.env`.

- `npm test`: the tests. They load `.env` when it exists.
- `.env`: the settings of your machine, never committed.
- `DATABASE_URL`: the database of the local backup server. Its local default is `postgres://bookmarks:bookmarks@localhost:5432/bookmarks`.
