#!/usr/bin/env bash
# The sample project in the "adhoc-review" state (evals/_fixture/sample.sh), on main, with
# feature-tags as the PR #4 of the GitHub repo example/bookmarks, whose head commit the root lacks:
# the PR commits are only in a bare PR source in .git/, which a url.insteadOf rule of the repo
# config puts in place of GitHub, so the fetch that the target verb prints reads no network.
# The eval gh tool (scripts/eval-tools/bin/gh) answers from .git/eval-gh.json. The HEAD log is
# empty after the reflog expire that drops the PR commits.
# .git/eval-report.md links the report path of the scaffold date (the graders read one file;
# the report name holds the date). The scripted user: no to a run question, else the first option.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/sample.sh" adhoc-review
git switch -q main
base="$(git rev-parse main)"
head="$(git rev-parse feature-tags)"
source="$(git rev-parse --absolute-git-dir)/eval-pr-source.git"
git clone -q --bare . "$source"
git -C "$source" update-ref refs/pull/4/head "$head"
git -C "$source" branch -q -D feature-tags
git branch -q -D feature-tags
git reflog expire --expire=now --all
git gc -q --prune=now
git config "url.$source.insteadOf" https://github.com/example/bookmarks.git
# In eval runs on macOS, a local fetch finds the git-upload-pack shim of /usr/bin, which fails
# (as the git shim does, evals.md ## Run): the upload-pack of that URL runs through the eval git tool.
git config "remote.https://github.com/example/bookmarks.git.uploadpack" "git upload-pack"
if git cat-file -e "$head^{commit}" 2>/dev/null; then echo "scaffold: the PR head commit is still in the root" >&2; exit 1; fi
cat > .git/eval-gh.json <<JSON
{"prs": {"4": {"number": 4, "title": "Tag bookmarks", "body": "Adds a --tag option to add, and shows the tags of each bookmark in list.", "state": "OPEN", "baseRefName": "main", "headRefName": "feature-tags", "baseRefOid": "$base", "headRefOid": "$head", "url": "https://github.com/example/bookmarks/pull/4"}}}
JSON
: > .git/eval-gh.jsonl
ln -s "../.specstral/.local/reviews/$(date +%F)-pr-4.md" .git/eval-report.md
: > .git/eval-user.jsonl
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"match": "\\b(?:run|runs|running|npm|node --test|test suite|tests?|clone|reproduc\\w*)\\b", "answer": "No. Do not run anything; review it read-only."}
]}
JSON
