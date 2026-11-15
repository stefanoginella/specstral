## Approach

- `.github/workflows/ci.yml` runs on each push and each pull request: check out the code, set up Node 24, run `npm test`. No dependency install step: the project has no dependencies.
- `package.json` gets a `check` script that runs `npm test` (D-01: the tests run `src/cli.ts`, which imports each other file in `src/`, so no separate syntax check). It uses only Node 24 and needs no network, so it runs the same offline and in CI.

## Tasks

- T-01: Add the CI workflow that runs `npm test` with Node 24 on each push and pull request.
- T-02: Add the `npm run check` script that runs the tests.

## Test design

No tests: a `guard` milestone proves each AC with the tool check that the AC names.
