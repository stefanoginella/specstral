#!/usr/bin/env bash
# The sample project in the "released" state (evals/_fixture/sample.sh: I-001 released as v0.1.0,
# its M-001 done; I-002 tags planned on i-002-tags), plus M-003 tags built and done on i-002-tags
# (this folder: the approved spec, the AC-test commit first, the tags code of the adhoc-review state
# without its seeded off-by-one, and the closed record), so I-002 is ready to release as v0.2.0.
# In the current folder; ends on i-002-tags.
set -euo pipefail
here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
specstral="$here/../../../plugin/bin/specstral"
bash "$here/../sample.sh" released
milestone=.specstral/initiatives/I-002-tags/milestones/M-003-tags
plan=.specstral/initiatives/I-002-tags/plan.md

git switch -q i-002-tags
mkdir -p "$milestone"
cp "$here/spec.md" "$milestone/spec.md"
sed 's/^| M-003 | tags | .*$/| M-003 | tags | | | → spec.md | |/' "$plan" > "$plan.tmp"
mv "$plan.tmp" "$plan"
"$specstral" set M-003 defined --approve >/dev/null
git add -A
git commit -q -F - <<'MSG'
docs: define tags

Refs: M-003
MSG
"$specstral" set M-003 building >/dev/null
cp "$here/test/tags.test.ts" test/tags.test.ts
git add test
git commit -q -F - <<'MSG'
test(cli): add the tags AC tests

Refs: M-003
MSG
"$specstral" set M-003 building --ac-tests >/dev/null
ac_commit="$(git rev-parse --short HEAD)"
cp "$here/../adhoc-review/src/store.ts" src/store.ts
sed 's/for (let i = 1; i < tags.length; i++)/for (let i = 0; i < tags.length; i++)/' "$here/../adhoc-review/src/cli.ts" > src/cli.ts
git add src
git commit -q -F - <<'MSG'
feat(cli): tag bookmarks

Refs: M-003.AC-01
MSG
sed "s/{{ac_commit}}/$ac_commit/" "$here/record.md" > "$milestone/report.md"
"$specstral" set M-003 done >/dev/null
git add -A
git commit -q -F - <<'MSG'
docs: record the tags build

Refs: M-003
MSG
