<!-- Cap: 30,000 chars (≈ 375 lines). The HOW of one strict milestone: approved with spec.md, living during the build. Never drop facts to fit: link to another file. Remove each comment when you fill its section. Remove this comment when you fill the file. -->

## Approach

<!-- The shape of the solution: the modules it changes or adds, the data flow, and the reason for each choice that a reader could question. Example: The store module is the only one that reads or writes the data file (format: D-01); it writes atomically (temp file, then rename), so a crash keeps the old file. -->

## Tasks

<!-- One "- T-##: <task>" line each, in build order. A task is one implementer run: a coherent change that ends with green checks, except the AC tests of later tasks. Example: - T-01: Add the bookmark store with atomic writes. -->

## Test design

<!-- Per AC: the test level, the cases, the edge cases, and the risks it protects (testing.md risk table). Only tests that protect an AC, a risk, or a bug (test-quality rules). Example: - AC-01: CLI level, runs the built binary in a temp home. Cases: add then list shows the URL. Edge: a title with a "|". Risk: data loss on a crash (P×I 6). -->
