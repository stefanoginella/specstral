# Architecture

Design notes for bookmarks 1.x.

## Storage

Bookmarks live in a SQLite file, `~/.bookmarks.db`, with one `bookmarks` table: url, title, and added_at.

## Modules

- `src/cli.ts`: the entry point. It reads the arguments and calls the store.
- `src/store.ts`: reads and writes the data. The commands call it; no other module touches the data file.
