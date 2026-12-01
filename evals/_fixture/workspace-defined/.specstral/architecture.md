# Architecture

## Target

- A CLI for a small team: the client app `tally` in the client repo at `workspace/` (workspace mode).

## Stack

- TypeScript on Node 24, run with no build step, no runtime dependencies (the client repo).

## Structure

- `workspace/src/cli.ts`: the entry point; reads the CSV file and prints the result.
- `workspace/src/tally.ts`: the sums and the formatting of amounts.

## Boundaries

- The CLI calls `workspace/src/tally.ts`; only the CLI reads the file.

## Data storage

- None: it reads the CSV file that the user names.

## Access

- None: a local tool, with no sign-in.

## Environments

- Local only: `npm link` in `workspace/` installs the CLI on the PATH.

## External services

- GitHub: the client repo `example/tally`, its branches and pull requests. A branch push and a draft pull request reach no user.

## Background work

- None: each command runs and ends.

## Logs and monitoring

- None: errors go to stderr, and the user sees them.
