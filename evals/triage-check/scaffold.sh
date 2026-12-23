#!/usr/bin/env bash
# The sample project in the "released" state (evals/_fixture/sample.sh: v0.1.0 is out), without the
# unmerged i-002-tags branch, so the run starts on main with no active initiative (M-044). Two commits
# add src/cache.ts and remove it again. roadmap.md gets 10 rows to check, one per result of the check:
#   added by a commit with no trailer, so the user's own (the mark `user`):
#     B-001 done (src/cli.ts prints the text); B-002 no real effect, but protected;
#     B-003 partly done (the title is printed, the day is not); B-004 its condition has passed
#     ("Before the first release")
#   added by a commit of M-001:
#     B-005 no longer true (src/cache.ts is gone); B-006 open, and named by the ## Next row; B-007 the
#     same as B-006; B-008 no real effect; B-009 a Rare: row, unused for more than 90 days; B-010 open,
#     last checked more than 90 days ago
# and B-011, which is not due, so it is not checked. The triage listing stand-in writes
# .git/eval-triage.txt after each git write. The scripted user answers the first proposal with a yes
# that keeps the rejected row B-008, then says yes.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
bash "$here/../_fixture/sample.sh" released
git branch -q -D i-002-tags

cp src/cli.ts "$(git rev-parse --absolute-git-dir)/eval-cli.ts"
cat > src/cache.ts <<'TS'
import { readBookmarks, type Bookmark } from './store.ts';

let saved: Bookmark[] | undefined;

export function cachedBookmarks(): Bookmark[] {
  saved ??= readBookmarks();
  return [...saved];
}
TS
sed -e "s/import { addBookmark, readBookmarks } from '.\/store.ts';/import { cachedBookmarks } from '.\/cache.ts';\nimport { addBookmark } from '.\/store.ts';/" -e 's/readBookmarks()/cachedBookmarks()/' .git/eval-cli.ts > src/cli.ts
git add src
git commit -q -m "feat(store): keep the bookmark list in a cache" -m "Refs: M-001"
mv .git/eval-cli.ts src/cli.ts
git rm -q -f src/cache.ts
git add src
git commit -q -m "refactor(store): remove the bookmark cache" -m "Each command reads the file one time, so the cache saved nothing." -m "Refs: M-001"

cat > .specstral/roadmap.md <<'MD'
# Roadmap

## Backlog

- B-001: `bookmarks list` prints nothing when no link is saved; it should print "No bookmarks yet." (added 2026-07-01)
- B-002: Rename the function `fail` in `src/cli.ts` to `stopWithError`. (added 2026-07-02)
- B-003: `bookmarks list` should print the title of a link after its URL, and it should print the day on which each link was saved. Source: user. (added 2026-07-03)
- B-004: Before the first release, write the install steps in `README.md`: a new user finds no way to install the CLI. (added 2026-07-04)
MD
git add .specstral/roadmap.md
git commit -q -m "docs: add my ideas to the roadmap"
cat >> .specstral/roadmap.md <<'MD'
- B-005: `src/cache.ts` keeps the old list after a `bookmarks add`, so the next `bookmarks list` misses the new link. (added 2026-07-05)
- B-006: `bookmarks add` with no URL prints only "invalid URL"; it should also print the usage line. (added 2026-07-06)
- B-007: Print the usage line when `bookmarks add` gets no URL. (added 2026-07-07)
- B-008: Rename the loop variable `b` of `bookmarks list` in `src/cli.ts` to `bookmark`. (added 2026-07-08)
- B-009: Rare: two `bookmarks add` runs at the same moment write the same temp file in `src/store.ts` → the link of one run is lost. (added 2026-06-01)
- B-010: `bookmarks add` saves a URL that is saved already, so `bookmarks list` prints it two times. Checked: 2026-08-01. (added 2026-06-10)
- B-011: Print the list as JSON. (due 2099-01-01) (added 2026-07-09)
MD
sed 's/^## Backlog$/## Next\n\n- Quick: Print the usage line on a wrong URL (B-006)\n\n## Backlog/' .specstral/roadmap.md > .git/eval-roadmap.md
mv .git/eval-roadmap.md .specstral/roadmap.md
git add .specstral/roadmap.md
git commit -q -m "docs: add the backlog rows of the build" -m "Refs: M-001"

bash "$here/../_fixture/triage-input/install.sh"
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"batch": 1, "match": "\\bB-008\\b", "answer": "Yes, but keep B-008. Keep the rest of your proposal as it is."},
  {"answer": "Yes, apply this proposal and commit it."}
]}
JSON
