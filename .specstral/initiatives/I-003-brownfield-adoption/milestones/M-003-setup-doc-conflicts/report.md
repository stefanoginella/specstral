---
id: M-003
---

## Checklist

- [ ] AC-01: batch 2 lists each copied line with "delete" and the file that holds the rule, and no other line
- [ ] AC-02: batch 2 lists each conflicting line with delete, move, or keep; only delete or keep for a block conflict
- [ ] AC-03: "Apply" removes the lines and moves the texts; "Keep" changes nothing
- [ ] AC-04: untracked, ignored, or dirty checked files stay unchanged and the summary names them
- [ ] AC-05: `config.yaml` has the role and effort comments and keeps each value
- [ ] review
- [ ] verify

## AC tests

- 7731ca0: `node scripts/eval-suite.ts --out evals/results/m003 --cap 15 --runs 1 --lanes 4 --tag smoke <the 4 cases>` → 4 cases red ($1.92): no line is listed in batch 2 (lists-copies, lists-conflicts, lists-copy, lists-lines), copied lines stay, `src/AGENTS.md` deleted as an old doc, and no role or effort comments in `config.yaml`
