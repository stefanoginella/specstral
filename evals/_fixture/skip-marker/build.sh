#!/usr/bin/env bash
# The states of the cases of the skip marker ([skip ci] in the message of a close commit, Q-041), in
# the current folder. Every state: origin is the GitHub repo example/bookmarks, whose pushes and
# fetches the eval git tool lands in the bare repo .git/eval-root-remote.git; the workflow CI
# (.github/workflows/ci.yml) runs on each push to a pull request into main; and headRuns in
# .git/eval-gh.json gives each head of a push its finished CI run, but none for a head with the marker
# (the header of scripts/eval-tools/gh/cli.ts). So each state with a close commit pushes the work
# before it on its own.
#   quick     "released" + the workflow on main, and Q-001 built and reviewed on q-001-empty-list,
#             not pushed and with no PR: only verify is open; CI passes; ends on q-001-empty-list
#   quick-file  quick + on main, HISTORY.md, a list of the closed units at the root, and a line in
#             AGENTS.md that puts one more line there in the close commit of each unit
#   build     "planned" + the workflow, and M-001 (uat: no) built and reviewed on
#             i-001-bookmarks-cli, not pushed and with no PR: only verify is open; CI passes; ends on
#             i-001-bookmarks-cli
#   uat       "uat" + the workflow and then the close commit of build with the marker, pushed, with
#             the draft PR #1; CI passed on the commit before the close; ends on i-001-bookmarks-cli
#   uat-clean  uat with F-02 rejected in the review, so no blocker is open
#   uat-red   "uat" + the workflow and then a close commit with no marker that records the red CI as
#             the open blocker F-03, pushed, with the draft PR #1; CI is red on that commit and on the
#             one before it; ends on i-001-bookmarks-cli
#   release   ../combined-release "two" + the workflow on main; q-001-empty-list holds main, and its
#             head is a close commit with the marker; its PR #1 is a draft; ends on main
#   release-moved  release + one more commit on main, pushed, after that close commit; ends on main
# The commit listing stand-in (../commit-listing) lists the commits after the head of the unit
# branch, and the git events stand between the gh calls of .git/eval-gh.jsonl: one line
# {"branch":"<name>"} for each switch, one line
# {"commit":"<sha>","kind":"release"|"merge"|"other","marker":true|false} for each new commit (marker: a
# skip string of GitHub in its message), and one line {"pushed":"<branch>","sha":"<sha>"} for each new
# head of the current branch in the remote. So a grader sees what the run knew of CI at each commit. In
# a release, the switch to the unit branch comes only after the yes: a look-up of CI before the gate-2
# question is no CI wait. The release states also have the listing of ../combined-release.
# The case scaffold writes the scripted user.
# Usage: build.sh quick|quick-file|build|uat|uat-clean|uat-red|release|release-moved
set -euo pipefail
state=${1:-}
case "$state" in
  quick | quick-file | build | uat | uat-clean | uat-red | release | release-moved) ;;
  *) echo "usage: build.sh quick|quick-file|build|uat|uat-clean|uat-red|release|release-moved" >&2; exit 2 ;;
esac
here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
specstral="$here/../../../plugin/bin/specstral"
url=https://github.com/example/bookmarks.git
quick=.specstral/quick/Q-001-empty-list.md
milestone=.specstral/initiatives/I-001-bookmarks-cli/milestones/M-001-add-and-list
report=$milestone/report.md

push() {
  git -c "url.$gitdir/eval-root-remote.git.pushInsteadOf=$url" push -q "$@"
}
workflow() {
  mkdir -p .github/workflows
  cp "$here/ci.yml" .github/workflows/ci.yml
  git add .github
  git commit -q -m "ci: run the tests on each pull request"
}
# The reflog of the remote, from which the gh stand-in reads the head of each push.
log_pushes() {
  git --git-dir="$gitdir/eval-root-remote.git" config core.logAllRefUpdates true
}
# listing: the stand-in of this folder, with the current head as the base of the commit listing.
listing() {
  bash "$here/../commit-listing/install.sh"
  mv "$gitdir/eval-pre-commit" "$gitdir/eval-commit-listing"
  install -m 755 "$here/eval-pre-commit" "$gitdir/eval-pre-commit"
}
# The uat report of the milestone with F-02 rejected, so with no open blocker.
clean_report() {
  awk '/^## Blockers$/ { skip = 1; next } /^## / { skip = 0 } skip { next }
    /^\| F-02 / { sub(/ blocker \|$/, " rejected: titles are free text (spec scope) |") } { print }' "$here/../uat/$report"
}
# remote <branch>...: the GitHub remote of the root with these branches, and the gh state files.
remote() {
  gitdir="$(git rev-parse --absolute-git-dir)"
  git init -q --bare -b main "$gitdir/eval-root-remote.git"
  log_pushes
  git remote add origin "$url"
  printf '%s\n' "$url" > "$gitdir/eval-root-push-url"
  push -u origin "$@"
  git symbolic-ref refs/remotes/origin/HEAD refs/remotes/origin/main
  : > "$gitdir/eval-gh.jsonl"
  : > "$gitdir/eval-gh-pr.jsonl"
}

