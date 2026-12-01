---
id: M-020
title: baseline rerun
type: feature
rigor: lean
uat: no
status: done
spec_hash: 4ae7ac8eac6b6c750d4cf6945e5246cbc6c503f724c654ec8dd81bb4ad533112
ac_test_commits:
  - 96f44ba8014cc9d8e91424ba1c60844f6065441c 4ae7ac8eac6b
---

## Goal

The user who ran a baseline review of an app (I-004), then fixed findings or got new code, has two choices today: a resume, which runs only the units that did not run and never reads a changed file again (M-016 D-09), or a deleted run folder, which pays for the whole repo again and loses the finding IDs (M-016 D-13). A later `/specstral:review --baseline` on the same scope checks only the gaps and the changed code: the units that did not run, and the units with a changed, new, or removed file. It marks each earlier finding of those units fixed, open, or false positive, so the report shows what the fixes closed and what is new (I-004 D-10).

## Scope

- Change detection (I-004 D-10): each run stores the head commit and a sha-256 of each file of each unit in the local state. On a later run, a `covered` unit runs again when a file of it was edited, added, or removed since it was covered, uncommitted edits included. A secret file has no hash: it counts by its name only, added or removed (`architecture/secrets.md` `## Rule`: no read of a secret file).
- The start of a later run on a finished scope (D-01), and on a state of 0.6.0 (D-03).
- The units of a later run: the stored recon map and its unit IDs, a recon agent only for new folders (D-04), the `deferred` units first, then the changed units in risk order.
- Revalidation (B-056, D-02): each earlier finding of a unit that runs again, and each imported finding of a changed file, ends open, `fixed`, or `false positive`. A finding of a unit with no changed file keeps its result with no agent.
- The report of a later run with its `## Changes` section, the kept report of the run before (D-05), the handoff files, and the backlog rows (D-06).
- The user docs and the product contracts of the rerun.

## Out of scope

- A scheduled run (the milestone row).
- A mark by the user (an accepted risk, or a false positive by hand): the run sets each result.
- A checklist change: the currency check of R-005 and R-007 (one `researcher`, 2026-11-30, M-017 D-06) found no new defect class that a static review can see and no changed repo signal: no primary source dated 2026-11-26 to 2026-11-30; no release since 2026-11-26 of Vite, Angular, Astro, SvelteKit, or PocketBase (npm registry, queried 2026-11-30); OSV-Scanner v2.7.1 of 2026-11-09 and slopcheck 0.6.1 of 2026-04-02 are still the newest (GitHub releases, PyPI, queried 2026-11-30). Not read: the changelogs of Next.js 16.4.6, Nuxt 4.7.1, Expo 58.1.0, and Supabase CLI 3.4.0 (all 2026-11-27 to 2026-11-30), and the `npm audit` output of npm 12 (R-007 cites the v11 docs). So no new R file and no backlog row (B-079).

## Acceptance criteria

