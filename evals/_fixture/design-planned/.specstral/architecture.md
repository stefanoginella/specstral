# Architecture

## Stack

- TypeScript on Node 24, no runtime dependencies.
- The web page: plain HTML and CSS, served by Node's `http` module.

## Structure

- `src/cli.ts`: the entry point; one function per command.
- `src/store.ts`: reads and writes the data file.
- `web/`: the HTML and CSS of the local web page.

## Boundaries

- Only `src/store.ts` reads or writes the data file, at `$BOOKMARKS_FILE` or `~/.bookmarks.json`.
- `bookmarks serve` listens on localhost only.

## Token file

- `web/tokens.css`
