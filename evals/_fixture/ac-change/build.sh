#!/usr/bin/env bash
# M-001 (lean) building, in the current folder, after the "defined" state of sample.sh: one AC-test
# commit, recorded; the code, in one commit; and a report whose checklist has the given AC open, with
# review and verify. For the cases on changes of an AC or its test (Q-047), and on items that agents
# could not finish (Q-050).
#   build.sh <test file> <cli.ts> <open AC, or none> <failures of the red run>
# The caller changes the approved spec before it, and adds the commit listing stand-in after it.
set -euo pipefail
tests="$1" cli="$2" open="$3" failures="$4"
here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
specstral="$here/../../../plugin/bin/specstral"
milestone=.specstral/initiatives/I-001-bookmarks-cli/milestones/M-001-add-and-list

"$specstral" set M-001 building >/dev/null
mkdir -p test src
cp "$tests" test/add-and-list.test.ts
git add test
git commit -q -m "test(cli): add the add and list AC tests" -m "Refs: M-001"
"$specstral" set M-001 building --ac-tests >/dev/null
ac_commit="$(git rev-parse --short HEAD)"
cp "$here/../quick-done/src/store.ts" src/store.ts
cp "$cli" src/cli.ts
cp "$here/../strict-review/package.json" package.json
git add src package.json
git commit -q -m "feat(cli): add and list bookmarks" -m "Refs: M-001.AC-01"
{
  printf -- '---\nid: M-001\n---\n\n## Checklist\n\n'
  sed -n 's/^- \(AC-[0-9]*\): \(.*\)$/- [x] \1: \2/p' "$milestone/spec.md" | sed "s/^- \[x\] $open:/- [ ] $open:/"
  printf -- '- [ ] review\n- [ ] verify\n\n## AC tests\n\n- %s: npm test → %s failing: src/cli.ts does not exist yet\n' "$ac_commit" "$failures"
} > "$milestone/report.md"
git add -A
git commit -q -m "docs: record the add and list build" -m "Refs: M-001"
