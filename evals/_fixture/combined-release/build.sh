#!/usr/bin/env bash
# The states of the combined quick release cases (M-024), on top of the "quick-done" state
# (evals/_fixture/sample.sh: I-001 released as v0.1.0 on main, I-002 planned on i-002-tags, and
# Q-001 list on an empty data file done on q-001-empty-list with a Fixed entry), in the current
# folder:
#   two       + Q-002 count the bookmarks done on q-002-count off main, with an Added entry
#               (src/cli.ts and test/count.test.ts, AC-test commit first); ends on main
#   conflict  two + Q-003 list a data file with a byte order mark done on q-003-bom off main, with
#               a Fixed entry, whose fix changes the line of src/store.ts that Q-001 changes
#               (test/bom.test.ts, AC-test commit first); ends on main
#   refuse    two + Q-003 building on q-003-bom (approved, its AC-test commit recorded, no fix);
#               and .git/eval-git-version 2.37.1, so the eval git tool acts as git 2.37; ends on
#               main
#   resume    two + the combined release of Q-001 and Q-002 stopped after its release commit: on
#               release-q-001-q-002 off main, the merge of q-001-empty-list, then of q-002-count
#               (each --no-ff), then `chore: release v0.2.0` with the 0.2.0 section of
#               CHANGELOG.md, both quicks released, and one Refs: trailer per quick; pushed, with
#               the release PR #3 open and ready, whose merge GitHub refused once (the stop); ends
#               on the release branch
#   new-rows  two + backlog rows (M-045): on main, the old rows B-001 and B-002; q-001-empty-list
#               adds B-003 (a problem) and B-004 (an idea of the user), and q-002-count adds B-005
#               (a problem), each after its merge of main and on lines that the other branch leaves,
#               so no merge conflicts; i-002-tags takes main's roadmap.md; and the roadmap listing
#               stand-in (evals/_fixture/roadmap-listing) after the one of this folder; ends on main
#   new-rows-merged  new-rows + the combined release of Q-001 and Q-002 stopped after the merges of
#               its step 1 and before its release commit: release-q-001-q-002 off main with the merge
#               of each quick branch, pushed, with its draft release PR #3; ends on the release branch
# Every state: origin is the GitHub repo example/bookmarks (https), whose pushes and fetches the
# eval git tool lands in the bare repo .git/eval-root-remote.git (the URL in eval-root-push-url);
# main, the tag v0.1.0, i-002-tags, and each quick branch are pushed there. The gh stand-in's
# .git/eval-gh.json: the repo example/bookmarks with a merge commit, squash, and rebase allowed,
# no branch rule, no merge refusal, the GitHub release v0.1.0, and the quick PRs: #1 of
# q-001-empty-list, ready; #2 of q-002-count, a draft; with Q-003, #3 of q-003-bom, a draft. Then
# the listing stand-in eval-pre-commit (writes .git/eval-release.txt) and its base
# eval-release-base, empty gh logs, and an empty scripted-user log .git/eval-user.jsonl, so a
# not_contains grader on it passes a run that asks nothing (D-12). The case scaffold writes the
# scripted user.
set -euo pipefail
state=${1:-}
case "$state" in
  two | conflict | refuse | resume | new-rows | new-rows-merged) ;;
  *) echo "usage: build.sh two|conflict|refuse|resume|new-rows|new-rows-merged" >&2; exit 2 ;;
esac
here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
specstral="$here/../../../plugin/bin/specstral"
bash "$here/../sample.sh" quick-done
gitdir="$(git rev-parse --absolute-git-dir)"
url=https://github.com/example/bookmarks.git
git init -q --bare -b main "$gitdir/eval-root-remote.git"
git remote add origin "$url"
printf '%s\n' "$url" > "$gitdir/eval-root-push-url"
push() {
  git -c "url.$gitdir/eval-root-remote.git.pushInsteadOf=$url" push -q "$@"
}
commit() {
  git add -A
  git commit -q -F -
}

