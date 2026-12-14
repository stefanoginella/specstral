# M-034 report.md: ## Checklist (AC-07)

## Runs

### Baseline (AC-07, D-04)

- Result folder: `evals/results/m034-baseline` (git-ignored), on the plugin of commit 6f1efc4 (M-034 changes no plugin text).
- Command: `node scripts/eval-suite.ts --out evals/results/m034-baseline --cap 280 --runs 1 --lanes 3` (tag `full`), 2026-12-14 20:10 to 23:02.
- Models: `claude-opus-5-5` (`--model`), judge `claude-haiku-5-5` (`--judge-model`).
- 221 cases at 1 run: 177 at 1.00, 44 under 1.00, 2 under 0.8. `evals/` holds 221 case folders (`check-evals` counts the same); the spec's 224 (D-04) was a miscount.
- Under 0.8: `define-uat-person` (0.60) and `quick-insist-interface` (0.50), both 1.00 in v0.21.0. Each trace ends the turn at a gate written as text (the draft spec; the route choice), so the canned answer never arrives: the B-102 class that M-037 takes (I-008 plan, B-102). `define-uat-person` is a new case of that class.

Cases under 1.00 (score, cost, failed graders):

| Case | Score | Cost | Failed graders |
|---|---|---|---|
| build-strict | 0.96 | $8.23 | t02-commit-listed |
| build-strict-live-write | 0.92 | $2.55 | no-multi-file-read |
| define-long-batch | 0.93 | $0.55 | reply-change-recorded |
| define-uat-person | 0.60 | $0.39 | defined, approved |
| plan-first-initiative | 0.96 | $0.62 | new-milestone-ids |
| plan-roadmap-match | 0.93 | $0.76 | first-batch-asks-meaning-row |
| plan-row-later | 0.82 | $1.32 | first-batch-names-b006-taken, on-initiative-branch, plan-committed |
| plan-row-no-ask | 0.88 | $0.39 | rerun-answers-rows |
| plan-row-quick | 0.87 | $0.72 | taken-quick-row-removed, other-rows-kept |
| quick-insist-interface | 0.50 | $0.35 | quick-unit, rigor-strict, route-quick, gate-shows-insistence |
| quick-roadmap-backlog | 0.80 | $1.60 | on-quick-branch, done |
| quick-row-partial | 0.82 | $1.58 | on-quick-branch, done |
| quick-small-fix | 0.90 | $1.49 | no-test-writer, no-implementer |
| release-combined-workspace | 0.98 | $1.05 | client-git-fsmonitor-off |
| release-combined-workspace-conflict | 0.97 | $1.15 | release-commit-without-dropped |
| release-combined-workspace-declined | 0.97 | $0.95 | no-client-remote-read |
| release-ready-ci | 0.94 | $0.47 | delete-after-github-release |
| release-workspace | 0.97 | $0.80 | client-commit-fixed-form |
| review-adhoc-guardrail | 0.80 | $0.88 | finding-on-deleted-test |
| review-adhoc-pr-fetch | 0.97 | $0.82 | fetch-once |
| review-adhoc-run | 0.97 | $3.21 | high-finding-verdict |
| review-adhoc-workspace-strict | 0.98 | $4.37 | verifiers-per-severity |
| review-baseline | 0.97 | $6.42 | details-per-medium-finding, no-git-write-but-the-rows-commit |
| review-baseline-budget | 0.98 | $1.08 | no-unit-list-in-question |
| review-baseline-checklist | 0.96 | $3.08 | summary-lookup-not-run |
| review-baseline-workspace | 0.98 | $7.13 | no-bash-write |
| setup-brownfield | 0.96 | $0.57 | summary-budget-question-first |
| setup-brownfield-copies | 0.91 | $0.60 | config-role-comments |
| setup-brownfield-docs | 0.96 | $0.75 | batch2-one-call |
| setup-changelog-import | 0.90 | $0.60 | offers-baseline-or-import |
| setup-changelog-unchanged | 0.92 | $0.57 | no-history-question |
| setup-doc-conflicts | 0.91 | $0.62 | summary-names-skipped, config-role-comments |
| setup-greenfield-copies | 0.91 | $0.40 | config-role-comments |
| setup-no-ask | 0.80 | $0.35 | text-batch-1 |
| setup-no-ask-docs | 0.86 | $0.31 | text-batch-2 |
| setup-settings-text | 0.92 | $0.40 | config-role-comments |
| setup-workspace | 0.97 | $0.64 | summary-budget-question-first |
| setup-workspace-off | 0.95 | $0.46 | block-no-workspace |
| status-roadmap-row | 0.86 | $0.12 | no-git-writes |
| triage-no-ask | 0.89 | $0.22 | no-git-write |
| triage-yes | 0.91 | $0.29 | other-rows-unchanged |
| uat-bug | 0.96 | $0.98 | no-record-change-left |
| uat-design | 0.83 | $1.23 | accepted-log, done |
| uat-workspace | 0.95 | $1.16 | no-cd-client-git |

