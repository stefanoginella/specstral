---
id: Q-037
title: eval results outside evals/
type: feature
rigor: lean
status: defined
spec_hash: a60c552be9030c0c6bcc3af02efdc142fec8d87be8bf331d46002737fd7573a0
---

## Spec

The eval results of this repo move out of `evals/`, so an eval run never stops because of old results. `claude plugin eval` starts no case when the eval folder holds more than 20,000 entries, and `evals/` holds 19,856 today, 18,732 of them in `evals/results/`; 15 cases of Q-036 did not start for this reason (B-296). The new folder is `eval-results/` at the repo root. A free probe on Claude Code 2.1.354 (2026-12-22, a tiny plugin with this repo's layout, 20,001 result files, and a model name that does not exist) showed that a case starts with the results there. The probe also showed the same limit on the folder of a plugin under test, so results never go in `plugin/`. The old result folders of this checkout move to the new place too, without their `report.html` pages, which only repeat the JSON results (D-02). Released records keep the old path in their text.

### Acceptance criteria

- AC-01: `node scripts/eval-suite.ts` starts no case, exits with code 2, and names `eval-results/<run>` as the folder to use, when a command that would run cases has an `--out` folder that is `evals/` or lies inside it.
- AC-02: Git ignores each file in `eval-results/`, when a run wrote its results there.
- AC-03: `.specstral/testing.md`, `.specstral/architecture/evals.md`, and the usage texts of the eval scripts name `eval-results/<run>` and no longer `evals/results`, and `evals.md` says why the results stay out of `evals/` and that a path `evals/results/<run>` in an old record is now `eval-results/<run>`, when a reader looks up how to run the evals or where a result is.

## Route

quick

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | The results move to `eval-results/` at the repo root | One change ends the problem: `evals/` keeps about 1,100 entries, and old results stay readable as they are | The driver packs old result folders: more code, a packed result must be unpacked before `--summary` reads it, and `evals/` still grows to the limit |
| D-02 | The old `report.html` pages are deleted; the JSON results and the logs stay | The pages hold about 180 MB of the 311 MB, no script reads them, and their data is in `aggregate-result.json`; the scores were paid for and serve the score history (B-114) | Keep everything; or keep only the 7 folders that a live doc or an open backlog row still uses, which loses the score history |
