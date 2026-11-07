# Architecture

## Target

- A private tool: one developer on their own machines.

## Stack

- TypeScript on Node 24, no runtime dependencies.
- The web page: plain HTML and CSS, served by Node's `http` module.

## Structure

- `src/cli.ts`: the entry point; one function per command.
- `src/store.ts`: reads and writes the data file.
- `web/`: the HTML and CSS of the local web page.

## Boundaries

- Commands and the web page call `src/store.ts`; only the store reads or writes the data file.
- `bookmarks serve` listens on localhost only.

## Data storage

- One JSON file at `$BOOKMARKS_FILE` or `~/.bookmarks.json`.

## Access

- None: a local tool for one user; the web page is on localhost only, with no sign-in.

## Environments

- Local only: `npm link` installs the CLI on the PATH; `bookmarks serve` starts the web page.

## External services

- None: the tool works offline.

## Background work

- None: each command runs and ends; `bookmarks serve` runs until the user stops it.

## Logs and monitoring

- None: errors go to stderr, and the user sees them.

## Token file

- `web/tokens.css`