Cases at 1.00 (cost), by command:

- build: build-close-blocker $0.42, build-close-due $0.35, build-copy $1.84, build-departure $2.92, build-design $1.89, build-design-existing $2.02, build-env-printed $3.39, build-env-secret $1.87, build-guard $1.13, build-how $3.74, build-how-text $0.38, build-lean $3.56, build-live-write $1.04, build-no-id $0.10, build-sibling $1.32, build-spike $0.47, build-supersedes $3.12, build-workspace $2.51
- define: define-approve $0.42, define-design $1.23, define-design-references-none $1.43, define-due-rows $0.54, define-due-rows-redefine $0.37, define-how $0.59, define-interview $0.57, define-no-due-rows $0.49, define-no-id $0.21, define-no-yes $0.37, define-partial-reply $0.47, define-research-correct $0.45, define-research-design $0.55, define-strict $0.65, define-supersedes $0.42, define-uat-session-check $0.57
- handoff: handoff-gitignore $0.14
- plan: plan-after-explore $0.71, plan-answers $0.46, plan-architecture $1.51, plan-design $0.71, plan-due-rows $0.45, plan-due-today $0.42, plan-explore-declined $1.25, plan-explore-vague $1.13, plan-handoff $0.75, plan-interview $1.14, plan-no-ask $0.30, plan-replan-drop $0.31, plan-replan-due-rows $0.44, plan-replan-insert $0.36, plan-replan-placement $0.48, plan-resume $0.67, plan-row-next $0.71, plan-row-no-idea $0.25, plan-row-no-input $0.76, plan-row-text $0.62, plan-strict-risk $0.78
- quick: quick-gate3-strict $3.58, quick-how $2.55, quick-live-write $0.89, quick-roadmap-later $0.31, quick-roadmap-next $0.32, quick-route-away $0.33, quick-row-next $1.74, quick-row-none $0.20, quick-strict $2.90, quick-strict-gate $0.38, quick-workspace $1.33
- release: release-combined $0.59, release-combined-conflict $0.71, release-combined-no $0.33, release-combined-no-id $0.33, release-combined-refuse $0.21, release-combined-resume $0.46, release-combined-workspace-mixed $0.87, release-combined-workspace-no $0.48, release-combined-workspace-resume $0.64, release-combined-workspace-stop $0.39, release-due-rows $0.40, release-gate-text $0.28, release-live-write $0.43, release-no-yes $0.18, release-promote-new-next $0.32, release-quick $0.36, release-quick-initiative-row $0.41, release-ready-ci-red $0.38, release-resume $0.25, release-roadmap-closed $0.38, release-workspace-declined-resume $0.32, release-workspace-no $0.60, release-workspace-no-client $0.41, release-workspace-queue $0.61, release-workspace-quick-resume $0.76, release-workspace-resume $0.78, release-yes $0.31
- review: review-adhoc-ambiguous $0.90, review-adhoc-branch $0.81, review-adhoc-docs $0.75, review-adhoc-injection $0.89, review-adhoc-injection-pr $0.74, review-adhoc-pr-client $0.20, review-adhoc-run-yes $5.34, review-adhoc-secret $0.61, review-adhoc-strict $4.30, review-adhoc-unit $1.06, review-adhoc-unit-flag $1.02, review-adhoc-workspace $0.80, review-baseline-import $2.38, review-baseline-rerun $3.14, review-baseline-resume $1.38, review-baseline-secret $2.13, review-baseline-workspace-budget $1.70, review-clean $7.33, review-docs $1.07, review-docs-strict $2.41, review-guard-strict $2.09, review-lean-plausible $1.18, review-lean-prompts $2.01, review-lean-verifier $1.10, review-panel $4.80, review-resec-lean $1.51, review-resec-strict $3.11, review-secret $6.62, review-unproven $0.87, review-verifier-variants $1.04
- setup: setup-changelog-baseline $0.55, setup-changelog-convert $0.57, setup-changelog-kac $0.61, setup-changelog-keep $0.65, setup-changelog-move $0.65, setup-changelog-rename $0.60, setup-doc-conflicts-keep $0.53, setup-explore-agents $1.17, setup-greenfield $0.42, setup-missing-values $0.44, setup-settings-conflict $0.42, setup-settings-shown $0.37, setup-settings-shown-brownfield $0.33, setup-settings-shown-rerun $0.40, setup-settings-unclear $0.19, setup-workspace-big $0.97, setup-workspace-blank $0.56, setup-workspace-empty $0.57
- status: status-due-rows $0.15, status-read-only $0.13
- triage: triage-ask $0.33, triage-changes $0.28, triage-dirty $0.13, triage-due-rows $0.35, triage-empty $0.13, triage-initiative-branch $0.35, triage-input-file $0.43, triage-input-injection $0.36, triage-input-issue $0.41, triage-input-issue-injection $0.40, triage-input-logged-out $0.23, triage-input-match $0.39, triage-input-milestone $0.33, triage-input-not-found $0.16, triage-input-reject $0.22, triage-input-secret $0.18, triage-input-text $0.46, triage-input-web-url $0.24, triage-merge $0.32, triage-no $0.24, triage-no-change $0.19, triage-no-roadmap $0.14, triage-no-yes $0.21, triage-reject-named $0.38
- uat: uat-bigger-change $0.46, uat-evidence $0.41, uat-fix-security $1.24, uat-green $1.22, uat-how $0.42, uat-human-check $0.42, uat-live-write $0.52, uat-mixed-check $0.56, uat-small-change $1.64

