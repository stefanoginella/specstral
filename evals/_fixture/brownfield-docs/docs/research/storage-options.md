# Research: JSON file or SQLite?

Date: 2025-03-02

## Question

Where does bookmarks 1.0 keep its data: in one JSON file, or in a SQLite database?

## Findings

- A JSON file that is read and written whole stays fast below ~10,000 bookmarks: 10,000 entries are about 1 MB, and Node parses them in under 20 ms. Source: "Parsing large JSON in Node", https://bench.example.com/json-parse (read 2025-03-01).
- A crash during a write can leave a half-written file. A write to a temp file and a rename over the old file is atomic on one file system. Source: "Atomic file writes", https://docs.example.org/fs/rename (read 2025-03-02).
- SQLite needs a native module or a WASM build: a runtime dependency, against the goal of no runtime dependencies.

## Answer

A JSON file with a temp file and a rename is enough below ~10,000 bookmarks. Look at SQLite again when a user passes that size, or needs a search across fields.
