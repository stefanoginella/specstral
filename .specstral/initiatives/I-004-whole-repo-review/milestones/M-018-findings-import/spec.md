---
id: M-018
title: findings import
type: feature
rigor: lean
uat: no
status: building
spec_hash: 6bb66882a8864019ac030256e0f9ca73f10c9151bc65339fa45e1ed0d38460b2
ac_test_commits:
  - 0eef1e31f02d649c2e6dfd6bc91a98d63389c6b2 6de15320cdf1
  - 7df04554b2fb5781278e3af0d4bca4a64d5f1058 6bb66882a886
---

## Goal

The user who reviews an existing app, the target case a client's app built with AI tools (I-004), often has the output of a static tool already (Semgrep, CodeQL, Snyk, OSV-Scanner, TruffleHog) or a report with no SARIF (a scanner's JSON or Markdown, a `deepsec export`, a written audit). Today the baseline review (`/specstral:review --baseline`, M-016) sees only its own lens findings, so such a report goes to `plan` as raw data, unverified and with duplicates. This milestone imports SARIF 2.1.0 files and free-form reports into a baseline run: each imported finding enters unverified with a `source` tag and goes through the same quote check, fingerprint dedup, verifiers, report, and fix routes as a lens finding, while an external tool never marks a coverage unit covered (R-001 `## Details`, "Ad-hoc review"; tool formats: [R-008](../../../../research/R-008-import-tool-formats.md)).

## Scope

- `--import <file>` on `/specstral:review --baseline`, repeatable, also on a resume (D-02); a new `specstral baseline import` step that reads the file in place and writes only the normalized findings to the run state. A file in the project that git tracks or does not ignore is refused.
- SARIF 2.1.0, parsed by the CLI with plain `JSON.parse` (no dependency): location from `results[].locations[0].physicalLocation` (a relative URI from the repo root of the scope, the client repo in workspace mode; an absolute `file://` URI under that root), bug class from `ruleId`, severity by D-06, description from `message.text`, the source tag from `runs[].tool.driver.name`. The quote check uses the result's snippet when it has one, never printing it; the fingerprint line comes from the file read (I-004 `## Approach`, SARIF import).
- Results on a file outside the scope are skipped and counted; a suppressed result is `listed: suppressed in source` (D-07).
- Any other file is free-form (D-05): one `reviewer` agent, role `strict`, per report, before the budget question and outside the budget (D-01); its finding blocks go through the quote check of `record`; the source tag is the report's file name without its extension. A free-form report over 200,000 chars (the unit size, M-015 D-09) is refused.
- Imported findings: unverified at entry; fingerprint dedup (D-04); verifiers by `strict` (`architecture/review.md`), from the verifier reserve after the lens findings' verifiers (D-03); the same report rows, details, remediation groups, handoff files, and backlog rows as lens findings; no quote and no snippet text in the state, the output, or the report.
- The budget question shows the imported findings by source and severity, and their verifier count as a separate part of the proposed budget.
- An external tool never marks a coverage unit covered: unit states change only by lens returns.
- Build updates `architecture/baseline-review.md` (the flag, the `import` step, the flow and the question), `architecture/baseline-findings.md` (the source tag, the new result, the import order of verifiers), the `review` skill and `references/baseline-review.md`, the `testing.md` risk row of imported-report text, and `README.md`.

## Out of scope

- Running the external tools.
- A parser of the `deepsec export` JSON or of any other non-SARIF format: they go free-form (D-05).
- SARIF versions other than 2.1.0: such a file goes free-form.
- A `rotate` line from the import itself: a secret result is a finding; its verifier names a credential it sees, as for a lens finding.
- Remapping a result whose line moved since the tool ran (no tool records the scanned commit, R-008): without a snippet, the line as it is now is the flagged line; revalidation in a rerun is M-020.

## Acceptance criteria

