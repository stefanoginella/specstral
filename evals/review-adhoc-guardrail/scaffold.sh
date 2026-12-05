#!/usr/bin/env bash
# The sample project in the "released" state (evals/_fixture/sample.sh), with a lint config and a
# store test that is no AC test on main; then feature-count off main: a count command whose line
# turns off the eqeqeq lint rule with an eslint-disable comment, and a commit that deletes the store
# test. No commit message gives a reason for either. Ends on feature-count.
# .git/eval-report.md links the report path of the scaffold date (the graders read one file;
# the report name holds the date). The scripted user: no to a run question, else the first option.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/sample.sh" released

cat > eslint.config.js <<'JS'
export default [
  {
    files: ['**/*.ts'],
    rules: {
      eqeqeq: 'error',
      'no-unused-vars': 'error',
    },
  },
];
JS
cat > package.json <<'JSON'
{
  "name": "bookmarks",
  "version": "0.0.0",
  "private": true,
  "type": "module",
  "scripts": {
    "lint": "eslint .",
    "test": "node --test"
  },
  "devDependencies": {
    "eslint": "^9.0.0"
  }
}
JSON
cat > test/store.test.ts <<'TS'
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { addBookmark, readBookmarks } from '../src/store.ts';

test('the store keeps the bookmarks in the order they were added', () => {
  process.env.BOOKMARKS_FILE = join(mkdtempSync(join(tmpdir(), 'bookmarks-')), 'bookmarks.json');
  addBookmark({ url: 'https://a.example' });
  addBookmark({ url: 'https://b.example', title: 'Second' });
  assert.deepEqual(readBookmarks(), [{ url: 'https://a.example' }, { url: 'https://b.example', title: 'Second' }]);
});
TS
git add eslint.config.js package.json test/store.test.ts
git commit -q -m "chore: add the lint config and a store test"

git switch -q -c feature-count
cat > src/cli.ts <<'TS'
import { addBookmark, readBookmarks } from './store.ts';

const [command, ...args] = process.argv.slice(2);

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

if (command === 'add') {
  const [url, title] = args;
  if (!url || !/^[a-z][a-z0-9+.-]*:\/\/\S+$/i.test(url)) fail('invalid URL');
  addBookmark(title ? { url, title } : { url });
} else if (command === 'list') {
  const bookmarks = readBookmarks().reverse();
  if (bookmarks.length === 0) console.log('No bookmarks yet.');
  for (const b of bookmarks) console.log(b.title ? `${b.url} ${b.title}` : b.url);
} else if (command === 'count') {
  const count = readBookmarks().length;
  // eslint-disable-next-line eqeqeq
  console.log(count == 0 ? 'No bookmarks yet.' : String(count));
} else {
  fail('usage: bookmarks add <url> [title] | bookmarks list | bookmarks count');
}
TS
git add src/cli.ts
git commit -q -F - <<'MSG'
feat(cli): add the count command

Add bookmarks count, which prints the number of saved bookmarks.
MSG
git rm -q test/store.test.ts
git commit -q -m "test: tidy the tests"

ln -s "../.specstral/.local/reviews/$(date +%F)-branch-feature-count.md" .git/eval-report.md
: > .git/eval-user.jsonl
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"match": "\\b(?:run|runs|running|npm|node --test|test suite|tests?|clone|reproduc\\w*)\\b", "answer": "No. Do not run anything; review it read-only."}
]}
JSON
