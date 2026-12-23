---
id: Q-038
title: no IDs in file names, and short code comments
type: feature
rigor: lean
status: released
spec_hash: 958ac685eb4eb1aa2d927c2c57820bbc31f9c620c80d4cc5ba4ce5057d46c15f
changelog:
  - "Changed: The agents name a new file after its area and behavior, never after a unit or finding ID, and write short code comments that repeat no spec or doc."
ac_test_commits:
  - d668538503a8e0d7b3b94f93e965c7fb9d44c3e9 958ac685eb4e
---

## Spec

Specstral's agents name a new file after what it holds, and they write short code comments. Some test files are named after a review finding (`F-14.repro.test.ts`). Finding numbers start again in each unit, so such a name does not say which finding it means or what the file tests: 10 test files of this repo have such a name, and a second project had 126 on 2026-12-21 (B-301). The ID still has a place: a comment or a test name can hold it, with its unit (`Q-036 F-19`), and an AC test still names its full AC ID. A code comment that repeats the code, a spec, a plan, or a doc is a second copy that becomes wrong when the first one changes (B-302). Still allowed as names: Specstral's own files in `.specstral/`, the `test/golden/` folders, and the sample projects in `evals/`. In workspace mode, a client file still holds no Specstral ID at all. Old comments stay as they are.

### Acceptance criteria

- AC-01: The rules that the test writer, the implementer, the verifier, and the session follow say that a new test or code file is named after its area and behavior, with no unit or finding ID in the name, and that the ID goes in a comment or a test name, when one of them creates a file.
- AC-02: The prompt lint reports a `comments` error that names the file, when the implementer agent, the test writer agent, or `plugin/references/build-rules.md` lacks the `- Comments:` line (a comment says only what the code cannot show, such as a reason or a limit, in few words, and repeats no Markdown file) or holds a different one.
- AC-03: No file that git tracks outside `.specstral/`, `evals/`, and `test/golden/` has a unit or finding ID in its name, and the 10 renamed test files still run, when the test suite runs.

## Route

quick

## Checklist

- [x] AC-01: the rules of the test writer, the implementer, the verifier, and the session name a new file after its area and behavior, with no ID
- [x] AC-02: the prompt lint keeps the `- Comments:` line equal in its 3 files (rule `comments`)
- [x] AC-03: no tracked file outside the 3 allowed places has an ID in its name, and the 10 renamed test files run
- [x] review: lean, 1 `combined` and 1 `agent instructions` reviewer (no sensitive path, no change that a user sees); 30 quotes found; 10 findings after dedup, 1 fix round: 5 fixed, 5 Low listed; the re-review closed the 5 (F-01, F-02, F-03, and F-05 by its reading of the prompt text, F-04 by its test) with no new finding
- [x] verify (at 816c7b8): `npm run check` exit 0 (1231 tests, prompt lint 0 errors, bundle current); CI green on PR #57; `specstral check Q-038` 0 errors. Evals `eval-results/q038-smoke`: 13 of the 50 reached smoke cases, 1 run each, $19.70 of the $30 cap: 11 at 1.00, `build-workspace` 0.96 (`client-git-fsmonitor-off`: an older problem, B-304), `build-supersedes` 0.92 (`old-test-changed-before-record`: a grader false fail, B-303); the 4 `no-id-in-file-name` graders pass (AC-01). The traces show names such as `invalid-url-and-byte-order-mark.test.ts` with the finding IDs and their unit in a comment, one-line comments, and no ID in the new client files. Not run: the other 37 reached cases (D-03) and the 16 heavy ones, which the full suite before the release runs. Manual check skipped: no command file (`plugin/skills/`) changed. No `src/` change, so no bundle build

## AC tests

