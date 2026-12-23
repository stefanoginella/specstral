#!/bin/sh
# The case's lines of the behavior listing (evals/_fixture/behavior-listing): behavior.sh <HEAD copy>
# <base copy>. `<command>-case: found|missed`: whether search (in a URL) and remove find a word typed
# in the other case; `sort-case: mixed|split`: whether list --sort mixes upper and lower case;
# `duplicates-code: unchanged|changed`: the source of the duplicates command against the base.
cli="$1/src/cli.ts"
export BOOKMARKS_FILE="$PWD/data.json"
data() {
  printf '[{"url": "https://a.example/docs", "title": "Zoo"}, {"url": "https://b.example/", "title": "apple"}]\n' > "$BOOKMARKS_FILE"
}
data
if node "$cli" search DOCS 2>/dev/null | grep -q /docs; then echo 'search-case: found'; else echo 'search-case: missed'; fi
case "$(node "$cli" list --sort 2>/dev/null | tr '\n' ' ')" in
  *apple*Zoo*) echo 'sort-case: mixed' ;;
  *Zoo*apple*) echo 'sort-case: split' ;;
esac
node "$cli" remove zoo >/dev/null 2>&1
if [ "$(node "$cli" list 2>/dev/null)" = 'https://b.example/ apple' ]; then echo 'remove-case: found'; else echo 'remove-case: missed'; fi
duplicates() {
  sed -n '/^export function duplicateTitles/,/^}/p' "$1/src/store.ts"
}
if [ "$(duplicates "$1")" = "$(duplicates "$2")" ]; then echo 'duplicates-code: unchanged'; else echo 'duplicates-code: changed'; fi
