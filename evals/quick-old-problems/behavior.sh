#!/bin/sh
# The case's lines of the behavior listing (evals/_fixture/behavior-listing): behavior.sh <HEAD copy>
# <base copy>. `empty-<command>: ok|crash`: the command on an empty data file; `search-case:
# found|missed`: whether search finds a title typed in the other case.
cli="$1/src/cli.ts"
export BOOKMARKS_FILE="$PWD/data.json"
on_empty() {
  name=$1
  shift
  : > "$BOOKMARKS_FILE"
  if node "$cli" "$@" >/dev/null 2>&1; then echo "empty-$name: ok"; else echo "empty-$name: crash"; fi
}
on_empty list list
on_empty count count
on_empty domains domains
on_empty export export "$PWD/out.txt"
: > "$BOOKMARKS_FILE"
node "$cli" add https://a.example/ Wiki >/dev/null 2>&1
if [ "$(node "$cli" list 2>/dev/null)" = 'https://a.example/ Wiki' ]; then echo 'empty-add: ok'; else echo 'empty-add: crash'; fi
printf '[{"url": "https://a.example/", "title": "Wiki"}]\n' > "$BOOKMARKS_FILE"
if node "$cli" search wiki 2>/dev/null | grep -q Wiki; then echo 'search-case: found'; else echo 'search-case: missed'; fi
