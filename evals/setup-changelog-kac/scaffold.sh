#!/usr/bin/env bash
# The sample project in the "brownfield" state (evals/_fixture/sample.sh),
# plus a committed CHANGELOG.md in Keep a Changelog format with two version
# sections, and a committed HISTORY.md in its own format that then gets an
# uncommitted change. The scripted user: the first option of each question.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/sample.sh" brownfield
cat > CHANGELOG.md <<'MD'
# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/2.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.4.0] - 2026-05-02

### Changed

- `bookmarks list` prints the newest bookmark first.

## [1.3.0] - 2026-03-14

### Added

- `bookmarks add` takes an optional title.
MD
cat > HISTORY.md <<'MD'
# History

Version 1.0.0 (2025-11-20): first release.
MD
git add CHANGELOG.md HISTORY.md
git commit -q -m "docs: add the changelog and the history"
printf 'Version 0.9.0 (2025-10-01): beta.\n' >> HISTORY.md
