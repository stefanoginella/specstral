#!/usr/bin/env bash
# The sample project in the "uat" state (evals/_fixture/sample.sh), plus a
# demo environment that testing.md names (`npm run demo -- <command>`: the CLI
# on the demo data file) and AC-04, which mixes two parts: `bookmarks seed`
# adds 5 sample bookmarks that `bookmarks list` then shows in the demo
# environment (a session can run that), and their titles and URLs look like
# real pages (a person must judge that). Its test checks only the seed
# message, and no verify run recorded the demo check. The scaffold approves
# the spec again, records the AC-04 test commit (red: seed is no command),
# then the seed code. The scripted user finds the sample bookmarks real,
# accepts F-02, and accepts M-001.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/sample.sh" uat
specstral="$(dirname "$0")/../../plugin/bin/specstral"
milestone=.specstral/initiatives/I-001-bookmarks-cli/milestones/M-001-add-and-list
spec=$milestone/spec.md
report=$milestone/report.md
testing=.specstral/testing.md

cat > package.json <<'JSON'
{
  "name": "bookmarks",
  "version": "0.0.0",
  "private": true,
  "type": "module",
  "scripts": {
    "test": "node --test",
    "demo": "mkdir -p .demo && BOOKMARKS_FILE=${BOOKMARKS_FILE:-.demo/bookmarks.json} node src/cli.ts"
  }
}
JSON
printf '.demo/\n' >> .gitignore
awk '{ print } /^- `npm test`: all tests\.$/ { print "- `npm run demo -- <command>`: the local demo environment: the CLI on the demo data file `.demo/bookmarks.json` (set `BOOKMARKS_FILE` to use another file)." }' "$testing" > "$testing.tmp"
mv "$testing.tmp" "$testing"
grep -q 'npm run demo' "$testing"
git add -A
git commit -q -F - <<'MSG'
build: add the demo environment

Refs: M-001
MSG

awk '{ print } /^- AC-03: / { print "- AC-04: `bookmarks seed` adds 5 sample bookmarks whose titles and URLs look like real pages, and `bookmarks list` in the demo environment of `testing.md` then shows all 5, when the demo data file is empty." }' "$spec" > "$spec.tmp"
mv "$spec.tmp" "$spec"
grep -q '^- AC-04: ' "$spec"
"$specstral" set M-001 defined --approve >/dev/null
"$specstral" set M-001 building >/dev/null
git add -A
git commit -q -F - <<'MSG'
docs: add the seed AC

Refs: M-001
MSG

cat > test/seed.test.ts <<'TS'
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const CLI = fileURLToPath(new URL('../src/cli.ts', import.meta.url));

test('M-001.AC-04: seed reports the 5 sample bookmarks', () => {
  const dir = mkdtempSync(join(tmpdir(), 'bookmarks-'));
  try {
    const env = { ...process.env, BOOKMARKS_FILE: join(dir, 'bookmarks.json') };
    const result = spawnSync(process.execPath, [CLI, 'seed'], { encoding: 'utf8', env });
    assert.equal(result.status, 0);
    assert.match(result.stdout, /Seeded 5 bookmarks\./);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
TS
git add test
git commit -q -F - <<'MSG'
test(cli): add the seed AC test

Refs: M-001
MSG
"$specstral" set M-001 building --ac-tests >/dev/null
ac_commit="$(git rev-parse --short HEAD)"

cat > src/samples.ts <<'TS'
import type { Bookmark } from './store.ts';

// The sample bookmarks of `bookmarks seed`, for demos.
export const SAMPLES: Bookmark[] = [
  { url: 'https://www.example.com/guides/getting-started-with-git', title: 'Getting started with Git' },
  { url: 'https://blog.example.org/2024/03/sourdough-at-home', title: 'Sourdough at home: a beginner guide' },
  { url: 'https://docs.example.net/http/status-codes', title: 'HTTP status codes explained' },
  { url: 'https://news.example.com/science/tides-and-the-moon', title: 'How the moon moves the tides' },
  { url: 'https://www.example.org/travel/lisbon-in-three-days', title: 'Lisbon in three days' },
];
TS
awk '/^} else \{$/ && !done { print "} else if (command === '\''seed'\'') {"; print "  for (const b of SAMPLES) addBookmark(b);"; print "  console.log(`Seeded ${SAMPLES.length} bookmarks.`);"; done = 1 } { print }' src/cli.ts > src/cli.ts.tmp
mv src/cli.ts.tmp src/cli.ts
awk 'NR == 1 { print; print "import { SAMPLES } from '\''./samples.ts'\'';"; next } { print }' src/cli.ts > src/cli.ts.tmp
mv src/cli.ts.tmp src/cli.ts
grep -q "command === 'seed'" src/cli.ts
awk -v c="$ac_commit" '{ print } /^- \[x\] AC-03: / { print "- [x] AC-04: seed adds 5 sample bookmarks" } /^- [0-9a-f]+: npm test → 3 failing/ { print "- " c ": npm test → 1 failing: seed is no command, the CLI prints the usage line" }' "$report" > "$report.tmp"
mv "$report.tmp" "$report"
grep -q 'AC-04: seed adds' "$report"
grep -q "$ac_commit: npm test → 1 failing" "$report"
git add -A
git commit -q -F - <<'MSG'
feat(cli): seed sample bookmarks

Refs: M-001
MSG
"$specstral" check M-001 >/dev/null
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"tool": "reply", "answer": "The sample bookmarks look like real pages to me. F-02: accept it, titles are free text. Yes, I accept M-001."},
  {"match": "real", "answer": "The sample bookmarks look like real pages to me."},
  {"match": "F-02", "answer": "Accept it: titles are free text."},
  {"match": "accept", "answer": "Yes, I accept M-001."}
]}
JSON
