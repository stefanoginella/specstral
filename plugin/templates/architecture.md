# Architecture

<!-- Cap: 12,000 chars (≈ 150 lines). The current state only: rewrite a line when it changes, never append history. Why: git keeps the history. Each section before `## Token file` is an architecture topic: fill it, or write `- None: <reason>` when it does not apply. A missing topic section means the next plan asks it. Remove `## Token file` while it stays empty. A section over ~2,000 chars, or a table of domain rows, moves to an area file by the close routine. -->

## Target

<!-- What kind of product this is and who runs it: a private tool, an open-source project, a SaaS, or a company app. Example: - A private tool: one developer on their own machines. -->

## Stack

<!-- Languages, runtimes, frameworks, and key libraries, with versions when they matter. Example: - TypeScript on Node 24, no runtime dependencies. -->

## Structure

<!-- The main folders and what each one holds. Example: - `src/commands/`: one file per CLI command. -->

## Boundaries

<!-- Which part may depend on which, and the data flow between them. Example: - Commands call `src/store.ts`; only the store reads or writes the data. -->

## Data storage

<!-- Where the data lives, its format, and who reads or writes it. Example: - One JSON file at `$BOOKMARKS_FILE` or `~/.bookmarks.json`. -->

## Access

<!-- Who can use the product, and how a user signs in (auth) and gets rights. Example: - None: a local tool for one user, with no sign-in. -->

## Environments

<!-- Where the product runs (hosting), and how each environment is built, configured, and deployed. Example: - Local only: `npm link` installs the CLI on the PATH. -->

## External services

<!-- Each service (integration), what it is used for, where its credentials come from (never the credentials), and its test mode or sandbox account, when it has one. A service without one named here is live: each write to it waits for the user's yes. Why: this file is tracked and shared, so a credential here leaks. Example: - None: the product works offline. -->

## Background work

<!-- Work that runs outside a user request: jobs, schedules, queues, and what triggers each one. Example: - None: each command runs and ends. -->

## Logs and monitoring

<!-- Where logs go, and how the team finds out that something fails. Example: - None: errors go to stderr, and the user sees them. -->

## Token file

<!-- With the first design milestone only: plan writes the path of the one code file that holds the design tokens, in the stack's format (CSS custom properties by default). Example: - `src/styles/tokens.css` -->
