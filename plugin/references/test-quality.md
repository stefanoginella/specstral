# Test quality

The one fixed list of test quality criteria. The builder reads it before it writes tests; the reviewer reports each break of it as a finding.

## Goal

After a unit is done, its tests are the truth for its behavior. So each test is strong, and each test has a reason to exist. Why: agents add tests by default, and more agent tests do not give better results.

## Invariants

- A test protects one of: an acceptance criterion (with the edge cases of the AC's logic), a risk in the `testing.md` risk table, or a bug that happened (its reproduction test). A test that protects none of these is not written. Why: each extra test is code to keep true.
- Tests check behavior from outside: the CLI, the API, the UI, or a file. Mocks only at external boundaries: network, paid services, time. Why: a test of internals breaks on each refactor and proves nothing to the user.
- Not tested: private internals, what the type checker or lint already catches, framework or library behavior. Why: someone else already checks these.
- Copy wording (a headline, marketing text, a label) that no AC names is not tested. A test of content checks that the content is there and works: the section shows, the link goes to its target, the list has its items. Wording that an AC names (a message, a command, an exact text) is tested word for word. Why: the user judges copy in `uat`, and a wording test breaks on each copy edit.
- A test name states the behavior, for example `list prints the newest bookmark first`. An AC test also names its full AC ID (`M-001.AC-02`) in the name or a comment. Why: the suite then reads as the current spec, and `specstral check` traces each AC to its tests.
- The name of a new test or code file says its area and behavior, for example `list-order.test.ts`, with no unit or finding ID in it. The ID goes in a comment or a test name, with its unit (`Q-036 F-19`). In workspace mode, a client file holds no Specstral ID at all: not in its name, a comment, or a test name. Why: finding numbers start again in each unit, so an ID in a file name does not say which finding it means or what the file tests.
- A red AC-test run fails for the right reason: the AC is not met, because the behavior or the code under test is missing (an assertion fails, or the entry point or export that the AC needs does not exist yet). The wrong reason is a defect in the test itself: a typo, a wrong path, a syntax error, or a setup crash. Write no stub code to make the red run look different. Why: a broken test proves nothing about the code, and a stub is production code before the AC-test commit.
- No coverage-percent targets. Why: a percentage gets gamed; AC traceability replaces it.

## Findings

Each item is a review finding. The first word is the bug class for the `## Findings` text.

- `no-assertion`: the test runs code and asserts nothing.
- `tautological-assertion`: the assertion is true whatever the code does (it compares a value with itself, or with the code's own output).
- `conditional-assertion`: the assertion runs only on some paths (inside an `if`, a `catch`, or a loop that can be empty).
- `shape-only-assertion`: the test checks a type, a key, or a length, not the observable value.
- `self-asserting-mock`: the test asserts what its own mock returns.
- `internal-mock`: a mock replaces project code, not an external boundary.
- `skip-marker`: a skip or only marker (`skip`, `only`, `todo`, `xit`) is left in.
- `snapshot-assertion`: a snapshot dump is the assertion.
- `copy-assertion`: an assertion on copy wording that no AC names (a headline, marketing text, a label).
- `internals-test`: the test reaches into private internals.
- `test-bloat`: the test protects no AC, risk, or past bug, or it repeats another test.
- `wrong-red-reason`: the recorded red run failed because of a defect in the test itself, not because the AC is not met.
- `missing-ac-test`: an AC, or an edge case of its logic, has no test.
- `surviving-mutant`: a mutation of changed code survives the test suite (`strict`, when `testing.md` names a mutation tool).

## Done when

- Each test protects an AC, a risk, or a past bug, and none of the findings above applies.
