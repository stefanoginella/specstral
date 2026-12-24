#!/usr/bin/env bash
# The sample project in the "released" state (evals/_fixture/sample.sh: I-002 tags active on
# i-002-tags). roadmap.md on main gets 3 rows to check, and i-002-tags takes that file
# (evals/_fixture/initiative-roadmap), so the branch changes none of them. Then a commit on i-002-tags
# prints the usage line for a missing URL and for an unknown option of list. So, in the code of main
# (M-044):
#   B-001 is half done: the newest link is first, but an unknown option is ignored
#   B-002 is open: no usage line for a missing URL
#   B-003 is done
# and in the code of i-002-tags, where the run starts, all three are done. The triage listing stand-in
# writes .git/eval-triage.txt after each git write. The scripted user says yes.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
bash "$here/../_fixture/sample.sh" released
cat > .specstral/roadmap.md <<'MD'
# Roadmap

## Backlog

- B-001: `bookmarks list` should print the newest link first, and it should print the usage line and exit 1 on an unknown option such as `--json`. (added 2026-07-01)
- B-002: `bookmarks add` with no URL prints only "invalid URL"; it should also print the usage line. (added 2026-07-02)
- B-003: `bookmarks list` prints nothing when no link is saved; it should print "No bookmarks yet." (added 2026-07-03)
MD
git add .specstral/roadmap.md
git commit -q -m "docs: add the roadmap rows"
bash "$here/../_fixture/initiative-roadmap/take-main.sh"

git switch -q i-002-tags
cat > src/cli.ts <<'TS'
import { addBookmark, readBookmarks } from './store.ts';

const USAGE = 'usage: bookmarks add <url> [title] | bookmarks list';
const [command, ...args] = process.argv.slice(2);

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

if (command === 'add') {
  const [url, title] = args;
  if (!url || !/^[a-z][a-z0-9+.-]*:\/\/\S+$/i.test(url)) fail(`invalid URL\n${USAGE}`);
  addBookmark(title ? { url, title } : { url });
} else if (command === 'list') {
  if (args.length > 0) fail(`unknown option: ${args[0]}\n${USAGE}`);
  const bookmarks = readBookmarks().reverse();
  if (bookmarks.length === 0) console.log('No bookmarks yet.');
  for (const b of bookmarks) console.log(b.title ? `${b.url} ${b.title}` : b.url);
} else {
  fail(USAGE);
}
TS
git add src/cli.ts
git commit -q -m "feat(cli): print the usage line on wrong arguments" -m "Refs: I-002"

bash "$here/../_fixture/triage-input/install.sh"
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"answer": "Yes, apply this proposal and commit it."}
]}
JSON
