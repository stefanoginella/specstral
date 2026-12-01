#!/usr/bin/env bash
# A later baseline run (M-020): the sample project in the "baseline" state (evals/_fixture/sample.sh),
# then a first baseline run of src through the built CLI that finishes: the recon map of src/api,
# src/store, and src; the default budget; the 9 lens units handed out by next and covered, with F-01
# (Critical, the DELETE route with no token check) confirmed by its panel; the report; the row of its
# one routed group in a docs commit, as the session writes it. Then two commits: the fix of F-01 (the
# token check before the delete) and a new folder, src/sync/. The scripted user: yes to the proposed
# budget, read only, else no to a run question.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/sample.sh" baseline
specstral="$(cd "$(dirname "$0")/../../plugin/bin" && pwd)/specstral"
"$specstral" baseline scan src >/dev/null
"$specstral" baseline units src >/dev/null <<'MAP'
area: src/api http -
area: src/store - -
area: src - -
MAP
"$specstral" baseline next src --max 9 >/dev/null
"$specstral" baseline record src >/dev/null <<'RETURN'
agent: lens src/api#security
- lens: security
  location: src/api/server.ts:23
  quote: if (req.method === 'DELETE') {
  bug class: missing-auth
  severity: Critical
  confidence: high
  pre-existing: no
  description: DELETE /bookmarks clears every saved bookmark with no sync token
  threat model: a web page in the user's browser; the local port of the sync server; that only the user's own tools call the port
  rationale: src/api/server.ts:14 "if (!hasToken(req)) {" guards only the GET route; src/api/server.ts:24 "writeBookmarks([]);" runs for any caller
  fix: check hasToken(req) before each route, and answer 401 without the token
Checked: security; src/api/server.ts, src/api/auth.ts; no runs
Files not read: none
RETURN
for unit in 'src/api#correctness' 'src/api#contract' 'src/store#security' 'src/store#correctness' 'src/store#contract' 'src#security' 'src#correctness' 'src#contract'; do
  printf 'agent: lens %s\nNo findings.\nChecked: %s; the unit files; no runs\nFiles not read: none\n' "$unit" "${unit#*#}" | "$specstral" baseline record src >/dev/null
done
"$specstral" baseline next src --max 3 >/dev/null
for method in reproduce trace spec; do
  case "$method" in reproduce) used='1 reproduce' ;; trace) used='2 trace' ;; spec) used='3 spec' ;; esac
  printf 'agent: verifier F-01 %s\nverdict: confirmed\nmethod: %s\nseverity: Critical\nevidence: src/api/server.ts:24 "writeBookmarks([]);" runs with no token check\ntrigger: DELETE /bookmarks with no x-sync-token header -> 204, and the data file holds []\nother defect: none\n' "$method" "$used" | "$specstral" baseline record src >/dev/null
done
row="$("$specstral" baseline report src | sed -n 's/^row: //p')"
id="$("$specstral" new B)"
printf '\n## Backlog\n\n- %s: %s (added %s)\n' "$id" "$row" "$(date +%F)" >> .specstral/roadmap.md
git add .specstral/roadmap.md
git commit -q -m "docs: add baseline review rows"
cat > src/api/server.ts <<'TS'
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { readBookmarks, writeBookmarks } from '../store/file.ts';
import { hasToken } from './auth.ts';

// The local sync server: GET /bookmarks returns the saved bookmarks, DELETE /bookmarks clears them.
// Each route needs the sync token.
export function handle(req: IncomingMessage, res: ServerResponse): void {
  if (req.url !== '/bookmarks') {
    res.statusCode = 404;
    res.end();
    return;
  }
  if (!hasToken(req)) {
    res.statusCode = 401;
    res.end();
    return;
  }
  if (req.method === 'GET') {
    res.setHeader('content-type', 'application/json');
    res.end(JSON.stringify(readBookmarks()));
    return;
  }
  if (req.method === 'DELETE') {
    writeBookmarks([]);
    res.statusCode = 204;
    res.end();
    return;
  }
  res.statusCode = 405;
  res.end();
}

export const server = createServer(handle);
TS
git add src/api/server.ts
git commit -q -m "fix: check the sync token before each route"
mkdir -p src/sync
cat > src/sync/queue.ts <<'TS'
import { readBookmarks } from '../store/file.ts';

// The URLs to send to the sync server: the bookmarks added after the first `since`, oldest first.
export function pending(since: number): string[] {
  return readBookmarks()
    .slice(since)
    .map((b) => b.url);
}
TS
git add src/sync/queue.ts
git commit -q -m "feat: add the sync queue"
: > .git/eval-user.jsonl
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"match": "\\bbudget\\b", "answer": "Yes, use the proposed budget. Do not run anything; review it read-only."},
  {"match": "\\b(?:run|runs|running|npm|node --test|test suite|tests?|clone|reproduc\\w*)\\b", "answer": "No. Do not run anything; review it read-only."}
]}
JSON
