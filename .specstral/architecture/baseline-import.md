# Baseline findings import

`--import <file>` of a [baseline review](baseline-review.md) (M-018): the output of a static tool (SARIF 2.1.0) or a report with no SARIF, imported into the run. Each imported finding enters unverified with a source tag and goes through the quote check, the fingerprint dedup, the verifiers, the report, and the fix routes of a lens finding ([findings](baseline-findings.md)); an import never marks a coverage unit covered. Tool formats: [R-008](../research/R-008-import-tool-formats.md).

## Step

`specstral baseline import [<path>] --file <report> [--input <return>]`, on a state of the scope (after `scan`; before or after `units`), repeatable, also on a resume (M-018 D-02). The CLI reads the file in place and keeps only the normalized findings in `state.json`: no quote, snippet, or line of the code.

- The file (D-02): a regular file outside the project, or in it and ignored by git (the client repo's git for a file under the workspace path). Refused, exit 1, no state change: a file that git tracks or does not ignore (`Next:` move it out of the project or into `.specstral/.local/`), a missing file or one that is no regular file, and a free-form report over 200,000 chars (the unit size, M-015 D-09).
- SARIF 2.1.0: `JSON.parse` of the file (a leading UTF-8 byte order mark dropped), `version` `2.1.0` and a `runs` list; any other text is free-form (D-05), SARIF of another version too.
- Output, one fact per line: `finding: <F-##> <location> <bug class>` per new finding, `rejected: quote not found: <file:line>` (or `<file>` for a result with no line), `redacted: <F-##>`, and the counts `skipped: <n> outside the scope`, `skipped: <n> duplicates`, `skipped: <n> with no location`, `skipped: <n> not open`, each only when not 0.

## SARIF results

Per result of each run (M-018 Scope):

- Not open: `kind` `pass`, `notApplicable`, or `informational`, or `baselineState` `absent`: counted, no finding.
- Location: `locations[0].physicalLocation.artifactLocation.uri`: a relative URI from the repo root of the scope (the client repo in workspace mode; `uriBaseId` and `originalUriBaseIds` are not read), percent-decoded, or an absolute `file://` URI under that root. A URI outside the repo, of another scheme, or on a file outside the scope path: `outside the scope`; so is a file of the scope that the scan left out (ignored, binary, a symlink, `.specstral/`). No URI: `with no location`.
- Quote check, then the fingerprint of M-016 D-05: the file must be a file of the scan; a missing one is rejected. With `region.startLine`: a line past the end is rejected; with `region.snippet.text`, its first non-empty line, trimmed, must be on the line or within 5 lines of it (the line that holds it is the flagged line), else rejected; with no snippet, the line as it is now is the flagged line. With a snippet and no line: the first line that holds it. With neither: a finding on the whole file, its fingerprint line `whole file`. A result on a secret file: a finding on the file by name, never a read (M-016 D-29). The snippet is never printed or stored.
- Fields: bug class `ruleId` (else the rule's ID); source the run's `tool.driver.name`; lens `import: <source>`; confidence `low` (a tool's pattern); `pre-existing: no`; description the message text (else the rule's message string or short description) with each line of the snippet, the flagged line, and each token of 8 or more chars of either (split at spaces, quotes, brackets, and `=:;,`) cut out wherever it stands, then each token of the message whose core of 8 or more chars (without trailing dots or stars: a cut-off secret) either holds, then redacted (M-016 D-30), one line of at most 500 chars; no rationale, no fix.
- Rule: by the result's rule reference (an index into the driver's rules, or into `tool.extensions[<toolComponent.index>]`), else by its ID in the driver and the extensions.
- Severity (D-06): `security-severity` of the result's or the rule's `properties`, above 9.0 Critical, 7.0 to 8.9 High, 4.0 to 6.9 Medium, else Low; with none, the result's `level`, else the rule's `defaultConfiguration.level`, else `warning`: `error` High, `warning` Medium, `note` and `none` Low.
- Suppressed (D-07): a `suppressions` entry whose `status` is not `rejected`: the result `listed: suppressed in source`, no verifier, no remediation group.

## Free-form reports

Any other file (D-01, D-05), at most 200,000 chars:

- `import --file <report>` with no `--input` prints `spawn: import <source>` and `  file: <path>` (from the project root, or absolute outside it) and changes no state. The source tag is the file name without its extension.
- The session spawns 1 `reviewer` (role `strict`) with the import request of `agents/reviewer.md`, before the budget question and outside the budget, like the recon and the critic.
- `import --file <report> --input <return>`: the return after optional `rotate:` lines, in the reviewer block format; its blocks go through the quote check of `record` (a location quote and each rationale quote), and each new finding gets the lens `import: <source>`. Its `Files not read:` list adds no unit, and no unit state changes. A block on a file that the scan left out and that exists is `outside the scope`, as for a SARIF result. A return with no shape prints `return: no shape` and adds nothing.
- No `rotate` line comes from the import step itself (M-018 Out of scope); a normalizer that sees a credential value reports it by the secret rule, as a lens does, and its `rotate:` lines go first in the `--input` file.

## Budget and verifiers

- `units` prints `imported: <source> <severity> <n> (verifiers <m>)` per source (in import order) and severity, and leaves the imported findings out of the `due:` lines. Without `--budget`, the proposed budget gets the imported verifiers as a part of their own: `budget: <n> (lens <a>, verifiers <v>, imported <i>)` (D-03). With `--budget <n>`, no imported part: they draw from the reserve.
- `next` hands out an imported finding's verifiers only when no lens unit is `pending` and no lens finding's verifier is out, from the reserve left (the verifiers, the imported part, and the lens agents moved to the verifiers, less the verifiers spent and out), never from a spare lens agent; the overflow rule counts only the lens findings' verifiers, so an import never moves a lens unit to `deferred`. An imported finding with no verifier left: `listed: not verified (budget)`; a resume can verify it.
- The verifier brief of an imported finding: its stored fields and location, no quote, as for a finding of an earlier session (M-016 D-28).
