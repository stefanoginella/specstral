# M-015 report.md: ## Checklist, the review rounds and the task detail

## Review rounds

- Review: 1 round, 9 lenses: spec/intent, correctness, security, simplicity, test quality, performance, data/API contract, agent instructions, documentation quality; 5 more reviewers for the files their lens had not read (security, correctness, spec/intent, test quality, simplicity); 64 verifiers: 6 panels of 3 and 46 single; skipped: UI/a11y: no UI.
- Gate 3: D-24 (a new AC-test commit 2ecadbb) and D-25 in round 1; D-26 (ce3ab4a) and D-29 (30dbb1d), grader fixes.
- Fix rounds: 4 (the third and fourth by the user's request, D-27, D-28), with a `combined` re-review each (no security re-review: no sensitive path in a fix diff); the third with 4 verifiers, the fourth with no new finding.
- Findings: 68 (F-01 to F-68), each with its result in `report.md` `## Findings`: fixed, rejected by a verifier or the record (F-24, F-49, F-54), the Low rows and F-16, F-22, F-50 listed, F-59 and F-60 accepted by the user.

## Task detail

- T-01: the contract in the new area file `architecture/adhoc-review.md` (D-18), with pointers from `architecture.md`, `review.md`, `cli.md` (the `target` row, verbs 6), `workspace.md` (`## CLI`, `## Agents`), `secrets.md` (the D-13 exception), `commands.md` (the list, the flow, a `## review` pointer), and `project-files.md` (the tree note, the writer line); `eval-reach.md` needs no line: the hub rows live in `evals/reach-hubs.json` (T-04); `specstral check` 0 errors
