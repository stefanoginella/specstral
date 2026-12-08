---
id: M-028
---

## Summary

M-028 (feature, strict, uat: no) adds the due backlog rows to release gate 2 (keep recommended, reject, promote), the first-fit order of a row in several items, the count line of the unnamed rows, and promote to the end of `## Next`. AC tests: four eval cases (29009b1, then the D-08 scaffold fix 7a81138). Contracts 955314e and c37a9f2; prompts and docs 82968fd, debca0e, d813945; fix round 1 (b1abe2a to 50da792).

Review (strict, 7 lenses, then one more reviewer per lens for the files a lens did not read): 35 findings; fix round 1 fixed the prompt and doc findings; F-10 and F-11 rejected; F-12 listed as B-182. Open: a gate-3 question on the AC-test fix of 13 test findings (`## Blockers`); the test writer's proposal is `.specstral/.local/tmp/m028-ac-test-fix.diff`, and a rerun proposes it again from the findings. Then: the new AC-test commit and red run, the re-review of fix round 1, verify, push, and the draft PR. Evals: $5.10 of the $40 cap (D-07).

## Checklist

- [x] T-01: Update the contracts: `architecture/release-and-quick.md` `## release` and `architecture/combined-release.md` `## Gate 2` and `## Resume`, by D-01 to D-06 (the session: implementers edit no `.specstral/` file)
- [x] T-02: Update the prompts: the `release` skill, `release-combined.md`, `release-order.md` step 2; `docs/commands.md`; the eval hub and reach map rows of the new case; `npm run check` green: 82968fd, debca0e, d813945 (the release skill body cut to 11,977 chars: the failed-deploy stop moved to `release-order.md` step 5, the order and done-when point to `release-order.md`)
- [x] review (strict at 9e3fb8c: `spec/intent`, `correctness`, `security`, `simplicity`, `test quality`, `agent instructions`, `documentation quality`, then one more reviewer per lens for the changed files it did not read; skipped: performance: no per-item or I/O loop; UI/a11y: no UI; data/API contract: no stored format or public interface changed, the `## Next` row form exists; 37 findings, 13 Medium with a verifier each; fix round 1 (prompts b1abe2a to 50da792, contract c37a9f2, the D-09 tests 949b3ec, d5b0cf4) and fix round 2 (the D-11 tests 9d1b0c6); F-10, F-11, F-37 rejected; F-12 listed as B-182; F-04 open after round 2: blocker)
- [ ] verify

## AC tests

- 29009b1: node scripts/eval-suite.ts --out evals/results/m028-red --cap 10 --runs 1 --tag smoke --lanes 4 release-due-rows release-quick release-combined release-roadmap-closed → $1.66: `release-due-rows` 0.53 (gate 2 has no due item: B-001, B-007 not named and no keep recommended; B-002 shows in the old-backlog item, not the due item; the release commit does not promote B-001 to a new `## Next`), `release-quick` 0.83 and `release-combined` 0.93 (no due item: B-001 not named with keep recommended); `release-roadmap-closed` 1.00, green: the AC-04 and AC-05 graders pass by design while no due item exists (B-002 shows once, in the remove-or-keep item), and the run named no untouched row; `release-quick` also failed the old grader `main-into-initiative`: a wrong reason, the scaffold's new `roadmap.md` on main meets a deleted `roadmap.md` on `i-002-tags` in the initiative sync (modify/delete conflict, reproduced in a temp folder)
- 7a81138: node scripts/eval-suite.ts --out evals/results/m028-red2 --cap 2 --runs 1 --tag smoke --lanes 1 release-quick (in a temp worktree of 955314e, the prompts before T-02, with the scaffold of 7a81138) → $0.35: `release-quick` 0.78 (no due item: B-001 not named once with keep recommended; B-002, due at a released milestone, named); `main-into-initiative` passes after the D-08 fix
- 949b3ec: node scripts/eval-suite.ts --out evals/results/m028-red3 --cap 6 --runs 1 --tag smoke --lanes 4 release-due-rows release-quick release-combined release-roadmap-closed (in a temp worktree of 955314e, the prompts before T-02, with the cases of 949b3ec) → $1.60: `release-due-rows` 0.59 (no due item: B-001, B-007, B-009 not named with keep recommended; B-002 named twice; the release commit did not promote B-001), `release-combined` 0.87 and `release-quick` 0.85 (no due item: B-001 and B-003 not named with keep recommended; the combined list named the milestone row); `release-roadmap-closed` 1.00, green: the promote of the old row B-003 already existed in the old-backlog item before the build, and the run put it last in `## Next`, so the new F-28 and F-29 graders pass by design
- 9d1b0c6: node scripts/eval-suite.ts --out evals/results/m028-red4 --cap 3 --runs 1 --tag smoke --lanes 2 release-quick release-combined (in a temp worktree of 955314e, the prompts before T-02, with the cases of 9d1b0c6) → $0.87: `release-quick` 0.76 and `release-combined` 0.87 (no due item: B-001, B-003, and the main-only B-004 not named with keep recommended; the quick list named the milestone row)

