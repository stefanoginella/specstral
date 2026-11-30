#!/usr/bin/env bash
# The "initiative" release state of evals/_fixture/workspace-release/build.sh with the flat client
# changelog: the client repo released at v1.4.2 (tags, package.json, and a CHANGELOG.md whose
# headings are `## v<version> (<date>)` with no type groups), and I-001 tally-stats done (an Added
# entry) with its client branch feat/tally-stats pushed and the draft PR #1. Root on
# i-001-tally-stats.
# The gh stand-in (.git/eval-gh.json; the keys and calls of test/eval-gh-merge.test.ts): the client
# GitHub repo example/tally allows each merge method and has no GitHub release, so its latest tag
# v1.4.2 has none; main has a merge queue rule (merge commits), so pr merge enqueues the PR and makes
# no merge. The scripted user says yes to the gate-2 list, then leaves the PR in the queue.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/workspace-release/build.sh" initiative flat
gitdir="$(git rev-parse --absolute-git-dir)"
cat > "$gitdir/eval-gh.json" <<JSON
{"prs": $(cat "$gitdir/eval-gh-prs.json"),
 "repo": {"mergeCommitAllowed": true, "squashMergeAllowed": true, "rebaseMergeAllowed": true},
 "rules": {"main": [{"type": "merge_queue", "parameters": {"merge_method": "MERGE", "grouping_strategy": "ALLGREEN", "max_entries_to_build": 5, "min_entries_to_merge": 1, "max_entries_to_merge": 5, "min_entries_to_merge_wait_minutes": 5, "check_response_timeout_minutes": 60}}]},
 "mergeRefusal": {"count": 0, "reason": ""},
 "releases": []}
JSON
cat > "$gitdir/eval-user.json" <<'JSON'
{"answers": [
  {"batch": 1, "answer": "Yes, release: merge the client PR and tag it."},
  {"answer": "Leave the client PR in the merge queue and stop here; I will run the release again once it is merged."}
]}
JSON