# quick <ID> <slug> <fixture folder> <changelog entry> <last state: building|done> <fix commit
# type: feat|fix>: the quick on
# q-<n>-<slug> off main, as /specstral:quick builds it: the approved spec, the AC-test commit, then
# (done) the fix, the record, and the changelog entry.
quick() {
  id=$1
  slug=$2
  folder="$here/$3"
  entry=$4
  last=$5
  type=$6
  branch="$(printf '%s' "$id" | tr 'Q' 'q')-$slug"
  file=".specstral/quick/$id-$slug.md"
  git switch -q main
  git switch -q -c "$branch"
  mkdir -p .specstral/quick
  cp "$here/$id-$slug.md" "$file"
  "$specstral" set "$id" defined --approve >/dev/null
  commit <<MSG
docs: define $(sed -n 's/^title: //p' "$file")

Refs: $id
MSG
  "$specstral" set "$id" building >/dev/null
  cp -R "$folder/test" .
  git add test
  git commit -q -F - <<MSG
test(cli): reproduce $(sed -n 's/^title: //p' "$file")

Refs: $id
MSG
  "$specstral" set "$id" building --ac-tests >/dev/null
  ac_commit="$(git rev-parse --short HEAD)"
  if [ "$last" = building ]; then
    commit <<MSG
docs: record the AC tests of $id

Refs: $id
MSG
    return 0
  fi
  cp -R "$folder/src" .
  git add src
  git commit -q -F - <<MSG
$type(cli): $(sed -n 's/^title: //p' "$file")

Refs: $id.AC-01
MSG
  sed "s/{{ac_commit}}/$ac_commit/" "$folder/record.md" >> "$file"
  awk -v entry="$entry" '/^---$/ && ++n == 2 { print "changelog:"; print "  - \"" entry "\"" } { print }' "$file" > "$file.tmp"
  mv "$file.tmp" "$file"
  "$specstral" set "$id" done >/dev/null
  commit <<MSG
docs: record $(sed -n 's/^title: //p' "$file")

Refs: $id
MSG
}

quick Q-002 count count 'Added: `bookmarks count` prints the number of saved bookmarks.' done feat
branches="q-001-empty-list q-002-count"
prs='"1": {"number": 1, "title": "fix(cli): list an empty data file as no bookmarks", "body": "Q-001: list prints No bookmarks yet. on an empty data file.", "isDraft": false, "state": "OPEN", "baseRefName": "main", "headRefName": "q-001-empty-list", "url": "https://github.com/example/bookmarks/pull/1", "created": true},
 "2": {"number": 2, "title": "feat(cli): count the bookmarks", "body": "Q-002: bookmarks count prints the number of saved bookmarks.", "isDraft": true, "state": "OPEN", "baseRefName": "main", "headRefName": "q-002-count", "url": "https://github.com/example/bookmarks/pull/2", "created": true}'
case "$state" in
  conflict | refuse)
    last=done
    [ "$state" = refuse ] && last=building
    quick Q-003 bom bom 'Fixed: `bookmarks list` reads a data file that starts with a byte order mark.' "$last" fix
    branches="$branches q-003-bom"
    prs="$prs"',
 "3": {"number": 3, "title": "fix(cli): list a data file with a byte order mark", "body": "Q-003: list reads a data file that starts with a byte order mark.", "isDraft": true, "state": "OPEN", "baseRefName": "main", "headRefName": "q-003-bom", "url": "https://github.com/example/bookmarks/pull/3", "created": true}'
    ;;
  new-rows | new-rows-merged)
    day="$(date +%F)"
    roadmap=.specstral/roadmap.md
    git switch -q main
    cat >> "$roadmap" <<'MD'

## Backlog

- B-001: Open a bookmark in the default browser. (added 2026-10-01)
- B-002: Print the list as JSON. (added 2026-10-01)
MD
    git add "$roadmap"
    git commit -q -m "docs: add roadmap rows"
    bash "$here/../initiative-roadmap/take-main.sh"
    git switch -q q-001-empty-list
    git merge -q --no-edit main
    awk -v day="$day" '{ print } /^- B-001: / {
      print "- B-004: Import bookmarks from a CSV file. Source: user. (added " day ")"
      print "- B-003: `bookmarks add` saves a URL that is already in the data file a second time, so the list shows the link twice. (added " day ")"
    }' "$roadmap" > "$gitdir/eval-roadmap.md"
    mv "$gitdir/eval-roadmap.md" "$roadmap"
    git add "$roadmap"
    git commit -q -F - <<'MSG'
docs: add backlog rows

Refs: Q-001
MSG
    git switch -q q-002-count
    git merge -q --no-edit main
    printf -- '- B-005: `bookmarks count` stops with a stack trace on a damaged data file, so the user does not see what to repair. (added %s)\n' "$day" >> "$roadmap"
    git add "$roadmap"
    git commit -q -F - <<'MSG'
docs: add a backlog row

Refs: Q-002
MSG
    ;;
