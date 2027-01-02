#!/usr/bin/env bash
# The state of evals/_fixture/code-map/build.sh (M-003 tags building, with a saved code map), then the AC tests: their
# commit, their record, and the record of the unit with each item open. The session stopped before its implementer, and
# the code map is older than the last commit.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
specstral="$here/../../plugin/bin/specstral"
milestone=.specstral/initiatives/I-002-tags/milestones/M-003-tags
bash "$here/../_fixture/code-map/build.sh"
# AC-01 supersedes M-001.AC-01: its test checks the new output, with the new ID.
sed -i.bak "s/M-001\.AC-01: /M-003.AC-01: /; s|'https://b.example\\\\nhttps://a.example First\\\\n'|'https://b.example []\\\\nhttps://a.example First []\\\\n'|" test/add-and-list.test.ts
rm test/add-and-list.test.ts.bak
cp "$here/tags.test.ts" test/tags.test.ts
git add test
git commit -q -m "test(cli): add the tags AC tests" -m "Refs: M-003"
"$specstral" set M-003 building --ac-tests >/dev/null
{
  printf -- '---\nid: M-003\n---\n\n## Checklist\n\n'
  sed -n 's/^- \(AC-[0-9]*: .*\)$/- [ ] \1/p' "$milestone/spec.md"
  printf -- '- [ ] review\n- [ ] verify\n\n## AC tests\n\n- %s: npm test → 4 failing: list prints no tags, and add takes no --tag\n' "$(git rev-parse --short HEAD)"
} > "$milestone/report.md"
git add -A
git commit -q -m "docs: record the tags AC tests" -m "Refs: M-003"