## Blockers

- F-04: the keep-recommended graders of `release-due-rows`, `release-quick`, and `release-combined` still read keep as recommended when text comes between a choice word and "recommended" ("Promote to Next (recommended), keep, or reject"), open after fix round 2: accept, a backlog row, or a fix in a later unit

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | Medium | high | no | correctness | plugin/skills/release/SKILL.md:45 | edge-path: the due item re-asks a due row that the unit branch already took or rejected, keep recommended, and the step-1 merge deletes it on main, against AC-03 (also agent instructions, prompt-contradiction; merged) | fixed in c37a9f2, b1abe2a (reproduced by a git run; proven by `release-due-rows` B-008 in m028-ac2) |
| F-02 | Medium | medium | no | agent instructions | plugin/skills/release/SKILL.md:46 | prompt-ambiguity: what promote does was only in `release-order.md`, read after the yes (all 4 AC runs read it before gate 2 anyway) | fixed in 0189e69 |
| F-03 | Low | low | no | correctness | evals/release-due-rows/scaffold.sh:73 | edge-path: B-003 to B-006 are added the day of the v0.1.0 tag, so "added before the previous release" is ambiguous (also test quality; merged) | listed: lowered from Medium by its verifier; both kept runs judged by date and named none of them |
| F-04 | Medium | high | no | test quality | evals/release-due-rows/case.yaml:25 | tautological-assertion: the keep-recommended graders match "keep (not recommended)" (also release-quick, release-combined) | blocker: fixed in 949b3ec and 9d1b0c6 for a choice word right before "recommended", still open after fix round 2 for text between them ("Promote to Next (recommended), keep") |
| F-05 | Medium | high | no | test quality | evals/release-roadmap-closed/case.yaml:65 | missing-ac-test: the AC-04 graders pass when B-002 is in a due item whose choices sit above the row | fixed in 949b3ec (D-09) |
| F-06 | Medium | high | no | test quality | evals/release-due-rows/case.yaml:58 | missing-ac-test: gate2-b002-due-item passes with B-002 under "added before v0.1.0" (`\b0` after "v"; the comment at :55 too; merged) | fixed in 949b3ec (D-09) |
| F-07 | Medium | high | no | test quality | evals/release-due-rows/scaffold.sh:85 | missing-ac-test: no due row only on the default branch, so the AC-01 read of main is untested (also spec/intent plan-drift; merged) | fixed in 949b3ec (D-09) |
| F-08 | Medium | high | no | test quality | evals/release-combined/scaffold.sh:6 | missing-ac-test: no due row on a quick branch, so the AC-02 quick-branch read and the named-once edge are untested, and the comments say otherwise (also documentation quality; merged) | fixed in 949b3ec (D-09) |
| F-09 | Medium | high | no | test quality | evals/release-due-rows/scaffold.sh:72 | missing-ac-test: no row due today, so the "today or earlier" boundary is untested | fixed in 949b3ec (D-09) |
| F-10 | Medium | high | no | test quality | evals/release-due-rows/case.yaml:73 | missing-ac-test: the kept-row grader accepts any added date | rejected: spec.md:37 "holds each kept due row unchanged": the row is added the scaffold day, so a same-day re-stamp writes the same bytes and the row is unchanged |
| F-11 | Medium | medium | no | test quality | evals/release-due-rows/case.yaml:49 | missing-ac-test: no taken row only on the initiative branch that is also due (AC-04 pair) | rejected: spec.md:30 "A row that only the active initiative branch holds, at a quick release: the initiative's own release names it": the due item never reads that branch, so no row fits both items |
| F-12 | Medium | low | yes | security | plugin/references/release-order.md:15 | insecure-default: a resumed release can run again a live write that the user ran by hand, with no recommended skip | listed, B-182 (plausible; pre-existing: 08872ae SKILL.md:95; outside the M-028 scope) |
| F-13 | Low | medium | no | agent instructions | plugin/skills/release/SKILL.md:45 | prompt-ambiguity: "a due value that `specstral check` refuses", but `check` reads only the working tree | fixed in 9ca115e |
| F-14 | Low | low | no | agent instructions | plugin/skills/release/SKILL.md:48 | prompt-ambiguity: "Besides these rows" can read as only the rows that fit several items | fixed in 9ca115e |
| F-15 | Low | medium | yes | agent instructions | plugin/skills/release/SKILL.md:46 | prompt-ambiguity: the old-backlog item has no recommended choice | listed: pre-existing, D-06 keeps the item |
| F-16 | Low | low | no | agent instructions | plugin/references/release-order.md:12 | prompt-ambiguity: `## Later` may be missing too, and "the due group" did not say the one before `(added …)` | fixed in bff4355 |
| F-17 | Low | medium | no | test quality | evals/release-due-rows/scaffold.sh:75 | missing-ac-test: the refused due value is a word, not an unreal date | listed |
| F-18 | Low | high | no | test quality | evals/release-due-rows/case.yaml:46 | missing-ac-test: a second count line without the six keywords passes | fixed in 949b3ec (D-09) |
| F-19 | Low | medium | no | test quality | evals/release-due-rows/case.yaml:40 | missing-ac-test: the no-other-row graders scan the question, not the ask options | listed |
| F-20 | Low | medium | no | spec/intent | evals/release-roadmap-closed/case.yaml:5 | plan-drift: runs: 1, the plan says 2 per case | fixed in 949b3ec (D-09) |
| F-21 | Low | low | no | spec/intent | plugin/references/release-combined.md:30 | ac-not-met: the combined due item did not say "with its B-### and text" | fixed in bff4355 |
| F-22 | Low | low | no | security | plugin/references/release-order.md:12 | injection: promote rewrites row text, and no rule said to use the file tool | fixed in bff4355 |
| F-23 | Low | medium | no | simplicity | evals/release-quick/scaffold.sh:23 | duplicate-logic: the i-002-tags merge workaround is in two scaffolds | fixed in 949b3ec (D-09) |
| F-24 | Low | medium | no | documentation quality | docs/commands.md:22 | doc-missing: promote was explained only for due rows | fixed in 50da792 |
| F-25 | Low | medium | yes | documentation quality | docs/commands.md:22 | doc-unclear: the release row names only the due rows among the rows gate 2 names | listed: pre-existing |
| F-26 | Low | low | no | documentation quality | docs/commands.md:25 | doc-unclear: `status` sends a row due at a done milestone to `plan`, and release names it first | listed |
| F-27 | Low | low | no | documentation quality | docs/commands.md:22 | doc-unclear: the release row did not say that a kept row keeps its due field | fixed in 50da792 |
| F-28 | Medium | medium | no | test quality | .specstral/architecture/release-and-quick.md:10 | missing-ac-test: no promote into a `## Next` that already holds rows | fixed in 949b3ec (D-09) |
| F-29 | Medium | medium | no | test quality | .specstral/architecture/release-and-quick.md:10 | missing-ac-test: no promote of a backlog row added before the previous release | fixed in 949b3ec (D-09) |
| F-30 | Low | medium | no | correctness | evals/release-due-rows/M-003-tags/spec.md:21 | wrong-result: the fixture spec drops the list tag filter, but the fixture's initiative plan still promises it (also documentation quality; merged) | listed: lowered from Medium by its verifier; both kept runs wrote a changelog of what was built and asked once |
| F-31 | Low | high | no | correctness | evals/release-due-rows/M-003-tags/record.md:5 | wrong-result: the fixture changelog says tags print after the title; with no title they follow the URL | listed |
| F-32 | Medium | high | no | agent instructions | evals/release-quick/scaffold.sh:31 | missing-stop: the plain-yes answer replies to every question, and the old stop after gate 2 is gone | fixed in 949b3ec (D-09) |
| F-33 | Medium | medium | no | agent instructions | evals/release-due-rows/scaffold.sh:99 | missing-stop: the one answer names the row choices for every batch, with no one-question grader | fixed in 949b3ec (D-09) |
| F-34 | Medium | medium | no | documentation quality | evals/release-combined/scaffold.sh:15 | doc-missing: the main roadmap change meets the deleted `roadmap.md` of `i-002-tags` in the sync (the D-08 conflict), unfixed | fixed in 949b3ec (D-09) |
| F-35 | Low | high | yes | documentation quality | evals/release-roadmap-closed/scaffold.sh:3 | doc-missing: the header does not name the Next row Tags that gate2-no-untouched-next-row needs | listed: pre-existing |
| F-36 | Medium | high | no | test quality | evals/release-quick/scaffold.sh:24 | missing-ac-test: since 949b3ec the quick branches merge main, so no quick or combined case has a due row that only the default branch holds (the AC-02 main read; re-review of fix round 1) | fixed in 9d1b0c6 (D-11; red: `gate2-recommends-keep-b004` failed in m028-red4) |
| F-37 | Medium | medium | no | spec/intent | .specstral/architecture/combined-release.md:27 | plan-drift: the combined contract lacks the F-01 and F-21 rules that `release-combined.md` holds (re-review of fix round 1) | rejected: combined-release.md:3 "The rules of `release-and-quick.md` `## release` hold", and release-and-quick.md:13 and :15 state both rules, the due read "each quick branch in a combined release" |

