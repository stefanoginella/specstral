# Testing

<!-- Cap: 10,000 chars (≈ 125 lines). The project test design. A test protects an acceptance criterion, a risk in the table below, or a bug that happened; other tests are not written. Remove each comment when you fill its section, and remove sections that stay empty. Remove this comment when you fill the file. -->

## Test levels

<!-- Each level, what it tests, and its tool. Tests check behavior from outside; mocks only at external boundaries (network, paid services, time). For a feature that calls an LLM, offer an eval-based check of its acceptance criteria (fixed inputs, graded outputs). For pure logic (parsers, calculations), offer property-based tests. Example row: | Integration | Each CLI command through its real entry point, on a temp data file | node:test | -->

| Level | What it tests | Tool |
|---|---|---|

## Not tested

<!-- What the project does not test, with a short why. Example: - Library behavior: the library has its own tests. -->

## Commands

<!-- The exact commands to run the tests and the other checks, and each local environment, CLI, or MCP that a session can check the product with, so `build` runs those checks instead of asking a person. Examples: - `npm test`: all tests. - `ddev wp option get blogname`: wp-cli on the local DDEV site. -->

## Test paths

<!-- One glob per line, for the files that hold tests, test helpers, and fixtures. The AC-test commit may touch only these files, and an AC test names its full AC ID (M-001.AC-02) in its name or a comment. A dot folder needs its own glob. Example: - `test/**/*.test.ts` -->

## Mutation tool

<!-- The mutation testing tool for the stack and its command, when the project has one. Example: - Stryker: `npx stryker run`. -->

## Risks

<!-- Each risk with probability (P) and impact (I), 1 to 3 each, and what protects against it. For a milestone that touches a risk with P×I of 6 or more, plan proposes strict rigor. Example row: | The data file breaks on a crash during a write | 2 | 3 | 6 | Atomic write test | -->

| Risk | P | I | P×I | Protection |
|---|---|---|---|---|
