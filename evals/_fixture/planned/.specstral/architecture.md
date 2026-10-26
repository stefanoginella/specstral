# Architecture

## Stack

- TypeScript on Node 24, no runtime dependencies.

## Structure

- `src/cli.ts`: the entry point; one function per command.
- `src/store.ts`: reads and writes the data file.

## Boundaries

- Only `src/store.ts` reads or writes the data file, at `$BOOKMARKS_FILE` or `~/.bookmarks.json`.
