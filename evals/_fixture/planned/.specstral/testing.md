# Testing

## Test levels

| Level | What it tests | Tool |
|---|---|---|
| Integration | Each command through the CLI entry point, on a temp data file | node:test |

## Commands

- `npm test`: all tests.

## Test paths

- `test/**/*.test.ts`

## Risks

| Risk | P | I | P×I | Protection |
|---|---|---|---|---|
| A crash during a write corrupts the data file | 2 | 3 | 6 | Atomic write test |