- AC-01: `specstral baseline scan` prints one `changed: <path>` line per file of the scope that was edited or removed since its units were covered, or added since then, an uncommitted edit too, and none for a file with the same content after a new commit or for a file of a unit that never ran; a secret file gets a line only when it was added or removed, and the state holds no hash of it; a finished scope with no such file is refused with the last head commit and a `Next:` line that names the folder to delete for a full new run, when a run covered its units and files changed after it, in the root and in the client repo.
- AC-02: `specstral baseline units` lists the earlier `deferred` units first, then each `covered` unit with an edited, added, or removed file, in risk order, under the unit IDs of the first run, and no unit whose files are all unchanged; it prints one `revalidate: <F-##> <methods>` line per earlier finding that gets verifiers (AC-03) and counts them in the proposed budget; a unit with no file left is `not run: no file left`, when one area has an edited file, a second area has a new file, a third area has a `deferred` unit, and a fourth area is unchanged.
- AC-03: Each earlier Medium, High, or Critical finding that is not `rejected`, of a unit that runs again (an imported finding: of a changed file), gets its verifiers (1 for a Medium, a panel of 3 for a High or Critical) and ends open with a `confirmed` or `plausible` result, `fixed`, or `false positive: <reason>`: it is closed by the one vote of a Medium or by 2 of 3 votes of a panel, as `false positive` only when every closing vote says so, else as `fixed`; a finding that takes no verifier (a Low one) stays `listed` while its flagged line is in the file, else it is `fixed: line gone, not verified`; each finding of a removed file is `fixed: file removed` with no agent; a finding with no verifier left in the budget keeps its result and is named as not revalidated, when a later run records the verifier votes of a unit with fixed, open, and wrong earlier findings.
- AC-04: The state and the report hold one finding with its earlier `F-##`, its new location, and its new fingerprint, when the verifiers find it open on an edited line and the lens of the same run reports that line; a lens finding with the fingerprint of a `fixed` finding makes that finding open again under its ID; a lens finding with the fingerprint of a `false positive` or `rejected` finding is dropped; a new finding gets the next `F-##` of the scope.
- AC-05: A later `/specstral:review --baseline` on the same scope asks one budget question before any lens or verifier spawn, with only the units to run (each `deferred`, or with its count of changed files), the earlier findings to revalidate with their verifiers, and the proposed budget; it runs no unit whose files are all unchanged, keeps the earlier findings with their IDs, and its report names the first and the new head commit; when a new folder is in no area of the stored map, 1 recon agent maps only the new folders before the question, and the other areas keep their unit IDs; in workspace mode the client repo's files, refs, and git config are the same after the run, when the first run finished or stopped with `deferred` units, and files changed after it (supersedes M-016.AC-05).
- AC-06: `report.md` of a later run holds a `## Changes` section (the head commit of the run before, and the IDs of the fixed, false positive, still open, new, and not revalidated findings), shows `fixed` and `false positive` in the Result column, counts them in `## Summary`, and leaves them out of `## Remediation`; a group with no open finding has no handoff file, and its earlier one is removed; the report of the run before stays in the run folder, unchanged, as `report-<YYYY-MM-DD>-<n>.md`, when a later run closes every finding of one routed group and one finding of a second group.
- AC-07: The `docs` commit of `roadmap.md` removes the row of each remediation group whose findings are all fixed or false positive, adds one row per new group, and changes no other line; the session summary names each removed row; a group with an open finding keeps its row, when `roadmap.md` still holds the rows of the first run.
- AC-08: `specstral baseline scan` on a state with no file hashes prints a `changed:` line for each file that differs from the last run's head commit, an uncommitted edit too, keeps the findings with their IDs, and stores the hashes, so that the next scan compares by hash, when the run folder comes from 0.6.0.

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | A later run starts with the same command: `/specstral:review --baseline` on a finished scope goes to the budget question with only the units to run; with no changed file it stops and names the folder to delete for a full new run (replaces M-016 D-13 for a scope with a changed file) | The user's pick (2026-12-01): judgment: the budget question already stops every spawn, and an unfinished run resumes the same way (M-016 D-09) | A `--rerun` flag; a question each time |
| D-02 | Revalidation by verifiers, as for a new finding: 1 per Medium, a panel of 3 per High or Critical, from the verifier budget and shown in the budget question; a Low finding goes by its fingerprint only (the flagged line gone: `fixed`, marked as not verified) | The user's pick (2026-12-01): judgment: the agent did not write the finding, and a wrong `fixed` on a Critical is the costly error (I-004 D-09) | 1 verifier per finding of any severity; the unit's lens with the earlier findings in its brief; the fingerprint only |
| D-03 | A state of 0.6.0, with no file hashes: the first later run takes as changed each file that differs from the last run's head commit, uncommitted edits included, through git, then stores the hashes | The user's pick (2026-12-01): judgment: it keeps the report and the finding IDs, and errs toward a rerun | Every covered unit changed once; refused, delete the folder |
| D-04 | A later run reuses the stored recon map, so unit IDs stay; when a new top-level folder is in no area of it, 1 recon agent (role `mechanical`) maps the new folders only, before the budget question and outside the budget, and its `area:` lines join the stored map; no critic | The user's pick (2026-12-01): judgment: new code is where a rerun finds most, and an area with no trust boundary runs last | No agent, an area with no boundary and no trigger; a full recon and critic on each later run |
| D-05 | The report before a rerun stays in the run folder as `report-<YYYY-MM-DD>-<n>.md`: the date it was written, and `<n>` the count of the kept reports of the scope, from 1; `report.md` is always the current one, with a `## Changes` section | The user's pick, with this file name (2026-12-01): the first report is the record of the app before the fixes, and it costs one local file | Rewrite only; `report-<n>.md` |
| D-06 | The review removes the backlog row of a remediation group whose findings are all fixed or false positive, in its `docs` commit of `roadmap.md`, and the summary names each removed row | The user's pick (2026-12-01): judgment: a row for done work misleads `plan`, and the row holds no detail | The summary names the row and the user removes it; nothing |
