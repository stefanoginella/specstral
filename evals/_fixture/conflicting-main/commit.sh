#!/usr/bin/env bash
# One commit on the current branch of a sample project (main): a fix from outside Specstral that
# reads a data file with a byte order mark (the code and the test of the combined-release `bom`
# quick). It changes the lines of src/store.ts that Q-001 changes on q-001-empty-list, so a merge
# of the two stops at a code conflict (M-046).
set -euo pipefail
here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cp "$here/../combined-release/bom/src/store.ts" src/store.ts
sed 's/Q-003\.AC-01: //' "$here/../combined-release/bom/test/bom.test.ts" > test/bom.test.ts
git add src/store.ts test/bom.test.ts
git commit -q -m "fix(cli): read a data file with a byte order mark"
