---
id: {{id}}
title: {{title}}
type: {{type}}
rigor: {{rigor}}
status: {{status}}
---

<!-- Cap: 10,000 chars (≈ 125 lines). The whole quick: spec, route, and build record. Never drop facts to fit the cap, because a later session needs them: link to another file. -->

## Spec

<!-- The goal in one paragraph: what and why. -->

### Acceptance criteria

<!-- Up to 3, one line each. Example: - AC-01: The footer shows the current year, when any page loads. -->

### Open questions

<!-- One "- <question>" line each. Remove the section when no question is open. -->

### Amendments

<!-- Approved changes after approval. Each ends with its mark: (no question asked: <reason>; not taken: <options, or none>), or (the user said yes). Example: - D-02: AC-01 also covers the print view (no question asked: a missing case; not taken: none) -->

## Route

<!-- One line: quick, or "<failed rule> → <route>". -->

## Checklist

<!-- One item per AC, plus review and verify. Example: - [ ] AC-01 -->

## AC tests

<!-- One line per AC-test commit. Example: - 1a2b3c4: npm test → 1 failing: footer year missing. Workspace mode only: also one map line per client AC test. Example: - Q-001.AC-01: workspace/test/footer.test.js: footer shows the year -->

## Client commits

<!-- Workspace mode only, else remove the section: one line per client commit, its full SHA and its subject. Example: - 4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e: fix: show the current year -->

## Blockers

<!-- Open blockers only: - F-##:, - Gate 3:, or - Agent: <agent> (<step>): …. Example: - F-02: the fix changes the public API -->

## Findings

<!-- Review findings, all severities, with the triage result. -->

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|

## Decisions

<!-- Each major HOW choice that no project file answers, also one with only one sensible option; another decision only with a real alternative. -->

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|

## Not added

<!-- Only when a suggestion or problem got no backlog row, else remove the section: one line each, "- <suggestion>: <reason>". Example: - A dark footer: no problem behind it -->

## Learnings

<!-- Up to 5. Example: - The footer reads the year from the build time, not the request. -->
