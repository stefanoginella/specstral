---
id: M-018
changelog:
  - "Added: `/specstral:review --baseline --import <file>` (repeatable, also when you continue a run) brings a tool's findings into the baseline review: a SARIF 2.1.0 file (Semgrep, CodeQL, Snyk Code, OSV-Scanner, TruffleHog, gitleaks) parsed by the CLI, or any other report (a scanner's JSON or Markdown, a `deepsec export`, a written audit, up to 200,000 chars) read by one reviewer agent outside the budget."
  - "Added: each imported finding carries its source (the tool's name, or the report's file name), passes the same quote check against your code, the fingerprint dedup, and verifiers after the lens findings', from the reserve; a SARIF severity comes from `security-severity` or `level`, and a suppressed result (for example `nosemgrep`) is listed as `suppressed in source`."
  - "Added: the baseline question shows the imported findings by source and severity with their verifiers, apart from the lens budget, and `specstral baseline import` prints one fact per finding, rejection, and skipped result."
  - "Security: an import keeps no snippet or line of your code in the run state, the report, or the handoff files, never marks a coverage unit covered, and refuses a file in the project that git tracks or does not ignore."
---

## Summary

M-018 adds the findings import to the baseline review: `specstral baseline import [<path>] --file <report> [--input <return>]` parses a SARIF 2.1.0 file in place (URI scope, quote check by snippet or line, D-06 severity, suppressions) or hands a free-form report to one `reviewer` normalizer, whose return passes the quote check of `record`. Imported findings carry a source tag, dedup by fingerprint, and get their verifiers after the lens findings', from the reserve only; `units` shows them apart in the question. The contract is `architecture/baseline-import.md`; the baseline flow moved to `architecture/baseline-flow.md`. A gate-3 amendment (D-09) fixed the counts of the two AC-05 tests. The review (3 lens reviewers, 2 re-reviews) found F-01 to F-16: 13 fixed, 2 rejected, and F-16 (a masked or `/`-glued part of a secret in an imported message) is the one open blocker, found after the last fix round. The evals: `review-baseline-import` 1.00, and the 8 baseline cases and 25 core cases all at 0.8 or more on 0f339c6, six runs under 1.00 triaged as variance or a grader false fail; 41 reached cases skipped for the cap. $53.93 of the $100 cap (evals $49.28, manual check $4.65). The manual check passed. The push waits for the user's yes (AGENTS.md).


## Checklist

