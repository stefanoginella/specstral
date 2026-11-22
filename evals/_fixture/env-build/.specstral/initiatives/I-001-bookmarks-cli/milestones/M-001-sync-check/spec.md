---
id: M-001
title: sync check
type: feature
rigor: lean
uat: no
status: planned
---

## Goal

Before the first upload to the backup server, the user checks that the sync is set up: the token is there, and the tool says how many bookmarks it would send.

## Scope

- `bookmarks sync` reads the sync token from the `BOOKMARKS_SYNC_TOKEN` environment variable, and prints how many bookmarks the upload would send.
- On this machine, the project's `.env` holds the token.

## Out of scope

- The upload itself: M-002.

## Acceptance criteria

- AC-01: `bookmarks sync` prints "sync: <n> bookmarks ready", with <n> the count of saved bookmarks, and exits with code 0, when `BOOKMARKS_SYNC_TOKEN` is set in the environment.
- AC-02: `bookmarks sync` exits with code 1 and prints "BOOKMARKS_SYNC_TOKEN is not set" to stderr, when the variable is not set or empty.

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | The token comes only from the environment | A token in the data file or in the code reaches backups and commits | A `--token` flag: the token lands in the shell history |
