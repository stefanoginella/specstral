#!/usr/bin/env bash
# The sample project in the "brownfield" state (evals/_fixture/sample.sh),
# then an earlier setup commit (the "setup" state files) that kept NEWS.md:
# kept_docs lists it, and CHANGELOG.md is in Keep a Changelog format with a
# baseline line that links to it. Then an untracked docs/HISTORY.md in its
# own format. The scripted user: the first option of each question.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
bash "$here/../_fixture/sample.sh" brownfield
cp -R "$here/../_fixture/setup/." .
cfg=.specstral/config.yaml
sed -i.bak -e 's/^# version_files:$/version_files:/' -e 's/^#   - package\.json$/  - package.json/' \
  -e 's/^# kept_docs:$/kept_docs:/' -e 's/^#   - README\.md$/  - README.md\n  - NEWS.md/' "$cfg"
rm -f "$cfg.bak"
cat > NEWS.md <<'MD'
# News

## bookmarks 1.4.0

`bookmarks list` prints the newest bookmark first.

## bookmarks 1.3.0

`bookmarks add` takes an optional title.
MD
cat > CHANGELOG.md <<'MD'
# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/2.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

Releases up to 1.4.0 are not in this file. Their notes: [NEWS.md](NEWS.md).
MD
git add -A
git commit -q -m "chore: set up specstral"
mkdir -p docs
cat > docs/HISTORY.md <<'MD'
# History

Version 1.4.0 (2026-05-02): list prints the newest bookmark first.
Version 1.3.0 (2026-03-14): add takes an optional title.
MD