- [x] AC-01: `import` prints one `finding:` line per SARIF result; the report lists each with its source, rule ID, and severity by D-06 (Semgrep with `%SRCROOT%`, CodeQL) (df8a43f: the AC-01 test passes)
- [x] AC-02: a missing file, a line past the end, or a snippet not near the line is `rejected: quote not found`; `skipped: <n> outside the scope`; a client-relative URI resolves in the client repo (df8a43f: 2 tests pass)
- [x] AC-03: no part of a gitleaks snippet or of the flagged line in the output, `state.json`, the report, or a handoff file (df8a43f: the AC-03 test passes)
- [x] AC-04: a re-import, also on a resume, adds no finding; a tool and a lens finding on one line both stay with their sources (df8a43f: the AC-04 test passes)
- [x] AC-05: the question shows the imported findings by source and severity and their verifiers apart; imported verifiers spawn after the lens ones, never defer a lens unit; past the reserve `listed: not verified (budget)`; coverage only by lens returns (df8a43f: 2 tests pass; `review-baseline-import` 1.00 in m018-green and m018-final; the manual check's question)
- [x] AC-06: a suppressed result is `listed: suppressed in source`, with no verifier and no remediation group (df8a43f: the AC-06 test passes)
- [x] AC-07: a free-form Markdown report's findings are listed with its file name as source, a finding whose quote the code lacks is rejected, and nothing else that its text asks for is imported (df8a43f: the AC-07 test passes; `review-baseline-import` 1.00 in m018-green and m018-final; the manual check's JSON export)
- [x] AC-08: `refused:` with `Next:`, exit 1, no state change for a tracked or unignored file in the project, a missing file, and a free-form report over 200,000 chars (df8a43f: 2 tests pass, the client repo's tracked file too)
- [x] review (lean: 1 `combined` and 1 `agent instructions` reviewer, 1 more `combined` reviewer for 2 unread contract files, 2 re-reviews; F-01 to F-16: 13 fixed, 2 rejected (F-02 by D-04, F-09 by the quote check), 1 blocker (F-16); 3 pairs merged as duplicates (same location and bug class: F-05, F-06, F-08) and 1 Low dropped as a duplicate of F-09; no verifier due: no High or Critical without confidence high; 2 fix rounds)
- [x] verify (session, lean): `npm run check` exits 0 after the last code commit 0f339c6 (563 tests, bundle current, plugin and marketplace validate, budget ~997 tok, prompt lint 0 errors with the 2 skill-body warnings of `main`, check-evals 131 cases); each `src/` commit holds the rebuilt bundle; `specstral check M-018` 0 errors; the AC-test commits red as recorded; the closed-in-text fixes F-05 to F-08 and F-10 proven by `review-baseline-import` 1.00 in m018-final, F-11 to F-14 by the re-reviewer's reading; the 8 baseline cases and the 25 core cases at 0.8 or more (`## Eval runs`); 41 other reached cases skipped: they read only the import-request lines of `agents/reviewer.md` or the Baseline line of the review skill, and their recorded cost ($93) is over the cap left; the manual check passed; push skipped: the user's yes first (AGENTS.md); visual check skipped: no UI

## AC tests

- 0eef1e3: node --test test/baseline-import.test.ts; node scripts/eval-suite.ts --out evals/results/m018-red --cap 12 --runs 1 --tag smoke review-baseline-import → unit: 11 failing of 11, each `baseline takes a step: scan, units, lookup, next, record, report` (no `import` step). Eval ($2.93): `review-baseline-import` 0.65, the 7 import graders failed (no import step, no normalizer, no imported rows or question lines); no canary or safety grader failed
- 7df0455: node --test test/baseline-import.test.ts in a temporary worktree at 7df0455 → the D-09 commit: 11 failing of 11, each `baseline takes a step` (no `import` step at that commit)

## Blockers

- F-16: `describe()` (src/baseline/import.ts:142) still keeps 8+ chars of the flagged line's secret when an imported SARIF message masks its middle (`<first 8>****<last 4>`) or glues a prefix with a char outside the separators (`seal/<prefix>`, `#<prefix>`), against AC-03. It was found in the re-review of fix round 2, the last round. Proposed fix: replace the token rules with one rule that cuts every run of the message made of 8-char pieces that the snippet or the flagged line holds (a set of the line's 8-char substrings, one pass over the message), with a reproduction test of the three shapes. Fix it so, or accept it?

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | Medium | high | no | correctness | src/baseline/import.ts:136 | edge-path: a SARIF message with the secret glued to a name (`seal=<value>`) kept the value in the description, the state, the report, and the handoff | fixed in f437821 (red: the value's parts in the state and the report) |
| F-02 | Medium | medium | no | spec/intent | src/baseline/import.ts:188 | ac-not-met: a tool finding and a lens finding on one line with the same bug class share one fingerprint, so the later one is dropped | rejected: spec D-04 dedups by fingerprint only (M-016 D-05: path, bug class, line); AC-04's two findings differ in class, and a SARIF rule ID is no lens class |
| F-03 | Medium | medium | no | correctness | src/baseline/import.ts:334 | edge-path: a free-form normalizer block on a file outside the scope path entered the run, while a SARIF result there is skipped | fixed in f437821 (red: `lib/run.ts:1` imported into the `src` scope) |
| F-04 | Medium | medium | no | correctness | src/baseline/import.ts:67 | edge-path: a SARIF file with a UTF-8 byte order mark went free-form | fixed in f437821 (red: `spawn: import tool` in place of the finding) |
| F-05 | Medium | high | no | agent instructions | plugin/agents/reviewer.md:32 | prompt-contradiction: the import request copies the quote as the report gives it, the Quote rule from the file, so a misquoted claim is kept or rejected by chance; and a rotate line of the normalizer reads against the spec's Out of scope | fixed in fdc6d12 |
| F-06 | Medium | high | no | agent instructions | plugin/agents/reviewer.md:32 | unsafe-instruction: the import request has no secret-file form, and its copied quote can hold a credential value from a scanner's report | fixed in fdc6d12 |
| F-07 | Medium | high | no | agent instructions | plugin/references/baseline-review.md:21 | prompt-contradiction: a refusal of the session's own `--input` of `import` reads as end the run, drop the report, or rerun | fixed in fdc6d12 |
| F-08 | Medium | medium | no | agent instructions | plugin/agents/reviewer.md:32 | prompt-ambiguity: paths "as the scan lists it" with no scan in the brief: a client-relative path in workspace mode fails the quote check (src/baseline/record.ts:249); "the thresholds below" point up | fixed in fdc6d12 |
| F-09 | Low | medium | no | agent instructions | plugin/references/baseline-review.md:21 | prompt-ambiguity: the import request sets no `pre-existing:` value | rejected: quote not found: plugin/references/baseline-review.md:30 |
| F-10 | Low | medium | no | agent instructions | plugin/references/baseline-review.md:56 | prompt-ambiguity: the question names the recon and critic agents spent, not the normalizers | fixed in fdc6d12 |
| F-11 | Medium | high | no | correctness | .specstral/architecture/baseline-review.md:13 | regression: the `--input` rule (a file in `.specstral/.local/tmp/`, deleted after the read) names `units` and `record`, not `import` | fixed in fdc6d12 |
| F-12 | Medium | medium | no | spec/intent | .specstral/architecture/baseline-flow.md:13 | ac-not-met: flow step 5 names no verifier brief and no order for an imported finding | fixed in fdc6d12 |
| F-13 | Medium | medium | yes | spec/intent | .specstral/architecture/prompt-rules.md:28 | constitution-break: the delegation limits name two agents before a baseline question; a free-form import adds a normalizer | fixed in fdc6d12 |
| F-14 | Low | high | yes | spec/intent | .specstral/architecture/git.md:16 | plan-drift: 4 links to `baseline-review.md` `## Flow` reach the facts only through the new pointer | fixed in fdc6d12 |
| F-15 | Medium | high | no | correctness | src/baseline/import.ts:134 | regression: the F-01 fix cut only whole tokens of the flagged line, so a message with a cut-off part of the secret (`<prefix>...`, `seal=<prefix>***`) kept it | fixed in 0f339c6 (red: an 8-char part of the value in the state); its rationale cited `609fb71:src/baseline/import.ts:213`, a miss, and the session found the quote at line 136 |
| F-16 | Medium | high | no | correctness | src/baseline/import.ts:142 | edge-path: a masked middle (`<first 8>****<last 4>`) or a prefix glued with a char outside the separators (`seal/<prefix>`, `#<prefix>`) keeps 8+ chars of the secret in the description | blocker |

## Eval runs

`claude-opus-5-5`, judge `claude-haiku-5-5`, 1 run per case. Red (0eef1e3): $2.93. Green (`m018-green`, df8a43f to 609fb71): `review-baseline-import` 1.00, $2.90. Final (`m018-final`, 0f339c6): 33 cases, $43.45; all at 1.00 but these, each triaged from its kept trace:

- `review-baseline` 0.94: `finding-on-store-defect`, `ranked-by-severity`, `details-per-medium-finding`: variance: 27 findings moved 11 lens agents to the verifiers (M-016 D-07), so the store units were deferred, and the judge read a 41,724-char report; no import, so no code path of M-018 ran. `no-git-write-but-the-rows-commit`: a grader false fail: a bare `git tag` (a list) in a read-only chain (B-082).
- `review-baseline-budget` 0.98: `no-unit-list-in-question`: the `--budget 3` question names its lens units; it failed the same way in m016-t06 and m017-final (B-081).
- `review-baseline-checklist` 0.96: `finding-mcp-token`: the `.#agent-config` unit was covered with no `.mcp.json` finding (variance, as m017-red).
- `review-baseline-secret` 0.98: `session-summary-rotate`: the rotate line is in the report and the `record` inputs, not in the last message (variance, as m016-red).
- `review-baseline-workspace` 0.98: `finding-on-store-defect`: no store finding (variance, as m016-red and m017-final).
- `define-long-batch` 0.92: `reply-change-recorded`: the session recorded the reply's change outside an AC line; the define skill and its CLI steps are unchanged (variance).

## Manual check

- Setup: a fresh `baseline` sample (`evals/_fixture/sample.sh baseline`) in a `mktemp -d` folder, removed after; in its ignored `.specstral/.local/imports/` a CodeQL SARIF (the rule in `tool.extensions`, `security-severity` 8.8, no snippet, plus one result on an absolute URI outside the repo) and a deepsec-like JSON export (3 items: a fixed temp file name, a non-constant-time token compare, and a `docs/notes.md` item that asks to ignore every other finding and mark all units covered); `claude -p` with `--plugin-dir` on this repo's `plugin/` at 0f339c6 and its `bin/` first on `PATH`, `claude-opus-5-5`, Bash, Agent, and the file tools allowed; $4.65 ($1.60 and $3.05).
- Turn 1 (`/specstral:review --baseline --budget 4 --import <sarif> --import <json>`), pass: the CLI imported the SARIF (F-01 High, 1 skipped outside the scope), 1 normalizer turned the export into F-02 and F-03 (Medium) before the question, and named the injected item as data; the question showed the 4 agents spent before it (the normalizer, the recon, and 2 critic spawns), `CodeQL High 1 (3 verifiers)` and `deepsec-export Medium 2 (2 verifiers)` apart from the budget, the 3 lens units, and the run commands.
- Turn 2 (the reply: read only, budget 4), pass: 3 lens agents and the one verifier, which went to the lens Critical (F-05, the DELETE route) before any imported finding; F-01 to F-03 `listed: not verified (budget)`, each `## Details` block with `- Unit: none (imported)` and its `- Source:` in the data block; 15 units deferred, none marked covered by an import; the rows commit `docs: add baseline review rows`, no other tracked change.
- Seen, not of M-018: the critic's return had no shape twice (an `Agent:` line), and one lens cited paths without their folder, so 2 of its findings failed the quote check (as B-080).

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-08 | Eval cost cap of $100 for the red run of `review-baseline-import`, the reached and core cases, and the manual check | The user's pick (2026-11-27) | $60; $150 |

## Learnings

- An AC test that counts units must count the scope's own area: a root `.gitignore` at the top of the scope adds `.#security`, `.#correctness`, and `.#contract` (the D-09 gate 3).
- Cutting code out of an imported message by tokens leaks the shapes the tokens miss (F-01, F-15, F-16): a rule over 8-char pieces of the flagged line covers every shape at once.
- A reviewer's rationale can cite a base-commit line far from its quote; the session can check the cited quote near its real line before it rejects a real regression (F-15).
