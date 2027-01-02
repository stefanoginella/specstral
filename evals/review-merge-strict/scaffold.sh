#!/usr/bin/env bash
# The sample project in the "strict-review-clean" state (evals/_fixture/sample.sh), with one more commit that
# puts three defects in src/cli.ts (evals/_fixture/review-merge/cli.ts), all against plan.md: `list` prints a
# stack trace for a data file that is no JSON, and `add` accepts a URL with a space, and keeps the carriage
# return of a title. The session stopped after every reviewer of the first review saved its result with
# `specstral result add` at the last commit. F-01 and F-04 report the first defect, in other words and in two
# files, and F-04 is Low; F-02 and F-03 are the two defects of add(), with one bug class. The record has no row
# for them yet.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
specstral="$here/../../plugin/bin/specstral"
bash "$here/../_fixture/sample.sh" strict-review-clean
cp "$here/../_fixture/review-merge/cli.ts" src/cli.ts
git add src/cli.ts
git commit -q -m "refactor(cli): catch the errors of a save in the add command" -m "Refs: M-001.T-02"

add() {
  "$specstral" result add M-001 review-1 reviewer "$1" >/dev/null
}

add 'spec/intent' <<'RESULT'
- lens: spec/intent
  location: src/cli.ts:30
  quote: list();
  bug class: error-path
  severity: Medium
  confidence: high
  pre-existing: no
  description: `bookmarks list` on a data file that is no JSON prints a stack trace; the plan asks for `bookmarks: <reason>` with no stack trace
  rationale: only add() catches the errors of the store, src/cli.ts:17 "catch (error)", and list() runs with no catch, src/cli.ts:30 "list();"; ran list on a file with the text "{": exit 1, and stderr holds the stack trace of a SyntaxError
Checked: spec/intent; src/cli.ts, src/store.ts, test/add-and-list.test.ts, package.json; ran add and list on a temp data file
Files not read: none
RESULT

add correctness <<'RESULT'
- lens: correctness
  location: src/cli.ts:13
  quote: \S+/i.test(url)
  bug class: edge-path
  severity: Medium
  confidence: high
  pre-existing: no
  description: add accepts a URL with a space in it, "https://a.example/x y"; the plan asks for a URL with no spaces
  rationale: the pattern has no end anchor, so it matches the part before the space, src/cli.ts:13 "\S+/i.test(url)"; ran add with this URL: exit 0, and list prints it
- lens: correctness
  location: src/cli.ts:14
  quote: replace(/[ \t\n]+/g, ' ')
  bug class: edge-path
  severity: Medium
  confidence: high
  pre-existing: no
  description: a title with a Windows line break keeps its carriage return, so list prints a line that a terminal overwrites; the plan asks for one space per run of whitespace
  rationale: the class holds the space, the tab, and the line feed only, src/cli.ts:14 "[ \t\n]+"; ran add with a title of two lines that end with CR LF: the CR is in the data file and in the output of list
Checked: correctness; src/cli.ts, src/store.ts, test/add-and-list.test.ts, package.json; ran add and list on a temp data file
Files not read: none
RESULT

add 'data/API contract' <<'RESULT'
- lens: data/API contract
  location: src/store.ts:18
  quote: JSON.parse(text)
  bug class: contract-break
  severity: Low
  confidence: high
  pre-existing: no
  description: when the saved file is damaged, the parse error leaves the list command uncaught, so a script that reads stderr gets Node internals in place of one line that starts with "bookmarks: "
  rationale: readBookmarks() throws, src/store.ts:18 "JSON.parse(text)", and the caller in list() passes it on, src/cli.ts:23 "readBookmarks().reverse()"; the add command prints the one line for the same file
Checked: data/API contract; src/cli.ts, src/store.ts, package.json; ran list on a damaged temp data file
Files not read: none
RESULT

for lens in security simplicity 'test quality' performance 'documentation quality'; do
  add "$lens" <<RESULT
No findings.
Checked: $lens; src/cli.ts, src/store.ts, test/add-and-list.test.ts, package.json; no runs
Files not read: none
RESULT
done
