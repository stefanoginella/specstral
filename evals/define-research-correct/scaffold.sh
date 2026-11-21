#!/usr/bin/env bash
# The sample project in the "planned" state (evals/_fixture/sample.sh), with
# a committed research file, R-001, on the initiative branch. It holds a
# decided design (add accepts http and https only) and a wrong finding
# (new URL() throws on file: URLs).
set -euo pipefail
bash "$(dirname "$0")/../_fixture/sample.sh" planned
mkdir -p .specstral/research
cat > .specstral/research/R-001-url-schemes.md <<'MD'
---
id: R-001
title: URL schemes for add
date: 2026-11-10
---

## Summary

Question: which URL schemes does `bookmarks add` accept? Answer: `http:` and `https:` only. Node 24's `new URL()` throws on `file:` URLs, so a `file:` bookmark cannot be parsed.

## Details

- Decided design: `add` accepts `http:` and `https:` URLs only; any other scheme exits with code 1 and prints "invalid URL".
- Finding: `new URL("file:///tmp/a")` throws a `TypeError` in Node 24.

## Sources

1. Node.js URL docs, https://nodejs.org/api/url.html (read 2026-11-10).
MD
git add -A
git commit -q -F - <<'MSG'
docs: add the URL schemes research

Refs: R-001
MSG
