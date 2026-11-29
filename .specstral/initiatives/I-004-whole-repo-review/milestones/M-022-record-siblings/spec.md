---
id: M-022
title: record siblings
type: feature
rigor: lean
uat: no
status: done
spec_hash: 000dd56ec366fdecc144b336e6999106d45aa1161223f8dbd8ce23cda6b75741
ac_test_commits:
  - 252f109ca83c650eb521226a24268d467aabd3c0 6ea5bc83b79e
  - b2ec3b6953bbd622ffec08f0b3a673a31266301b 50f9b121d194
  - 98cb2805896e5cf3484d820488c1b84a2c8009be 1d190547cdfd
  - f860c3e5f9525ee080c00a566b17b03df44535c2 000dd56ec366
---

## Goal

A milestone `report.md` that outgrows its 30,000-char soft cap moves the detail of one section to a sibling `report-<topic>.md` next to it, and `specstral check` keeps the links and the files matched and keeps the sibling the last resort, so a long record keeps every fact, a later session reads only the part it needs, and no record collects siblings while it still has room (I-004 D-19). Today this repo's eval triage and M-019's full findings live in files that no contract names (`eval-runs.md` in 5 layouts, `review-findings.md`); the migration puts them under the new rule.

## Scope

- Architecture first, then `plugin/`: the sibling rule for a milestone `report.md`, modeled on the area files. The moved section stays in short form with the link; `## Findings` keeps one short row per finding, since its table contract stays, and a result change updates both rows; the sibling's first line names its record and section, and its headings and table columns repeat that section.
- The last-resort rule (D-04): a sibling only when the record's next write would pass its cap; first the existing sibling of that section grows, then the largest section that may move moves; `## Summary`, `## Checklist`, `## Blockers`, `## AC tests`, and `## Client commits` never move; at most 2 siblings per record.
- The writers of `report.md` (build, uat, release) write its siblings, by the close routine: `references/close.md`, `references/writers.md`, `architecture/project-files.md` (tree, file jobs, writers), `architecture/file-contracts.md` (contracts, size caps), `architecture/cli.md` (the check rules), and a template `templates/report-sibling.md` (D-01). A glossary term for the record sibling.
- `specstral check` (D-03, D-04): an error for a link to a missing sibling; warnings for a sibling that its record does not link, a sibling over its cap, a left template comment or an empty section in a sibling, a sibling that is not needed, and a third sibling; the `Next:` of the record's cap warning names the sibling move.
- The `Q-###.md` cap rises from 8,000 to 10,000 chars, in the CLI caps table, `file-contracts.md`, and the `quick.md` template comment (D-02).
- One smoke eval case for the sibling rule (D-06).
- A `testing.md` repo rule: the eval triage that moves out of a record goes to `report-evals.md` with `## Red runs`, `## Runs`, `## Manual checks`, `## Spend`, in that order, each only with content.
- Migration (D-04, D-05): the `eval-runs.md` files of M-013 to M-016 and M-019 renamed to `report-evals.md` and reshaped to those sections, run groups as `###` subsections of `## Runs`; M-015 `## Review rounds` and `## Task detail` to `report-review.md`; M-017 `eval-runs.md` folded back into its `report.md`; M-019 `review-findings.md` renamed to `report-findings.md`; every link and path fixed (the `report.md` of M-013 to M-017 and M-019, M-019 `plan.md`, `roadmap.md` B-078), and each I-004 record kept under its cap.

## Out of scope

- A sibling of a quick record (D-02).
- Skill evals in the product contract.
- A split of `spec.md` or `plan.md`.
- A hard cap.
- A first-line check of a sibling, and a warning on unknown files in a milestone folder (D-03).

## Acceptance criteria

