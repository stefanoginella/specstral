## Approach

- `src/store.ts` reads and writes the data file (`$BOOKMARKS_FILE` or `~/.bookmarks.json`): a JSON array, oldest first. A missing or empty file holds no bookmarks. A save writes a temp file and renames it over the data file, so a process that fails or is killed during a write keeps the old file (testing.md risk, P×I 6).
- `src/cli.ts` has one function per command, on the store. `package.json` `bin` maps `bookmarks` to it (a `node` shebang; Node 24 runs the TypeScript directly). The package is private: the command comes from `npm link`, never from a published tarball. `add` accepts a URL of the form `<scheme>://<rest>` with no spaces (D-01). All words after the URL form the title, and each run of whitespace in it becomes one space, so one bookmark is always one list line. `list` reverses the stored order, so the newest is first.
- An error from the store (a failed write, an unreadable data file) prints `bookmarks: <reason>` to stderr and exits with code 1, with no stack trace.

## Tasks

- T-01: Add the bookmark store: read the data file, and save with an atomic write.
- T-02: Add the `add` and `list` commands on the store, and the `bookmarks` command (`bin`).

## Test design

All tests are integration tests: they run `src/cli.ts` with node on a temp data file (`BOOKMARKS_FILE`), in `test/add-and-list.test.ts`.

- AC-01: Cases: add one bookmark with a title and one without, then list shows both, newest first, and the one without a title as the URL only. Edge: a title of several words, and a title with a line break, each on one list line. Risk: a crash during a write corrupts the data file; a save that cannot write (a read-only data folder) exits with code 1 and keeps the saved bookmarks.
- AC-02: Cases: `add a.example` exits with code 1 and prints exactly "invalid URL" to stderr. Edge: nothing is saved. Risk: none.
- AC-03: Cases: list with no data file prints "No bookmarks yet.". Edge: an empty data file. Risk: none.