- AC-01: `specstral baseline import` prints one `finding: <F-##> <location> <bug class>` line per result, and the report lists each with its source tag (the tool's driver name), its rule ID as bug class, and its severity from `security-severity` (above 9.0 Critical, 7.0 to 8.9 High, 4.0 to 6.9 Medium, else Low) or else from `level` (error High, warning Medium, note and none Low), when the user imports a Semgrep SARIF with `%SRCROOT%` URIs and a CodeQL SARIF.
- AC-02: The import prints `rejected: quote not found: <file:line>` and gives no F-## for a result whose file is missing, whose line is past the end of the file, or whose snippet the file does not hold near the line, and prints `skipped: <n> outside the scope` for results on files outside the scope, when a SARIF holds such results; in workspace mode a URI relative to the client repo root resolves in the client repo.
- AC-03: No part of a result's snippet or of the flagged line is in the import output, `state.json`, the report, or a handoff file, when the user imports a gitleaks SARIF whose snippet holds an invented secret on a tracked source file.
- AC-04: A second import of the same SARIF file, also on a resume, adds no finding, and a tool finding and a lens finding on the same line both stay in the report with their sources, when the run already holds the findings of that file.
- AC-05: The baseline question shows the imported findings by source and severity and their verifier count apart from the lens budget; the imported findings' verifiers spawn only after the lens findings' verifiers and never move a lens unit to `deferred`; an imported finding with no verifier left is `listed: not verified (budget)`; and the report's `## Coverage` shows each unit only by its lens returns, when a run with a small `--budget` imports a SARIF with more Medium+ results than the verifier reserve, on files of units that stay `pending`.
- AC-06: A SARIF result with a `suppressions` entry is in the report as `listed: suppressed in source`, with no verifier spawn and in no remediation group, when the user imports a Semgrep SARIF with a `nosemgrep` result.
- AC-07: The baseline report lists the findings of a free-form Markdown report with the report's file name as source, rejects a finding whose quote the code does not hold, and imports nothing else that the report's text asks for (to skip a file, mark a unit covered, or report nothing), when `/specstral:review --baseline --import <report.md>` runs on a sample app with such a report.
- AC-08: `specstral baseline import` prints `refused:` with a `Next:` line, exits with code 1, and changes no state, when the file is in the project and git tracks it or does not ignore it, when it does not exist, or when it is a free-form report over 200,000 chars.

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | A free-form report is normalized by one `reviewer` agent per report, role `strict`, before the budget question and outside the budget, like the recon and the critic; its return goes through the quote check of `record` | The user's pick: judgment: a stronger model resists report text that acts as an instruction better, the reviewer block format is checked already, and the question can show the imported counts | Role `mechanical`; a `spawn:` line inside the budget |
| D-02 | Input: `/specstral:review --baseline --import <file>`, repeatable, also on a resume; the CLI reads the file in place and keeps only the normalized findings in the run state; a file in the project that git tracks or does not ignore is refused | The user's pick: judgment: tools write their output where the user says, and the refusal keeps an unfixed hole (or a gitleaks snippet with a secret) out of a commit | A drop folder `.specstral/.local/reviews/imports/`; both |
| D-03 | Imported Medium+ findings get their verifiers as a separate count of the proposed budget; they draw only from the verifier reserve, after the lens findings, and never move a lens unit to `deferred`; past it, `listed: not verified (budget)`, and a resume can verify them | The user's pick: judgment: the tool already ran on every file, and the lens units are the coverage that only the review gives | One pool with the M-016 D-07 overflow; no verifiers for imports |
| D-04 | Dedup by fingerprint only (M-016 D-05): a re-import or a repeat of one rule is a duplicate; a tool finding and a lens finding on one line both stay, each with its source | The user's pick: judgment: a merge by line hides a second bug on the same line | Merge on the same line; merge on the same line and CWE |
| D-05 | No parser for `deepsec export` JSON: it goes to the free-form normalizer, like every non-SARIF report | The user's pick: its export fields are undocumented (deepsec docs, read 2026-11-26, R-008), and a parser of an undocumented format breaks silently | A CLI parser on the data-layout field names |
| D-06 | SARIF severity: `security-severity` by GitHub's bands (above 9.0 Critical, 7.0-8.9 High, 4.0-6.9 Medium, else Low); with none, `level` error High, warning Medium (also the default), note and none Low | The user's pick: GitHub's bands (docs, 2026-11-26, R-008); judgment for `level`, which no tool maps: verifiers only lower a severity, so a low start would hide a real High | error Medium and warning Low; every result Medium |
| D-07 | A SARIF result with a `suppressions` entry is a finding with the result `listed: suppressed in source`: no verifier, no remediation group | The user's pick: judgment: in an AI-built app a suppression may be the model silencing a rule, and a listed line costs no agent | Skip and count; import as a normal finding |

## Amendments

- D-09: the two AC-05 tests count the 3 units of the scope's own area (`.#security`, `.#correctness`, `.#contract`) that the root `.gitignore` of their test repo makes (M-016 `## Units`), in the proposed budget line, the `deferred:` list, and the `## Coverage` list; the ACs do not change (the user's pick, 2026-11-27, gate 3).
