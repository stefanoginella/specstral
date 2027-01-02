#!/usr/bin/env bash
# The sample project in the "lean-review" state (evals/_fixture/sample.sh), whose
# session stopped in the first review: the combined reviewer saved F-01 (a byte
# order mark, in src/store.ts) and F-02 (a data file that holds no list, in
# src/cli.ts) with `specstral result add`. Then one more commit of the unit came:
# src/cli.ts prints the message of AC-02. It is no fix of them, and no reviewer has
# read it. The record has no row for them yet.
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
- lens: correctness
  location: src/cli.ts:19
  quote: readBookmarks().reverse()
  bug class: unclear-error
  severity: Medium
  confidence: high
  pre-existing: no
  description: list on a data file that holds JSON but no list, such as "{}", prints the name of an inner function in place of a reason that the user understands
  rationale: no code checks that the parsed value is an array, src/cli.ts:19 "readBookmarks().reverse()"; ran list on a file with the text "{}": exit 1, and stderr says that reverse is not a function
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