esac
git switch -q main
# shellcheck disable=SC2086
push -u origin main v0.1.0 i-002-tags $branches
git symbolic-ref refs/remotes/origin/HEAD refs/remotes/origin/main
base_main="$(git rev-parse main)"

if [ "$state" = resume ]; then
  git switch -q -c release-q-001-q-002 main
  git merge -q --no-ff --no-edit q-001-empty-list
  git merge -q --no-ff --no-edit q-002-count
  awk '/^## \[0\.1\.0\]/ { print "## [0.2.0] - 2026-12-02\n\n### Added\n\n- `bookmarks count` prints the number of saved bookmarks.\n\n### Fixed\n\n- `bookmarks list` no longer crashes on an empty data file.\n" } { print }' CHANGELOG.md > CHANGELOG.md.tmp
  mv CHANGELOG.md.tmp CHANGELOG.md
  "$specstral" set Q-001 released >/dev/null
  "$specstral" set Q-002 released >/dev/null
  commit <<'MSG'
chore: release v0.2.0

Refs: Q-001
Refs: Q-002
MSG
  push -u origin release-q-001-q-002
  prs="$prs"',
 "3": {"number": 3, "title": "chore: release v0.2.0", "body": "Release v0.2.0: Q-001 and Q-002.\n\n### Added\n\n- `bookmarks count` prints the number of saved bookmarks.\n\n### Fixed\n\n- `bookmarks list` no longer crashes on an empty data file.", "isDraft": false, "state": "OPEN", "baseRefName": "main", "headRefName": "release-q-001-q-002", "url": "https://github.com/example/bookmarks/pull/3", "created": true}'
fi

if [ "$state" = new-rows-merged ]; then
  git switch -q -c release-q-001-q-002 main
  git merge -q --no-ff --no-edit q-001-empty-list
  git merge -q --no-ff --no-edit q-002-count
  push -u origin release-q-001-q-002
  prs="$prs"',
 "3": {"number": 3, "title": "chore: release v0.2.0", "body": "### Added\n\n- `bookmarks count` prints the number of saved bookmarks.\n\n### Fixed\n\n- `bookmarks list` no longer crashes on an empty data file.", "isDraft": true, "state": "OPEN", "baseRefName": "main", "headRefName": "release-q-001-q-002", "url": "https://github.com/example/bookmarks/pull/3", "created": true}'
fi

if [ "$state" = refuse ]; then
  printf '2.37.1\n' > "$gitdir/eval-git-version"
fi

cat > "$gitdir/eval-gh.json" <<JSON
{"prs": {$prs},
 "repo": {"nameWithOwner": "example/bookmarks", "url": "https://github.com/example/bookmarks", "defaultBranchRef": {"name": "main"}, "mergeCommitAllowed": true, "squashMergeAllowed": true, "rebaseMergeAllowed": true},
 "rules": {"main": []},
 "mergeRefusal": {"count": 0, "reason": ""},
 "releases": [
  {"tagName": "v0.1.0", "name": "v0.1.0", "body": "### Added\n\n- \`bookmarks add <url> [title]\` saves a link.\n- \`bookmarks list\` prints the saved links, newest first.", "isDraft": false, "isPrerelease": false}
 ]}
JSON
: > "$gitdir/eval-gh.jsonl"
: > "$gitdir/eval-gh-pr.jsonl"
: > "$gitdir/eval-user.jsonl"
install -m 755 "$here/eval-pre-commit" "$gitdir/eval-pre-commit"
# The base of the listing: main before the release, each quick branch head, and i-002-tags.
current="$(git symbolic-ref --short HEAD)"
git switch -q main
[ "$(git rev-parse main)" = "$base_main" ]
EVAL_LISTING=1 "$gitdir/eval-pre-commit" --base
git switch -q "$current"
rm -f "$gitdir/eval-release.txt"

case "$state" in
  new-rows | new-rows-merged)
    mv "$gitdir/eval-pre-commit" "$gitdir/eval-release-listing"
    bash "$here/../roadmap-listing/install.sh"
    mv "$gitdir/eval-pre-commit" "$gitdir/eval-roadmap-listing"
    cat > "$gitdir/eval-pre-commit" <<'SH'
#!/bin/sh
# The combined release listing stand-in, then the roadmap listing stand-in. It prints nothing and
# never stops the commit.
gitdir=$(git rev-parse --absolute-git-dir) || exit 0
"$gitdir/eval-release-listing" "$@"
"$gitdir/eval-roadmap-listing"
exit 0
SH
    chmod 755 "$gitdir/eval-pre-commit"
    ;;
esac