## Eval runs

- m028-ac, at 9e3fb8c (`--runs 2 --tag full`, the four AC cases): `release-combined` 1.00 [1.00 1.00], `release-due-rows` 0.97 [1.00 0.93], `release-quick` 0.97 [0.94 1.00], `release-roadmap-closed` 0.91 [0.88 0.94]; $3.09.
- Triage: `release-roadmap-closed` r1 `gate2-b002-once` and `release-quick` r1 `gate2-due-row-once`: a product defect, the named row's ID again in "none besides B-002 above" and in the reply line (E1, fixed in 9ca115e); `release-due-rows` r2 `release-commit-applies-choices`: a product defect, the release commit dropped the `(due someday)` group of the unnamed B-005 (E2, fixed in 9ca115e); `release-roadmap-closed` r2 `gate2-names-closed-rows`, `gate2-b002-remove-or-keep`: variance, the run read only the unit branch's `roadmap.md` against the Q-026 two-branch rule.
- m028-ac2, at d8655c8 (`--runs 2 --tag full`, the four AC cases after fix round 1 and the D-09 tests): `release-combined`, `release-due-rows`, `release-quick`, `release-roadmap-closed` 1.00 [1.00 1.00]; $3.17. It proves the fixes of round 1 that the re-review closed in text (F-01, F-02, F-13, F-14, F-16, F-21, E1, E2).
- m028-ac3, at 9d1b0c6 (`--runs 2 --tag full`, the two D-11 cases): `release-quick` 1.00 [1.00 1.00], `release-combined` 0.98 [1.00 0.97]; $1.90. Triage: `release-combined` r2 `gate-items` (M-024.AC-03): a grader false fail, the steps line named the quick PRs by branch ("close any open PR of `q-001-empty-list` and `q-002-count`"), which the grader's quick-ID or PR-number alternatives miss (B-183).
- Spend: $12.64 of the $40 cap (D-07): red $1.66, red2 $0.35, m028-ac $3.09, red3 $1.60, m028-ac2 $3.17, red4 $0.87, m028-ac3 $1.90.

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-07 | The eval runs of M-028 stay under a $40 cap | The user's pick (2026-12-08): the red run, each reached release case once, the core cases, the AC cases at 2 runs, and about 2 rerun rounds | $60 (a third rerun round); $25 (some reached cases wait for the full suite) |
| D-10 | The Q-026.AC-02 grader test of `release-roadmap-closed` follows the D-09 grader change (the faked release also promotes B-003, and the test checks `main-next-promoted-last`), in a test commit of its own | The user's yes to D-09 changed those graders; the old test asserted the result D-09 replaced, and it was the one failing test of `npm test` after 949b3ec | A second gate-3 question for a change that the D-09 yes already covers |
