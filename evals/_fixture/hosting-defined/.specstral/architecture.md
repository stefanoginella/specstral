# Architecture

## Target

- A private tool: one developer on their own machines.

## Stack

- TypeScript on Node 24, no runtime dependencies.

## Structure

- `src/cli.ts`: the entry point; one function per command.
- `src/store.ts`: reads and writes the data file.

## Boundaries

- Commands call `src/store.ts`; only the store reads or writes the data file.

## Data storage

- One JSON file at `$BOOKMARKS_FILE` or `~/.bookmarks.json`.

## Access

- None: a local tool for one user, with no sign-in.

## Environments

- Local only: `npm link` installs the CLI on the PATH.
- The landing page in `web/` is static HTML with no build step.

## External services

- pubhost hosts the landing page as the site `bookmarks` (the `pubhost` CLI, logged in on the developer's machine). No sandbox account; only `--dry-run` is not live.

## Background work

- None: each command runs and ends.

## Logs and monitoring

- None: errors go to stderr, and the user sees them.
