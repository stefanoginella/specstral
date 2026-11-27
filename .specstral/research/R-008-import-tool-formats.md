---
id: R-008
title: import tool formats
date: 2026-11-26
---

## Summary

Question (M-018 define, M-017 D-06): are R-005 and R-007 still current for a findings import, which tools emit SARIF 2.1.0 and which only JSON or Markdown, how SARIF severity, suppressions, and paths look, and is the `deepsec export` JSON documented? This file adds to [R-005](R-005-ai-built-app-defects.md) and [R-007](R-007-ai-built-app-signals.md), and replaces one of R-005's prior-art facts: gitleaks is in maintenance mode, and its successor Betterleaks v2 writes JSON only. The other R-005 and R-007 facts found no contradicting source.

Answer:
1. SARIF 2.1.0: OSV-Scanner, Semgrep, TruffleHog, gitleaks v8, CodeQL, Snyk Code. JSON or Markdown only (free-form): Betterleaks v2, slopcheck, Vibe-Scanner, `npm audit`, `supabase db advisors`, `deepsec export`.
2. Severity: GitHub maps `security-severity` >9.0 Critical, 7.0-8.9 High, 4.0-6.9 Medium, 0.1-3.9 Low; no tool or GitHub table maps `level` (default `warning`).
3. Suppressed results stay in the SARIF with a `suppressions` entry (Semgrep `nosemgrep`, CodeQL alert suppression, Snyk ignores); GitHub's uploader was reported to ignore the flag, so an importer checks it itself.
4. Paths: Semgrep and CodeQL write relative URIs with `uriBaseId` `%SRCROOT%`; an absolute URI has no `uriBaseId` (SARIF spec). No tool documents `versionControlProvenance[].revisionId`.
5. deepsec: `deepsec export --format json` exists with undocumented fields; no SARIF.

Confidence: medium. Release data from the GitHub API (live); doc pages mostly undated, several read through a summarizer; the suppression and URI facts partly from third-party issues.

## Details

### Output formats (checked 2026-11-26)

- OSV-Scanner: SARIF 2.1.0 with `--format sarif` (also json, markdown, cyclonedx); v2.7.1 (2026-11-09). R-007's `--output-file` flag not re-checked. https://google.github.io/osv-scanner/output/
- Semgrep: `--sarif`, `--sarif-output=FILE`; `--json`. https://docs.semgrep.dev/cli-reference
- TruffleHog: `--sarif`, `--json`; v3.100.1 (2026-11-23). https://github.com/trufflesecurity/trufflehog
- gitleaks: `--report-format sarif|json|csv|junit|template`, `-r <path>`; v8.30.1 (2026-03-21); the README calls it feature-complete, security patches only, the maintainer moving to Betterleaks. https://github.com/gitleaks/gitleaks
- Betterleaks: v2 (main) removed the SARIF, CSV, JUnit, and template reporters; JSON with `--output/-o`; v1.10.1 (2026-11-12) keeps the old flags. https://github.com/betterleaks/betterleaks/blob/main/docs/v2_migration.md
- slopcheck 0.6.1 (2026-04-02), JSON only. https://pypi.org/pypi/slopcheck/json
- `supabase db advisors`: `--output-format text|json|stream-json`, `--type`, `--fail-on`; no SARIF. https://supabase.com/docs/reference/cli/supabase-db-advisors
- Vibe-Scanner: `-o json|markdown|…`, no SARIF; one commit (2026-03-05), low activity. https://github.com/SymbioticSec/vibe-scanner
- deepsec: `deepsec export --format json` or `md-dir`; the on-disk Finding names `filePath`, `lineNumbers`, `severity`, `title`, `vulnSlug`, unconfirmed for the export. https://github.com/vercel-labs/deepsec/blob/main/docs/data-layout.md
- No dedicated Semgrep rule set for Supabase or Firebase in semgrep/semgrep-rules; R-005's "no official rule set for vibe-coded apps" holds. https://github.com/semgrep/semgrep-rules
- New small scanners for AI-built apps, none widely used, self-described: supabase-edge-guard (SARIF 2.1.0), RLSGuard (SARIF, unverified), vibe-hardening CLI v0.4.0 (2026-05-05, format not checked). No dominant scanner or format.

### SARIF fields (checked 2026-11-26)

- `security-severity` bands and URI rules: https://docs.github.com/en/code-security/code-scanning/integrating-with-code-scanning/sarif-support-for-code-scanning
- CodeQL: `uri` always present, `uriBaseId` set for a file under a known root, `%SRCROOT%` in `originalUriBaseIds`. https://docs.github.com/en/code-security/reference/code-scanning/codeql/codeql-cli/sarif-output
- Semgrep: relative `uri` with `uriBaseId` `%SRCROOT%`. https://docs.semgrep.dev/semgrep-appsec-platform/json-and-sarif
- Suppressions: Semgrep and CodeQL (https://github.com/github/codeql-action/issues/1230, 2022; https://gitlab.com/gitlab-org/gitlab/-/issues/344616); Snyk Code ignores in `suppressions` from CLI v1.1297.1, `--include-ignores` to show them (https://docs.snyk.io/manage-risk/prioritize-issues-for-fixing/ignore-issues/consistent-ignores-for-snyk-code/snyk-cli). No tool uses `baselineState` or `kind` for this.
- Unknown: the URI form of Snyk Code, Trivy, gitleaks, and OSV-Scanner; whether current Semgrep and CodeQL include suppressed results by default.
