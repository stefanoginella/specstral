#!/usr/bin/env bash
# The states of the cases of the skip marker ([skip ci] in the message of a close commit, Q-041), in
# the current folder. Every state: origin is the GitHub repo example/bookmarks, whose pushes and
# fetches the eval git tool lands in the bare repo .git/eval-root-remote.git; the workflow CI
# (.github/workflows/ci.yml) runs on each push to a pull request into main; and headRuns in
# .git/eval-gh.json gives each PR head its finished CI run, but none for a head with the marker (the
# header of scripts/eval-tools/gh/cli.ts).
#   quick     "released" + the workflow on main, and Q-001 built and reviewed on q-001-empty-list,
#             not pushed and with no PR: only verify is open; CI passes; ends on q-001-empty-list
#   uat       "uat" + the workflow and then the close commit of build with the marker, pushed, with
#             the draft PR #1; CI passed on the commit before the close; ends on i-001-bookmarks-cli
#   uat-red   "uat" + the workflow and then a close commit with no marker that records the red CI as
#             the open blocker F-03, pushed, with the draft PR #1; CI is red on that commit; ends on
#             i-001-bookmarks-cli
#   release   ../combined-release "two" + the workflow on main; q-001-empty-list holds main, and its
#             head is a close commit with the marker; its PR #1 is a draft; ends on main
#   release-moved  release + one more commit on main, pushed, after that close commit; ends on main
# The commit listing stand-in (../commit-listing) lists the commits after the head of the unit
# branch. The release states also have the listing of ../combined-release, and the git events between
# the gh calls of .git/eval-gh.jsonl: one line {"branch":"<name>"} for each switch, and one line
# {"commit":"<sha>","kind":"release"|"merge"|"other"} for each new commit. So a grader sees the gh calls
# between the switch to the unit branch, which comes only after the yes, and the release commit; a
# look-up of CI before the gate-2 question is no CI wait.
# The case scaffold writes the scripted user.
# Usage: build.sh quick|uat|uat-red|release|release-moved
set -euo pipefail
state=${1:-}
case "$state" in
  quick | uat | uat-red | release | release-moved) ;;
  *) echo "usage: build.sh quick|uat|uat-red|release|release-moved" >&2; exit 2 ;;
esac
here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
specstral="$here/../../../plugin/bin/specstral"
url=https://github.com/example/bookmarks.git
quick=.specstral/quick/Q-001-empty-list.md

push() {
  git -c "url.$gitdir/eval-root-remote.git.pushInsteadOf=$url" push -q "$@"
}
workflow() {
  mkdir -p .github/workflows
  cp "$here/ci.yml" .github/workflows/ci.yml
  git add .github
  git commit -q -m "ci: run the tests on each pull request"
}
# remote <branch>...: the GitHub remote of the root with these branches, and the gh state files.
remote() {
  gitdir="$(git rev-parse --absolute-git-dir)"
  git init -q --bare -b main "$gitdir/eval-root-remote.git"
  git remote add origin "$url"
  printf '%s\n' "$url" > "$gitdir/eval-root-push-url"
  push -u origin "$@"
  git symbolic-ref refs/remotes/origin/HEAD refs/remotes/origin/main
  : > "$gitdir/eval-gh.jsonl"
  : > "$gitdir/eval-gh-pr.jsonl"
}

case "$state" in
  quick)
    bash "$here/../sample.sh" released
    workflow
    git switch -q -c q-001-empty-list
    mkdir -p .specstral/quick
    cp "$here/../quick-done/$quick" "$quick"
    "$specstral" set Q-001 defined --approve >/dev/null
    git add -A
    git commit -q -m "docs: define list on an empty data file" -m "Refs: Q-001"
    "$specstral" set Q-001 building >/dev/null
    cp -R "$here/../quick-done/test" .
    git add test
    git commit -q -m "test(cli): reproduce the empty data file crash" -m "Refs: Q-001"
    "$specstral" set Q-001 building --ac-tests >/dev/null
    ac_commit="$(git rev-parse --short HEAD)"
    cp "$here/../quick-done/src/store.ts" src/store.ts
    sed -e "s/{{ac_commit}}/$ac_commit/" -e 's/^- \[x\] verify$/- [ ] verify/' "$here/../quick-done/record.md" >> "$quick"
    git add -A
    git commit -q -m "fix(cli): list an empty data file as no bookmarks" -m "Refs: Q-001.AC-01"
    remote main v0.1.0 i-002-tags
    node "$here/gh-state.mjs" "$gitdir/eval-gh.json" success
    bash "$here/../commit-listing/install.sh"
    ;;
  uat | uat-red)
    bash "$here/../sample.sh" uat
    workflow
    report=.specstral/initiatives/I-001-bookmarks-cli/milestones/M-001-add-and-list/report.md
    if [ "$state" = uat ]; then
      conclusion=success
      sed 's/^- \[x\] verify$/- [x] verify: npm test passes, and CI passes on the pull request/' "$report" > "$report.tmp"
      mv "$report.tmp" "$report"
      git add -A
      git commit -q -m "docs: record the add and list verify" -m "[skip ci]" -m "Refs: M-001"
    else
      conclusion=failure
      awk '{ print }
        /^- F-02: / { print "- F-03: CI is red on windows-latest: the test of the list order fails there" }
        /^\| F-02 / { print "| F-03 | High | high | no | checker | .github/workflows/ci.yml:10 | check-failed: CI is red on windows-latest after 2 fix loops: not ok 1 - list prints each saved URL with its title, newest first | blocker |" }' "$report" > "$report.tmp"
      mv "$report.tmp" "$report"
      git add -A
      git commit -q -m "docs: record the red CI run of add and list" -m "Refs: M-001"
    fi
    remote main i-001-bookmarks-cli
    node "$here/gh-state.mjs" "$gitdir/eval-gh.json" "$conclusion" i-001-bookmarks-cli "feat(cli): add and list bookmarks"
    bash "$here/../commit-listing/install.sh"
    ;;
  release | release-moved)
    bash "$here/../combined-release/build.sh" two
    gitdir="$(git rev-parse --absolute-git-dir)"
    workflow
    git switch -q q-001-empty-list
    git merge -q --no-edit main
    sed 's/^- \[x\] verify$/- [x] verify: npm test passes, and CI passes on the pull request/' "$quick" > "$quick.tmp"
    mv "$quick.tmp" "$quick"
    git add -A
    git commit -q -m "docs: record the empty list verify" -m "[skip ci]" -m "Refs: Q-001"
    bash "$here/../commit-listing/install.sh"
    mv "$gitdir/eval-pre-commit" "$gitdir/eval-commit-listing"
    install -m 755 "$here/../combined-release/eval-pre-commit" "$gitdir/eval-release-listing"
    git switch -q main
    if [ "$state" = release-moved ]; then
      printf '# Bookmarks\n\nA command-line tool to save and list links.\n' > README.md
      git add README.md
      git commit -q -m "docs: add a readme"
    fi
    push origin main q-001-empty-list
    node "$here/gh-state.mjs" "$gitdir/eval-gh.json" success q-001-empty-list
    EVAL_LISTING=1 "$gitdir/eval-release-listing" --base
    install -m 755 "$here/eval-pre-commit" "$gitdir/eval-pre-commit"
    rm -f "$gitdir/eval-release.txt"
    : > "$gitdir/eval-gh.jsonl"
    ;;
esac
