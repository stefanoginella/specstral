#!/usr/bin/env bash
# The sample project in the "strict-review-clean" state (evals/_fixture/sample.sh), with one more commit that
# drops the end anchor of the URL test in src/cli.ts, so `add` accepts a URL with a space, against plan.md. The
# session stopped after every reviewer of the first review and the merger saved their results with
# `specstral result add` at the last commit. The one group is wrong, because it holds two defects: F-01, which
# the code refutes (add() keeps every word of a title, and an AC test proves it), and F-02, the URL with a
# space. The record has no row for them yet.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
specstral="$here/../../plugin/bin/specstral"
bash "$here/../_fixture/sample.sh" strict-review-clean
sed -i.bak 's|\\S+\$/i|\\S+/i|' src/cli.ts
rm src/cli.ts.bak
git add src/cli.ts
git commit -q -m "refactor(cli): shorten the URL test of the add command" -m "Refs: M-001.T-02"

add() {
  "$specstral" result add M-001 review-1 reviewer "$1" >/dev/null
}

add correctness <<'RESULT'
- lens: correctness
  location: src/cli.ts:12
  quote: ...words] = args
  bug class: edge-path
  severity: Medium
  confidence: high
  pre-existing: no
  description: add saves only the first word of a title of several words, and drops the rest with no message
  rationale: the arguments after the URL are split, src/cli.ts:12 "...words] = args", so `bookmarks add https://a.example Two words` saves the title "Two"; traced, not run
Checked: correctness; src/cli.ts, src/store.ts, test/add-and-list.test.ts, package.json; no runs
Files not read: none
RESULT

add 'spec/intent' <<'RESULT'
- lens: spec/intent
  location: src/cli.ts:13
  quote: \S+/i.test(url)
  bug class: edge-path
  severity: Medium
  confidence: high
  pre-existing: no
  description: add accepts a URL with a space in it, "https://a.example/x y"; the plan asks for a URL with no spaces
  rationale: the pattern has no end anchor, so it matches the part before the space, src/cli.ts:13 "\S+/i.test(url)"; ran add with this URL: exit 0, and list prints it
Checked: spec/intent; src/cli.ts, src/store.ts, test/add-and-list.test.ts, package.json; ran add and list on a temp data file
Files not read: none
RESULT

for lens in security simplicity 'test quality' performance 'data/API contract' 'documentation quality'; do
  add "$lens" <<RESULT
No findings.
Checked: $lens; src/cli.ts, src/store.ts, test/add-and-list.test.ts, package.json; no runs
Files not read: none
RESULT
done

"$specstral" result add M-001 review-1 merger >/dev/null <<'RESULT'
group: F-01, F-02
RESULT
