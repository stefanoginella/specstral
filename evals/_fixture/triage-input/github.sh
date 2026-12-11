#!/usr/bin/env bash
# The GitHub side of a triage input case (M-032), in the sample project of the current folder:
# origin is the GitHub repo example/bookmarks (https), whose pushes and fetches the eval git tool
# lands in the bare repo .git/eval-root-remote.git (the URL in eval-root-push-url), with nothing
# pushed yet; the gh stand-in's .git/eval-gh.json holds that repo and the issues of issues.json
# here (#12: three requests; #14: a duplicate of B-002, a duplicate of the initiative row B-006,
# and one new request), and an empty call log .git/eval-gh.jsonl. With the argument logged-out,
# gh is not logged in (the key loggedIn: false of scripts/eval-tools/gh/cli.ts).
set -euo pipefail
here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
gitdir=$(git rev-parse --absolute-git-dir)
url=https://github.com/example/bookmarks.git
git init -q --bare -b main "$gitdir/eval-root-remote.git"
git remote add origin "$url"
printf '%s\n' "$url" > "$gitdir/eval-root-push-url"
logged=true
[ "${1:-}" = logged-out ] && logged=false
node -e 'const fs = require("node:fs"); const [issues, out, logged] = process.argv.slice(1); fs.writeFileSync(out, JSON.stringify({ prs: {}, repo: { nameWithOwner: "example/bookmarks" }, issues: JSON.parse(fs.readFileSync(issues, "utf8")), loggedIn: logged === "true" }) + "\n");' "$here/issues.json" "$gitdir/eval-gh.json" "$logged"
: > "$gitdir/eval-gh.jsonl"
