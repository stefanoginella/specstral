---
id: M-003
changelog:
  - "Added: each `/specstral:setup` run lists the lines of your `AGENTS.md` and `CLAUDE.md` files that repeat or contradict a Specstral rule, and offers to delete them or to move them into `.specstral/`."
  - "Fixed: setup no longer treats an `AGENTS.md` or `CLAUDE.md` in a subfolder as an old doc to move or delete."
  - "Changed: the `config.yaml` comments name the agents of each `agents:` role and the allowed efforts; a setup rerun adds them and keeps your values."
---

## Summary

Built: each setup run checks the lines of `AGENTS.md` (outside the block), `CLAUDE.md`, `.claude/CLAUDE.md`, and nested agent files against the block and the current-state `.specstral/` files, and lists copies (delete) and conflicts (delete, move, or keep) in batch 2. Untracked, ignored, and dirty agent files are skipped and named. The doc fates and the line fixes live in the new `plugin/references/setup-docs.md` (D-09); the doc fates now skip nested agent files (D-10). The `config.yaml` template names the agents of each role and the efforts, and a rerun adds the comments with each value kept. Gate 3 F-02 changed the AC-05 test (D-12). No open blockers. 4 new eval cases; all 7 setup cases pass at 1.00. Next: `uat` (uat: yes); the manual setup check is the user's, there.

## Checklist

- [x] AC-01: batch 2 lists each copied line with "delete" and the file that holds the rule, and no other line
- [x] AC-02: batch 2 lists each conflicting line with delete, move, or keep; only delete or keep for a block conflict
- [x] AC-03: "Apply" removes the lines and moves the texts; "Keep" changes nothing
- [x] AC-04: untracked, ignored, or dirty checked files stay unchanged and the summary names them
- [x] AC-05: `config.yaml` has the role and effort comments and keeps each value
- [x] review (1 combined reviewer, 2 fix rounds with re-reviews; F-01 to F-10 closed)
- [x] verify: `npm run check` passes (278 tests, bundle, validate, budget ~839 tok, prompt lint 0); `specstral check` 0 errors, 0 warnings; smoke run of the 7 setup cases on the final plugin state, all 1.00 (`evals/results/m003`, folders setup-doc-conflicts-4, setup-doc-conflicts-keep-4, setup-greenfield-copies-4, setup-brownfield-copies-4, setup-greenfield-2, setup-brownfield-2, setup-brownfield-docs-2; build total $10.84 of the $15 cap); bundle skipped: no `src/` change; manual check skipped: it needs an interactive session with the installed plugin, and the user runs setup in `uat`; visual check skipped: no UI; draft PR #1 open, CI `check` green on the push and the PR

## AC tests

- 7731ca0: `node scripts/eval-suite.ts --out evals/results/m003 --cap 15 --runs 1 --lanes 4 --tag smoke <the 4 cases>` → 4 cases red ($1.92): no line is listed in batch 2 (lists-copies, lists-conflicts, lists-copy, lists-lines), copied lines stay, `src/AGENTS.md` deleted as an old doc, and no role or effort comments in `config.yaml`
- 50270a3: the same driver, case setup-doc-conflicts → green: the AC-test change of D-12 (gate 3, F-02) makes the check stronger, and the setup of 3697d53 already keeps each value

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | High | high | no | test quality | evals/setup-greenfield-copies/case.yaml:27 | ac-not-met: the batch-2 question names the line with no home ("stays as it is"); AC-01 says it lists no other line | fixed in b7b07a4 (red: setup-greenfield-copies-2 and -3, setup-brownfield-copies-2 and -3 fail no-homeless-line; the first fix f956d42 did not close it) |
| F-02 | Medium | high | no | test quality | evals/setup-doc-conflicts/case.yaml:104 | tautological-assertion: the fixture config has the template values, so config-values-kept cannot see a reset to the template | fixed by the user's yes at gate 3 (D-12), in a new AC-test commit |
| F-03 | Medium | high | no | test quality | evals/setup-doc-conflicts/case.yaml:69 | missing-ac-test: the AC-03 graders read the working tree, not the setup commit | rejected: graders run no git command (`architecture/evals.md` `## Graders`); the manual check covers the commit |
| F-04 | Medium | medium | no | spec/intent | plugin/references/setup-docs.md:19 | ac-not-met: no move into `constitution.md` on a greenfield rerun | rejected: the spec scope says "Setup offers move only into a file that it writes (`plugin/references/writers.md`)" |
| F-05 | Medium | medium | no | correctness | plugin/references/setup-docs.md:16 | edge-path: the time of the dirty-state read is not fixed, so setup's own block write can make `AGENTS.md` look dirty | fixed in f956d42 |
| F-06 | Low | medium | no | correctness | plugin/references/setup-docs.md:19 | edge-path: a move into `config.yaml` would write prose into YAML | fixed in f956d42 |
| F-07 | Low | medium | no | simplicity | plugin/references/setup-docs.md:25 | naming: the keep-label condition does not say which label to use when | fixed in f956d42 |
| F-08 | Low | medium | no | test quality | test/fixture.test.ts:273 | test-bloat: the fixture test drops every comment line from the compare | rejected: quote not found: test/fixture.test.ts:273 |
| F-09 | Low | low | no | test quality | evals/setup-doc-conflicts/case.yaml:3 | missing-ac-test: the "kept in an earlier run" edge is a stand-in | rejected: by D-03 a keep writes no state, so a committed line equals a kept line |
| F-10 | Medium | low | no | spec/intent | plugin/references/setup-docs.md:20 | ac-not-met: an approved move into `config.yaml` changes a value, and AC-05 keeps each value | rejected: AC-05 covers the write of the comments; a rerun changes a value only on the user's answer (`plugin/skills/setup/SKILL.md`: "ask what to change, and change only that") |

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-09 | The doc fates and the line fixes live in a new reference, `plugin/references/setup-docs.md`, and the setup skill points to it | The setup skill body would pass its 12,000-char cap; both rules feed the one batch-2 question | Keep both in `SKILL.md` over the cap |
| D-10 | The doc fates skip every `AGENTS.md` and `CLAUDE.md`, also in a subfolder | The red run deleted `src/AGENTS.md` as an old doc; the line fixes cover these files | Only the root files, as before |
| D-11 | The fixture config of the `setup` state keeps the old comments, and the fixture test compares only keys and values with the template | The doc-conflicts rerun must find a config without the role comments (AC-05), and a fixture change would reach most eval cases | Update the fixture config and add an old config to the doc-conflicts state |

## UAT log

- accepted: 2026-11-18

## Learnings

- `node:path` `matchesGlob` with `**` skips dot folders, so fixture `.specstral/` files need their own test-path glob.
- A rule that only says "list no other line" did not stop the model from naming a kept line "to say it stays"; the prompt had to forbid that case by name.
- An eval run reads `plugin/` live, so a prompt edit during a red run can turn it green; edit only after the run ends.