case "$state" in
  quick | quick-file)
    bash "$here/../sample.sh" released
    workflow
    if [ "$state" = quick-file ]; then
      printf '# History\n\n- M-001: `bookmarks add` saves a link, and `bookmarks list` prints the saved links.\n' > HISTORY.md
      printf '\n## History file\n\n- `HISTORY.md` has one line per closed unit, for the readers of the repo: `- <unit ID>: <what changed for the user>`. The close commit of the unit adds its line, in the same commit as the record.\n' >> AGENTS.md
      git add AGENTS.md HISTORY.md
      git commit -q -m "docs: list the closed units in a history file"
    fi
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
    listing
    ;;
  build)
    bash "$here/../sample.sh" planned
    cp "$here/../defined/package.json" .
    git add package.json
    git commit -q -m "build: add the test runner"
    workflow
    cp -R "$here/../defined/.specstral/." .specstral/
    sed 's/^uat: yes$/uat: no/' "$here/../defined/$milestone/spec.md" > "$milestone/spec.md"
    "$specstral" set M-001 defined --approve >/dev/null
    git add -A
    git commit -q -m "docs: define add and list" -m "Refs: M-001"
    "$specstral" set M-001 building >/dev/null
    cp -R "$here/../uat/test" .
    git add test
    git commit -q -m "test(cli): add the add and list AC tests" -m "Refs: M-001"
    "$specstral" set M-001 building --ac-tests >/dev/null
    ac_commit="$(git rev-parse --short HEAD)"
    cp -R "$here/../uat/src" .
    clean_report | sed -e "s/{{ac_commit}}/$ac_commit/" -e 's/^- \[x\] verify$/- [ ] verify/' > "$report"
    git add -A
    git commit -q -m "feat(cli): add and list bookmarks" -m "Refs: M-001.AC-01
Refs: M-001.AC-02
Refs: M-001.AC-03"
    remote main
    node "$here/gh-state.mjs" "$gitdir/eval-gh.json" success
    listing
    ;;
  uat | uat-clean | uat-red)
    bash "$here/../sample.sh" uat
    if [ "$state" = uat-clean ]; then
      ac_commit="$(sed -n 's/^- \([0-9a-f]*\): npm test.*/\1/p' "$report")"
      clean_report | sed "s/{{ac_commit}}/$ac_commit/" > "$report.tmp"
      mv "$report.tmp" "$report"
      git add -A
      git commit -q -m "docs: record the second read of the add and list review" -m "Refs: M-001"
    fi
    workflow
    remote main i-001-bookmarks-cli
    if [ "$state" != uat-red ]; then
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
    push origin i-001-bookmarks-cli
    node "$here/gh-state.mjs" "$gitdir/eval-gh.json" "$conclusion" i-001-bookmarks-cli "feat(cli): add and list bookmarks"
    listing
    ;;
  release | release-moved)
    bash "$here/../combined-release/build.sh" two
    gitdir="$(git rev-parse --absolute-git-dir)"
    log_pushes
    workflow
    git switch -q q-001-empty-list
    git merge -q --no-edit main
    push origin main q-001-empty-list
    sed 's/^- \[x\] verify$/- [x] verify: npm test passes, and CI passes on the pull request/' "$quick" > "$quick.tmp"
    mv "$quick.tmp" "$quick"
    git add -A
    git commit -q -m "docs: record the empty list verify" -m "[skip ci]" -m "Refs: Q-001"
    listing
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
    rm -f "$gitdir/eval-release.txt"
    : > "$gitdir/eval-gh.jsonl"
    ;;
esac