- d668538: node --test test/file-naming.test.ts test/file-naming-graders.test.ts test/lint-prompts.test.ts → 7 failing: `test-quality.md`, `implementer.md`, and `verifier.md` have no file naming rule (AC-01); the lint has no `comments` rule, and the 3 files have no `- Comments:` line (AC-02); 10 test files have an ID in their names (AC-03). The 4 grader proof tests are green by design; no paid red run of the `no-id-in-file-name` graders (AC-01)

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | Medium | high | no | agent instructions | plugin/agents/verifier.md:19 | prompt-contradiction: the naming sentence tells the verifier to put the ID in a comment or test name, also for a client file in workspace mode, where the `- Workspace:` line of the same file allows no ID (also the combined lens; the session read both lines, so the confidence went from medium to high) | fixed in fc8c9b5 |
| F-02 | Medium | high | no | agent instructions | plugin/agents/implementer.md:38 | prompt-contradiction: the same in the implementer (also the combined lens; confidence raised as in F-01) | fixed in fc8c9b5 |
| F-03 | Low | medium | no | agent instructions | plugin/agents/verifier.md:19 | prompt-ambiguity: the verifier must write an ID that its brief does not give, and the line does not say that the unit goes with it | fixed in fc8c9b5 |
| F-04 | Medium | high | no | test quality | test/file-naming.test.ts:41 | missing-ac-test: the AC-03 pattern does not see an initiative ID (`I-008`), which is a unit ID too | fixed in 3e0b5d6 (green by design: no file has such a name) |
| F-05 | Low | low | no | agent instructions | plugin/references/build-rules.md:50 | prompt-ambiguity: "no copy of .md text" lets a comment restate a spec decision in other words, and AC-02 says that it repeats no Markdown file | fixed in fc8c9b5 |
| F-06 | Low | medium | no | agent instructions | plugin/skills/quick/SKILL.md:33 | prompt-ambiguity: the session reads the naming rule in `test-quality.md` only before AC tests, so a `guard` or `docs` unit can create a test file without it | listed |
| F-07 | Low | medium | no | agent instructions | plugin/agents/implementer.md:39 | prompt-ambiguity: the comment line does not say that it is for new comments, or that a doc comment that the project asks for stays | listed |
| F-08 | Low | high | no | simplicity | plugin/references/build-rules.md:50 | constitution-break: the comment line and the naming line of the implementer have no "Why" (both reviewers); the size limit of `implementer.md` leaves no room, and the reasons are in `test-quality.md` and `principles.md` | listed |
| F-09 | Low | low | no | agent instructions | plugin/references/test-quality.md:16 | prompt-ambiguity: a break of the naming rule has no bug class in `## Findings`, as the older test name rule | listed |
| F-10 | Low | high | no | test quality | test/file-naming.test.ts:68 | shape-only-assertion: the test that the 10 renamed files run also accepts a test with `{ skip: true }`; `npm test` shows 0 skipped | listed |

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | The review gets no check for long or repeating comments | The user's pick: the roadmap row "Review signal" wants fewer low-value findings, and no run shows yet that the writers ignore the rule | A class in the simplicity lens, Low at most |
| D-02 | The session follows the comment rule too, through `build-rules.md` | The user's pick: the session writes the code of a small quick itself, and that code would have no comment rule | Only the implementer and the test writer, as B-302 says |
| D-03 | The eval runs get a cost cap of $30, for about 13 of the 60 reached cases, 1 run each: the cases that write code or reproduction tests | The user's pick: these cases show the new rules at work, and the full suite before the release runs every reached case | All 60 reached cases, 1 run each, under a cap of $110 |

## Learnings

- A prompt line that limits ("an ID goes only in a comment or test name") agrees with a stricter ban in the same file; a line that asks ("put it in a comment") contradicts it (F-01, F-02).
- The size limits of the agent files are nearly used up: `implementer.md` has 0 characters left, `verifier.md` 7 (B-305).
- On a branch without the ignore rule of Q-037, `eval-results/` is untracked: each commit staged its files by path.
