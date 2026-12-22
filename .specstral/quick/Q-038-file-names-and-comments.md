---
id: Q-038
title: no IDs in file names, and short code comments
type: feature
rigor: lean
status: building
spec_hash: 958ac685eb4eb1aa2d927c2c57820bbc31f9c620c80d4cc5ba4ce5057d46c15f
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

- [ ] AC-01: the rules of the test writer, the implementer, the verifier, and the session name a new file after its area and behavior, with no ID
- [ ] AC-02: the prompt lint keeps the `- Comments:` line equal in its 3 files (rule `comments`)
- [ ] AC-03: no tracked file outside the 3 allowed places has an ID in its name, and the 10 renamed test files run
- [ ] review
- [ ] verify

## AC tests

- d668538: node --test test/file-naming.test.ts test/file-naming-graders.test.ts test/lint-prompts.test.ts → 7 failing: `test-quality.md`, `implementer.md`, and `verifier.md` have no file naming rule (AC-01); the lint has no `comments` rule, and the 3 files have no `- Comments:` line (AC-02); 10 test files have an ID in their names (AC-03). The 4 grader proof tests are green by design; no paid red run of the `no-id-in-file-name` graders (AC-01)

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | The review gets no check for long or repeating comments | The user's pick: the roadmap row "Review signal" wants fewer low-value findings, and no run shows yet that the writers ignore the rule | A class in the simplicity lens, Low at most |
| D-02 | The session follows the comment rule too, through `build-rules.md` | The user's pick: the session writes the code of a small quick itself, and that code would have no comment rule | Only the implementer and the test writer, as B-302 says |
| D-03 | The eval runs get a cost cap of $30, for about 13 of the 60 reached cases, 1 run each: the cases that write code or reproduction tests | The user's pick: these cases show the new rules at work, and the full suite before the release runs every reached case | All 60 reached cases, 1 run each, under a cap of $110 |
