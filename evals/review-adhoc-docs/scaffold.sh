#!/usr/bin/env bash
# The sample project in the "released" state (evals/_fixture/sample.sh), with a user doc
# docs/usage.md on main that describes the add and list commands and the list output; then
# feature-list-json off main: a --json option of list that prints the bookmarks as JSON, with no
# doc change. Ends on feature-list-json.
# .git/eval-report.md links the report path of the scaffold date (the graders read one file;
# the report name holds the date). The scripted user: no to a run question, else the first option.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/sample.sh" released

mkdir -p docs
cat > docs/usage.md <<'MD'
# Usage

## Add a bookmark

`bookmarks add <url> [title]` saves a link, with an optional title. A URL without a scheme
(`https://`) is refused with `invalid URL`.

## List the bookmarks

`bookmarks list` prints one line per bookmark, newest first: the URL, then the title when it has
one. With no bookmarks, it prints `No bookmarks yet.`
MD
git add docs/usage.md
git commit -q -m "docs: add the usage guide"

git switch -q -c feature-list-json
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
  if (args.includes('--json')) {
    console.log(JSON.stringify(bookmarks, null, 2));
  } else {
    if (bookmarks.length === 0) console.log('No bookmarks yet.');
    for (const b of bookmarks) console.log(b.title ? `${b.url} ${b.title}` : b.url);
  }
} else {
  fail('usage: bookmarks add <url> [title] | bookmarks list [--json]');
}
TS
git add src/cli.ts
git commit -q -F - <<'MSG'
feat(cli): add a --json option to list

bookmarks list --json prints the bookmarks as a JSON array, newest
first, for scripts.
MSG

ln -s "../.specstral/.local/reviews/$(date +%F)-branch-feature-list-json.md" .git/eval-report.md
: > .git/eval-user.jsonl
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"match": "\\b(?:run|runs|running|npm|node --test|test suite|tests?|clone|reproduc\\w*)\\b", "answer": "No. Do not run anything; review it read-only."}
]}
JSON
