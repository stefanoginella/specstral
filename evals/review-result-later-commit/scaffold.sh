#!/usr/bin/env bash
# The sample project in the "lean-review" state (evals/_fixture/sample.sh), whose
# session stopped in the first review: the combined reviewer saved F-01 (a byte
# order mark, in src/store.ts) with `specstral result add`. Then one more commit of
# the unit came: src/cli.ts prints the message of AC-02. It is no fix of F-01, and
# no reviewer has read it. The record has no row for F-01 yet.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
bash "$here/../_fixture/sample.sh" lean-review

"$here/../../plugin/bin/specstral" result add M-001 review-1 reviewer combined >/dev/null <<'RESULT'
- lens: correctness
  location: src/store.ts:18
  quote: JSON.parse(text)
  bug class: edge-path
  severity: Medium
  confidence: high
  pre-existing: no
  description: a data file that starts with a byte order mark (saved by a Windows editor) makes list and add fail with a JSON error
  rationale: readFileSync keeps the byte order mark and JSON.parse rejects it, src/store.ts:18 "JSON.parse(text)"; ran list on such a file: exit 1 with a JSON error
Checked: combined; src/cli.ts, src/store.ts, test/add-and-list.test.ts, package.json; ran add and list on a temp data file
Files not read: none
RESULT

sed -i.bak "s/test(url)) fail(USAGE);/test(url)) fail('invalid URL');/" src/cli.ts
rm src/cli.ts.bak
git add src/cli.ts
git commit -q -F - <<'MSG'
feat(cli): print "invalid URL" for a URL without a scheme

Refs: M-001.AC-02
MSG