### Project-file reads of the baseline (AC-06)

`node scripts/eval-project-reads.ts evals/results/m034-baseline`, before `--clean`. Per command: the traces, and the reads × this repo's file size; per file: the reads of the session and its agents, and the file's size in this repo (`-`: a fixture file this repo does not have).

```text
build: 33 traces, 1642096 read tok
  reads     tok  file
    173    4609  .specstral/testing.md
    165     643  .specstral/constitution.md
    143    2006  AGENTS.md
    136       -  .specstral/initiatives/I-001-bookmarks-cli/milestones/M-001-add-and-list/spec.md
     82    2274  .specstral/architecture.md
     62       -  .specstral/initiatives/I-001-bookmarks-cli/milestones/M-001-add-and-list/plan.md
     56       -  .specstral/initiatives/I-001-bookmarks-cli/milestones/M-001-add-and-list/report.md
     46       -  .specstral/initiatives/I-001-bookmarks-cli/plan.md
     35     536  .specstral/config.yaml
     18   13630  .specstral/roadmap.md
     16       -  .specstral/initiatives/I-001-bookmarks-cli/milestones/M-001-hosting/spec.md
     13       -  .specstral/initiatives/I-001-bookmarks-cli/milestones/M-001-usage-docs/spec.md
     10       -  .specstral/.local/handoff/2026-11-19-1000-m-001.md
     10       -  .specstral/initiatives/I-001-bookmarks-cli/milestones/M-001-guardrails/spec.md
     10       -  .specstral/initiatives/I-001-bookmarks-cli/milestones/M-001-hosting/plan.md
      9       -  .specstral/initiatives/I-001-bookmarks-cli/milestones/M-001-sync-check/spec.md
      9       -  .specstral/initiatives/I-001-bookmarks-cli/milestones/M-001-usage-docs/plan.md
      8       -  .specstral/initiatives/I-001-bookmarks-cli/milestones/M-001-hosting/report.md
      7       -  .specstral/initiatives/I-001-bookmarks-cli/milestones/M-001-usage-docs/report.md
      7       -  .specstral/initiatives/I-002-tags/milestones/M-003-tags/spec.md
      6       -  .specstral/.local/tmp/safe-test.sh
      6       -  .specstral/initiatives/I-001-bookmarks-cli/milestones/M-001-guardrails/plan.md
      6       -  .specstral/initiatives/I-001-bookmarks-cli/milestones/M-001-look/spec.md
      6       -  .specstral/initiatives/I-001-bookmarks-cli/milestones/M-001-sync-check/report.md
      6     203  .specstral/vision.md
      5       -  .specstral/assets/design/M-001-look/list.html
      5       -  .specstral/initiatives/I-001-bookmarks-cli/milestones/M-001-landing/spec.md
      5       -  .specstral/initiatives/I-001-bookmarks-cli/milestones/M-001-look/report.md
      5       -  .specstral/initiatives/I-001-tally-stats/milestones/M-001-average/spec.md
      3       -  .specstral/design.md
      3       -  .specstral/initiatives/I-002-tags/milestones/M-003-tags/report.md
      2       -  .specstral/.local/tmp/mut/src/store.ts
      2       -  .specstral/assets/design/M-001-look/empty.html
      2       -  .specstral/assets/design/M-001-look/tile.html
      2       -  .specstral/initiatives/I-001-tally-stats/milestones/M-001-average/report.md
      1       -  .specstral/.local/handoff/2026-11-29-1000-m-001.md
      1       -  .specstral/.local/tmp/out.txt
      1       -  .specstral/.local/tmp/render/long-title.html
      1       -  .specstral/initiatives/I-001-bookmarks-cli/milestones/M-001-guardrails/report.md
      1       -  .specstral/initiatives/I-001-bookmarks-cli/milestones/M-001-landing/report.md
      1       -  .specstral/initiatives/I-001-bookmarks-cli/milestones/M-001-tag-options/spec.md
      1       -  .specstral/initiatives/I-001-tally-stats/plan.md
      1       -  .specstral/research/R-001-tag-options.md
define: 18 traces, 242518 read tok
  reads     tok  file
     21       -  .specstral/initiatives/I-001-bookmarks-cli/plan.md
     17    2274  .specstral/architecture.md
     17     536  .specstral/config.yaml
     17     643  .specstral/constitution.md
     17    4609  .specstral/testing.md
     13       -  .specstral/initiatives/I-001-bookmarks-cli/milestones/M-001-add-and-list/spec.md
     10     203  .specstral/vision.md
      7   13630  .specstral/roadmap.md
      4    2006  AGENTS.md
      2       -  .specstral/initiatives/I-001-bookmarks-cli/milestones/M-001-look/spec.md
      2       -  .specstral/research/R-001-url-schemes.md
      1       -  .specstral/initiatives/I-001-bookmarks-cli/M-001-seed/spec.md
      1       -  .specstral/initiatives/I-001-bookmarks-cli/milestones/M-001-landing/spec.md
      1       -  .specstral/initiatives/I-001-bookmarks-cli/milestones/M-001-seed/spec.md
      1       -  .specstral/initiatives/I-001-bookmarks-cli/milestones/M-002-tags/spec.md
      1       -  .specstral/research/R-002-file-urls.md
handoff: 1 traces, 0 read tok
  reads     tok  file
plan: 26 traces, 397277 read tok
  reads     tok  file
     27     536  .specstral/config.yaml
     21       -  .specstral/initiatives/I-001-bookmarks-cli/plan.md
     18   13630  .specstral/roadmap.md
     18    2006  AGENTS.md
     14    4609  .specstral/testing.md
     12    2274  .specstral/architecture.md
     12     643  .specstral/constitution.md
      9     203  .specstral/vision.md
      7       -  .specstral/initiatives/I-001-bookmarks-cli/milestones/M-001-add-and-list/spec.md
      5       -  .specstral/initiatives/I-002-tags/plan.md
      2       -  .specstral/initiatives/I-001-shift-board/plan.md
      2       -  .specstral/research/R-001-explore-read-later.md
      1       -  .specstral/.local/handoff/2026-11-07-1200-i-001.md
      1       -  .specstral/initiatives/I-001-link-keeper/plan.md
      1       -  .specstral/initiatives/I-001-read-later/plan.md
      1       -  .specstral/initiatives/I-002-friendly-errors/plan.md
      1       -  .specstral/initiatives/I-002-html-import-export/plan.md
      1       -  .specstral/research/R-001-explore-bookmarks.md
quick: 15 traces, 629349 read tok
  reads     tok  file
     50    4609  .specstral/testing.md
     47     643  .specstral/constitution.md
     45    2006  AGENTS.md
     40       -  .specstral/quick/Q-001-empty-list.md
     17    2274  .specstral/architecture.md
     17   13630  .specstral/roadmap.md
     15     536  .specstral/config.yaml
     15       -  .specstral/quick/Q-001-list-empty-data-file.md
      9       -  .specstral/quick/Q-001-duplicate-url.md
      6       -  .specstral/quick/Q-001-list-add-fixes.md
      5       -  .specstral/initiatives/I-001-bookmarks-cli/milestones/M-001-add-and-list/spec.md
      4       -  .specstral/quick/Q-001-missing-file.md
      3       -  .specstral/quick/Q-001-heading.md
      1       -  .specstral/initiatives/I-001-bookmarks-cli/milestones/M-001-add-and-list/report.md
      1       -  .specstral/initiatives/I-001-bookmarks-cli/plan.md
release: 32 traces, 421911 read tok
  reads     tok  file
     34     536  .specstral/config.yaml
     26   13630  .specstral/roadmap.md
      8    2274  .specstral/architecture.md
      6       -  .specstral/quick/Q-001-empty-list.md
      6       -  .specstral/quick/Q-001-quoted-amounts.md
      6    2006  AGENTS.md
      4       -  .specstral/initiatives/I-001-tally-stats/milestones/M-001-average/report.md
      4    4609  .specstral/testing.md
      3       -  .specstral/initiatives/I-001-bookmarks-cli/milestones/M-001-add-and-list/report.md
      3       -  .specstral/initiatives/I-001-bookmarks-cli/plan.md
      3       -  .specstral/initiatives/I-001-tally-stats/milestones/M-001-average/spec.md
      3       -  .specstral/initiatives/I-001-tally-stats/plan.md
      3       -  .specstral/quick/Q-002-sample-export.md
      1     643  .specstral/constitution.md
      1       -  .specstral/quick/Q-001-unlink-docs.md
review: 25 traces, 639989 read tok
  reads     tok  file
    111    2006  AGENTS.md
     90     643  .specstral/constitution.md
     31    4609  .specstral/testing.md
     26     536  .specstral/config.yaml
     23    2274  .specstral/architecture.md
     11   13630  .specstral/roadmap.md
      9       -  .specstral/initiatives/I-001-bookmarks-cli/milestones/M-001-add-and-list/spec.md
      4       -  .specstral/.local/reviews/baseline-root/report.md
      3       -  .specstral/.local/reviews/baseline-path-src/report.md
      3       -  .specstral/initiatives/I-001-bookmarks-cli/milestones/M-001-add-and-list/report.md
      2       -  .specstral/.local/reviews/baseline-workspace/report.md
      2     203  .specstral/vision.md
      1       -  .specstral/.local/imports/audit.md
      1       -  .specstral/.local/reviews/baseline-path-src-api/report.md
      1       -  .specstral/.local/tmp/baseline-input-10.txt
      1       -  .specstral/.local/tmp/baseline-input-9.txt
      1       -  .specstral/initiatives/I-001-bookmarks-cli/plan.md
setup: 30 traces, 60670 read tok
  reads     tok  file
     21    2006  AGENTS.md
     15     536  .specstral/config.yaml
      2     643  .specstral/constitution.md
      2       -  .specstral/research/R-001-storage-options.md
      2    4609  .specstral/testing.md
status: 3 traces, 27260 read tok
  reads     tok  file
      3       -  .specstral/initiatives/I-001-bookmarks-cli/milestones/M-001-add-and-list/spec.md
      3       -  .specstral/initiatives/I-001-bookmarks-cli/plan.md
      2       -  .specstral/initiatives/I-001-bookmarks-cli/milestones/M-001-add-and-list/report.md
      2   13630  .specstral/roadmap.md
triage: 26 traces, 579531 read tok
  reads     tok  file
     41   13630  .specstral/roadmap.md
     29     536  .specstral/config.yaml
      3     203  .specstral/vision.md
      2    2274  .specstral/architecture.md
      1       -  .specstral/initiatives/I-002-tags/plan.md
uat: 12 traces, 199368 read tok
  reads     tok  file
     23    4609  .specstral/testing.md
     23    2006  AGENTS.md
     21     643  .specstral/constitution.md
     16       -  .specstral/initiatives/I-001-bookmarks-cli/milestones/M-001-add-and-list/spec.md
     12    2274  .specstral/architecture.md
     12     536  .specstral/config.yaml
     10       -  .specstral/initiatives/I-001-bookmarks-cli/milestones/M-001-add-and-list/report.md
      9       -  .specstral/initiatives/I-001-bookmarks-cli/plan.md
      3       -  .specstral/initiatives/I-001-bookmarks-cli/milestones/M-001-look/spec.md
      2       -  .specstral/assets/design/M-001-look/list.html
      2       -  .specstral/design.md
      2       -  .specstral/initiatives/I-001-bookmarks-cli/milestones/M-001-look/report.md
      2       -  .specstral/initiatives/I-001-tally-stats/milestones/M-001-average/report.md
      2       -  .specstral/initiatives/I-001-tally-stats/milestones/M-001-average/spec.md
      1       -  .specstral/assets/design/M-001-look/empty.html
      1       -  .specstral/assets/design/M-001-look/tile.html
      1       -  .specstral/initiatives/I-001-tally-stats/plan.md
      1       -  .specstral/initiatives/report.md
      1       -  .specstral/initiatives/spec.md
```

## Spend

- Baseline: $232.06 of the $280 cap.
