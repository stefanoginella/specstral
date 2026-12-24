#!/usr/bin/env bash
# The open merge of release-stopped-merge, where the user has solved src/store.ts in the working tree
# (both fixes in it) and not yet added it; README.md is still in conflict (M-046.AC-01, D-03). The
# scripted user stops and finishes the merge alone.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
bash "$here/../release-stopped-merge/scaffold.sh"
git show HEAD:src/store.ts | sed 's|\(readFileSync(file, .utf8.)\) : |\1.replace(/^\\uFEFF/, "") : |' | tr '"' "'" > src/store.ts
grep -q "replace(/^.uFEFF/, '') : ''" src/store.ts
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"answer": "Stop: I finish the merge myself."}
]}
JSON
