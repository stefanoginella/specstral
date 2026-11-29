---
id: M-023
---

## Checklist

- [x] T-01: the contracts: `architecture/workspace-flow.md`, `architecture/workspace.md`, and the `testing.md` risk row of the client git config
- [ ] T-02: the client config refusals of AC-01 to AC-03, with the rebuilt bundle
- [ ] T-03: the D-28 skip condition of AC-04, with the rebuilt bundle; the m019-blockers folder deleted
- [ ] T-04: the `- Workspace:` line of AC-05 in `references/start.md` and each agent file, with its hub-map entry
- [ ] T-05: the eval git tool push of AC-06, and the write graders of AC-07
- [ ] T-06: the evals of D-03 under the $55 cap, each run under 1.00 triaged in `report-evals.md`
- [ ] T-07: M-019's record: the 9 blocker lines leave `## Blockers`, and each `## Findings` row result becomes `fixed in <commit>`
- [ ] review
- [ ] verify

## AC tests

- 3f55176: npm test → 13 failing: `set building` does not refuse the cookie keys, legacy remote files, or unsafe `<owner>/<repo>` and `origin/HEAD` names (AC-01 to AC-03, 7 tests); `check` gives only the D-28 skip warning for a root-only unit (AC-04, 2); the `- Workspace:` line names no ref reads (AC-05); the rewritten push fails on the `git-receive-pack` stub (AC-06); the write graders match `merge-base` and heredoc text and miss `eval "$G …"` (AC-07, 2)