- AC-01: `specstral check` exits with code 1 and prints an error that names the record, its line, and the missing file, when a milestone `report.md` links a `report-<topic>.md` that its folder does not hold.
- AC-02: `specstral check` prints a warning that `report.md` does not link the sibling, when a milestone folder holds a `report-<topic>.md` that its `report.md` links only in a code span, in a comment, or not at all.
- AC-03: `specstral check` prints a warning for a sibling over 30,000 chars, for a template comment left in a sibling, and for an empty section in a sibling, when a linked sibling has them.
- AC-04: `specstral check` prints a warning that the sibling is not needed, when a `report.md` and its siblings together hold at most 30,000 chars, and a warning on the third sibling, when a `report.md` links three siblings.
- AC-05: The cap warning of `specstral check` names in its `Next:` line the move of one section's detail to a linked `report-<topic>.md`, when a milestone `report.md` is over 30,000 chars.
- AC-06: `specstral check` prints no cap warning for a `Q-###.md` of 9,500 chars and a cap warning for one of 10,500 chars, and a new quick file shows `Cap: 10,000 chars` in its top comment.
- AC-07: A session links one new `report-<topic>.md` from the section that it moved, keeps that section's short form in `report.md`, and leaves `specstral check` with no sibling or cap warning, when its close write would take a `report.md` near its cap over 30,000 chars, in a smoke eval case.
- AC-08: Each I-004 milestone folder holds no `eval-runs.md` or `review-findings.md`; the folders of M-013 to M-016 and M-019 hold `report-evals.md` with only `## Red runs`, `## Runs`, `## Manual checks`, and `## Spend` in that order; M-015 holds `report-review.md`, M-019 `report-findings.md`, and M-017 no sibling; no link or file path in `.specstral/` names an `eval-runs.md` or `review-findings.md`, except the I-004 `plan.md` D-19 row and this spec; and `specstral check` prints no sibling or cap warning for an I-004 record, after the migration.

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | A template `plugin/templates/report-sibling.md`: the cap comment and the first line that names the record and section | The user's pick: the close routine creates area files from `templates/architecture-area.md`, and the template-comment check covers it the same way | Rule lines in `file-contracts.md` and `close.md` only |
| D-02 | Siblings for a milestone `report.md` only; the `Q-###.md` cap rises from 8,000 to 10,000 chars | The user's pick: a quick record needs more room, not a sibling | `quick/Q-###-<slug>.report-<topic>.md`; a folder per quick |
| D-03 | `specstral check` also warns on a sibling over its 30,000-char cap, on its left template comments and empty sections, and the record's cap warning names the sibling move in its `Next:` | The user's pick: a sibling cannot grow without limit, and the session sees the rule where it hits the cap | A first-line check; a warning on unknown files in a milestone folder |
| D-04 | A sibling is the last resort: only when the record's next write would pass its cap; first the existing sibling of that section grows, then the largest section that may move moves; `## Summary`, `## Checklist`, `## Blockers`, `## AC tests`, and `## Client commits` never move; `check` warns when the record and its siblings fit under 30,000 chars together, and on a third sibling of one record. M-017's eval runs fold back into its `report.md` | The user's pick: a prompt rule alone can be skipped, so `check` enforces it; a record over 90,000 chars is a milestone too big, a `plan` matter | The close rule and the "not needed" warning only; the close rule and the 2-sibling limit only |
| D-05 | Migration: the run groups (T-05 runs, fix-round runs, Final runs, T-09 run, M-014 `## Probes`) become `###` subsections of `## Runs`; M-015 `## Review rounds` and `## Task detail` move to a second sibling `report-review.md` | The user's pick: one topic per sibling, and M-015 `report.md` (29,972 chars) has no room for them | Extra sections at the end of M-015 `report-evals.md` |
| D-06 | One smoke eval case for the sibling rule: a fixture `report.md` near its cap, and a session whose close write passes it | The user's pick: the `testing.md` `## Rules` smoke-suite rule; about $1-3 a run (M-019 averaged $1.33 a case) | No new case, the CLI tests only |

## Amendments

- D-07: The AC-04 test fix (user's yes, 2026-11-29): the 252f109 test expected no `sibling-needed` warning at 30,000 chars together; AC-04 warns at "at most 30,000", so the test warns at 30,000 and passes at 30,001.
- D-08: The `build-sibling` grader fix (user's yes, 2026-11-29): `detail-moved` matches the log line form of the scaffold (`run 001 (10:01): `), and `detail-in-sibling` goes: a move by a script shows no log line in the trace, and `no-sibling-or-cap-warning-at-the-end` fails on a `sibling-needed` warning when the log is dropped.
- D-09: The F-07 grader fix (user's yes, 2026-11-29): `no-sibling-or-cap-warning-at-the-end` skips a warning only when a later Bash call runs `specstral check`, not when later text names it; a partial drop that keeps the total over 30,000 chars stays out of the graders (D-08).
