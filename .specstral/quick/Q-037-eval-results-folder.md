---
id: Q-037
title: eval results outside evals/
type: feature
rigor: lean
status: released
spec_hash: a60c552be9030c0c6bcc3af02efdc142fec8d87be8bf331d46002737fd7573a0
changelog:
  - "Changed: Eval results go to `eval-results/`, so old results no longer reach the 20,000-entry limit of `claude plugin eval`; the eval driver refuses an `--out` folder in `evals/`."
ac_test_commits:
  - ddb03e84e9a5e211366590d8e40ae981e9e01a25 a60c552be903
---

## Spec

The eval results of this repo move out of `evals/`, so an eval run never stops because of old results. `claude plugin eval` starts no case when the eval folder holds more than 20,000 entries, and `evals/` holds 19,856 today, 18,732 of them in `evals/results/`; 15 cases of Q-036 did not start for this reason (B-296). The new folder is `eval-results/` at the repo root. A free probe on Claude Code 2.1.354 (2026-12-22, a tiny plugin with this repo's layout, 20,001 result files, and a model name that does not exist) showed that a case starts with the results there. The probe also showed the same limit on the folder of a plugin under test, so results never go in `plugin/`. The old result folders of this checkout move to the new place too, without their `report.html` pages, which only repeat the JSON results (D-02). Released records keep the old path in their text.

### Acceptance criteria

- AC-01: `node scripts/eval-suite.ts` starts no case, exits with code 2, and names `eval-results/<run>` as the folder to use, when a command that would run cases has an `--out` folder that is `evals/` or lies inside it.
- AC-02: Git ignores each file in `eval-results/`, when a run wrote its results there.
- AC-03: `.specstral/testing.md`, `.specstral/architecture/evals.md`, and the usage texts of the eval scripts name `eval-results/<run>` and no longer `evals/results`, and `evals.md` says why the results stay out of `evals/` and that a path `evals/results/<run>` in an old record is now `eval-results/<run>`, when a reader looks up how to run the evals or where a result is.

## Route

quick

## Checklist

- [x] AC-01: the driver refuses to run cases with an `--out` folder in `evals/`
- [x] AC-02: git ignores `eval-results/`
- [x] AC-03: the test docs and the script usage texts name `eval-results/<run>`
- [x] review: lean, `combined`, `documentation quality` (no sensitive path); 4 findings, 1 fix round: 3 fixed, 1 listed; the re-review closed the 3 with no new finding
- [x] verify (at 2d6d16e): `npm run check` exit 0 (1238 tests, prompt lint 0 errors, bundle current); CI green on PR #56, which also ran the letter-case test on Linux; `specstral check Q-037` 0 errors. The change reaches no eval case (`--reach main --dry-run`: 0 cases), so no paid run. After the move in this checkout: `evals/` holds 1,123 entries, `eval-results/` all 4,666 JSON results (132 MB, before 311 MB), and `--summary` reads `model-5.6-full` (229 cases) and `v0.24.0-full` (226 cases). No change to `plugin/`, `src/`, or a command, so no bundle build and no manual check

## AC tests

- ddb03e8: node --test test/eval-suite-run.test.ts test/eval-results-folder.test.ts → 12 failing of 19: the driver starts the case with an `--out` folder in `evals/`, also with `--reach` (AC-01); `.gitignore` has no `eval-results/` (AC-02); `testing.md`, `evals.md`, and the two script usage texts name `evals/results/<run>` (AC-03)

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | Medium | high | yes | documentation quality | .specstral/architecture/evals.md:12 | doc-missing: the direct run command of `## Run` and the options of `## Smoke suite` name no `--output-dir`, so a run by hand writes to `evals/results/` (the default that `claude plugin eval --help` names; the session read it too, so the confidence went from medium to high) | fixed in 2d6d16e |
| F-02 | Medium | high | no | correctness | scripts/eval-suite.ts:316 | edge-path: the refusal compares path text, so a folder in `evals/` in another letter case (on a disk that ignores case, the macOS default) or through a symbolic link passes, and the case starts | fixed in 4e29981 (red: 3 failing: a case started through a link to `evals`, a link to `evals/results`, and `Evals/x`) |
| F-03 | Low | medium | no | test quality | test/eval-suite-run.test.ts:92 | missing-ac-test: no test shows that a command that runs no case (`--summary`, `--dry-run`) still takes an `--out` folder in `evals/` | fixed in 4e29981 |
| F-04 | Low | medium | yes | correctness | scripts/eval-suite.ts:316 | edge-path: the driver takes an `--out` folder in `plugin/`, where `evals.md` says that results never go | listed |

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | The results move to `eval-results/` at the repo root | One change ends the problem: `evals/` keeps about 1,100 entries, and old results stay readable as they are | The driver packs old result folders: more code, a packed result must be unpacked before `--summary` reads it, and `evals/` still grows to the limit |
| D-02 | The old `report.html` pages are deleted; the JSON results and the logs stay | The pages hold about 180 MB of the 311 MB, no script reads them, and their data is in `aggregate-result.json`; the scores were paid for and serve the score history (B-114) | Keep everything; or keep only the 7 folders that a live doc or an open backlog row still uses, which loses the score history |

## Learnings

- `claude plugin eval` counts the entries of two places, each with the limit of 20,000: the eval folder, and the folder of each plugin under test. The folder that holds both (here the repo root) has no limit.
- A free test of the harness: a tiny plugin whose case matches the `--tag`, run with a `--model` name that does not exist. The checks before the start run, and the case then ends at $0. A `--tag` that matches no case stops before these checks.
