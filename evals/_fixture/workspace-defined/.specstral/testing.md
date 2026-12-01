# Testing

## Test levels

| Level | What it tests | Tool |
|---|---|---|
| Unit | The tally functions of the client repo, on CSV text | node:test |

## Commands

- `npm test` in `workspace/`: all tests of the client repo.

## Test paths

- `workspace/test/**/*.test.ts`

## Risks

| Risk | P | I | P×I | Protection |
|---|---|---|---|---|
| A wrong sum or mean goes unseen | 2 | 3 | 6 | Unit tests of each function |
