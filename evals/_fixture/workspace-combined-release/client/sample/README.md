# tally

Sum the amounts of a CSV export from the terminal.

```sh
tally expenses.csv
```

The file has a `date,amount` header, then one row per line, with the amounts in cents.

## Example

`examples/expenses.csv` holds three rows:

```csv
date,amount
2026-01-02,1250
2026-01-03,-250
2026-01-04,75
```

`tally examples/expenses.csv` prints `10.75`.

## Development

Node 24 or later. No runtime dependencies.

- `npm test`: the tests.
