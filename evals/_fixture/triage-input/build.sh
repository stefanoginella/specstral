#!/usr/bin/env bash
# The base states of the triage input cases (M-032), in the current folder, on the sample project
# in the "released" state (evals/_fixture/sample.sh):
#   main        without the unmerged i-002-tags branch, so no initiative branch is active; main's
#               roadmap.md is roadmap.md here (a ## Next in a sound order: Folders, then Export;
#               the ## Later row Import; the backlog rows B-001 to B-004, each checked today,
#               ../checked-rows/stamp.sh); ends on main
#   initiative  the same roadmap.md on main; i-002-tags (I-002 active, its M-003 row planned)
#               merges main and takes that file (initiative-roadmap/take-main.sh), then adds B-006,
#               a backlog row that only the initiative branch holds; ends on i-002-tags, clean
#   no-roadmap  main without i-002-tags and with no roadmap.md; ends on main
# The case scaffold adds its own files, then runs install.sh here.
set -euo pipefail
state=${1:-}
case "$state" in
  main | initiative | no-roadmap) ;;
  *) echo "usage: build.sh main|initiative|no-roadmap" >&2; exit 2 ;;
esac
here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
bash "$here/../sample.sh" released
if [ "$state" = no-roadmap ]; then
  git branch -q -D i-002-tags
  git rm -q .specstral/roadmap.md
  git commit -q -m "docs: remove the roadmap"
  exit 0
fi
[ "$state" = main ] && git branch -q -D i-002-tags
cp "$here/roadmap.md" .specstral/roadmap.md
bash "$here/../checked-rows/stamp.sh"
git add .specstral/roadmap.md
git commit -q -m "docs: add the roadmap rows"
[ "$state" = main ] && exit 0
bash "$here/../initiative-roadmap/take-main.sh"
git switch -q i-002-tags
printf -- '- B-006: `bookmarks list` shows the tags of each bookmark after its title (added 2026-11-23)\n' >> .specstral/roadmap.md
git add .specstral/roadmap.md
git commit -q -F - <<'MSG'
docs: add a backlog row

Refs: I-002
MSG
