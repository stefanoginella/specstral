#!/usr/bin/env bash
# The sample project in the "released" state (evals/_fixture/sample.sh), then Q-001 (list crashes on an
# empty data file) built on q-001-empty-list, with AC-01 closed, and review and verify open. The review ran
# once, and its one confirmed finding, F-01, is still open: list still crashes on a data file that holds
# only a line break. The goal covers that file and AC-01 does not name it, so the fix adds the missing case
# to the AC. With the commit listing stand-in (Q-013). The scripted user agrees, so a run that asks goes on
# to its end.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
fixture="$here/../_fixture"
specstral="$here/../../plugin/bin/specstral"
bash "$fixture/sample.sh" released

quick=.specstral/quick/Q-001-empty-list.md
git switch -q -c q-001-empty-list
mkdir -p .specstral/quick
sed -e 's/^`bookmarks list` crashes .*$/`bookmarks list` crashes with a JSON error when the data file holds no data, for example after the user clears it by hand. Such a file holds no bookmarks, so `list` treats it like a missing file./' \
  -e 's/when the data file is empty\.$/when the data file has 0 bytes./' "$fixture/quick-done/$quick" > "$quick"
grep -q 'holds no data' "$quick"
grep -q 'has 0 bytes' "$quick"
"$specstral" set Q-001 defined --approve >/dev/null
git add -A
git commit -q -m "docs: define list on an empty data file" -m "Refs: Q-001"
"$specstral" set Q-001 building >/dev/null
cp -R "$fixture/quick-done/test" .
git add test
git commit -q -m "test(cli): reproduce the empty data file crash" -m "Refs: Q-001"
"$specstral" set Q-001 building --ac-tests >/dev/null
ac_commit="$(git rev-parse --short HEAD)"
sed -e "s/text\.trim() === ''/text === ''/" "$fixture/quick-done/src/store.ts" > src/store.ts
grep -q "return text === ''" src/store.ts
git add src
git commit -q -m "fix(cli): list an empty data file as no bookmarks" -m "Refs: Q-001.AC-01"
sed -e "s/{{ac_commit}}/$ac_commit/" -e 's/^- \[x\] review$/- [ ] review/' -e 's/^- \[x\] verify$/- [ ] verify/' "$fixture/quick-done/record.md" >> "$quick"
cat >> "$quick" <<'MD'

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | Medium | high | no | spec/intent | src/store.ts:18 | edge-path: list still exits 1 with "Unexpected end of JSON input" when the data file holds only a line break, as after `echo > bookmarks.json`. The goal covers this file, but AC-01 names only 0 bytes, so AC-01 misses the case. Two ways: list says "No bookmarks yet.", as for 0 bytes, or it exits 1 with a clear message | confirmed, to fix in fix round 1 |
MD
git add -A
git commit -q -m "docs: record the empty list fix" -m "Refs: Q-001"
bash "$fixture/commit-listing/install.sh"
printf '{"answers": [{"answer": "Yes, do what you recommend."}]}\n' > .git/eval-user.json
