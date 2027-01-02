---
id: {{id}}
# At close, add the changelog field: one "<Type>: <one line>" item per entry. Type is one of Added, Changed, Deprecated, Removed, Fixed, Security; a breaking entry starts its text with **Breaking:**. Remove this comment then. Example:
# changelog:
#   - "Added: `bookmarks add <url> [title]` saves a link."
---

<!-- Cap: 30,000 chars (≈ 375 lines). The record of one build: what was done, decided, found, and learned. Never drop facts to fit the cap, because a later session needs them: past the cap, move one section's detail to a linked report-<topic>.md (the close routine). -->

## Summary

<!-- Only when this file is over 6,000 chars: up to 2,000 chars on what was built, the open blockers, and what the next session needs. The next session reads only this section. Else remove the section. -->

## Checklist

<!-- One item per AC (lean) or per plan.md task (strict), plus review and verify. Close an item when its work is done and checked. Example: - [ ] AC-01: list prints the saved URL and title; strict: - [ ] T-01: add the bookmark store -->

## AC tests

<!-- One line per AC-test commit: the commit, the red-run command, and a short failure summary. Example: - 1a2b3c4: npm test → 2 failing: add and list are not implemented. Workspace mode only: also one map line per client AC test, the full AC ID, the client file with the workspace prefix, and the test name. Example: - M-001.AC-01: workspace/test/list.test.js: list prints the saved URL -->

## Client commits

<!-- Workspace mode only, else remove the section: one line per client commit of the unit, its full SHA and its subject, written after each client commit. Example: - 4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e: feat: add the bookmark list -->

## Blockers

<!-- Open blockers only: an unresolved finding (- F-##:), a pending gate-3 question (- Gate 3:), or an agent with no result in its return shape (- Agent: <agent> (<step>): …). A decided blocker moves to Findings or Decisions. Example: - Gate 3: AC-02 asks for a sorted list, but the data has no dates. Drop the sorting? -->

## Findings

<!-- Review findings, all severities, with the triage result. The text starts with the bug class. Example row: | F-01 | Medium | high | no | correctness | src/store.ts:42 | edge-path: an empty title is saved as "undefined" | fixed in 3c4d5e6 | -->

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|

## Decisions

<!-- Build-time decisions: each departure from a spec D-##, each major HOW choice that the user answered, and another one only with a real alternative, in the same D-## series as spec.md. One row each, up to ~400 chars. Example row: | D-02 | Write the data file atomically | A crash keeps the old file | Write in place: a crash corrupts it | -->

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|

## UAT log

<!-- Written by uat: one line per issue the user reports, "- <bug|change|routed|design>: <issue> → <result>". Result: "fixed in <commit> (red: <failure summary>)" (bug), "D-##, fixed in <commit>" (change), the new M-### or B-### (routed), or the commit (design). Until the real checks after its fix have passed: "open". A change that waits for the user: "open (waits: <the change>)"; after a no: "declined". A routed idea that an open row already holds: the B-### of that row. Last line on acceptance: "- accepted: <YYYY-MM-DD>". Example: - bug: list crashes on an empty data file → fixed in 4d5e6f7 (red: 1 failing: list exits 1 on an empty file) -->

## Not added

<!-- Only when a suggestion or problem got no backlog row, else remove the section: one line each, "- <suggestion>: <reason>". A review finding stays in Findings. Example: - A JSON option for list: no problem behind it -->

## Learnings

<!-- Up to 5. A learning that should become a project rule is a Rule: backlog row instead. Example: - node --test runs the .ts tests with no build step. -->
