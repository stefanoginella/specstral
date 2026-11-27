# Acceptance and tests

## Acceptance criteria

- Format: `AC-01: <observable result>, when <condition>.`
- One line. Observable from outside: UI, API, CLI output, or a file. No implementation words.
- Other types (`milestone-types.md`) name their check: a `guard` AC names its tool check (for example `Check: npm run lint`), a `docs` AC names the doc and what a reader finds in it, a `spike` AC is one question that the research file answers (`AC-01: The research file answers <question>.`), and a `design` AC names a screen or state that the design shows (`AC-01: The design shows <screen or state>, when <condition>.`).
- Given/When/Then only when the setup matters.
- Each AC test references its full AC ID (`M-###.AC-##` or `Q-###.AC-##`) in the test name or a comment. `specstral check` verifies that each AC has at least one. In workspace mode, the AC tests live in the client repo with no ID, and `## AC tests` of the unit record maps each AC to its client test ([workspace flow](workspace-flow.md) `## AC tests`).
- An AC that replaces an AC of a `done` unit ends with `(supersedes M-###.AC-##)`. The new unit re-tags the changed tests with its own AC ID; in workspace mode it maps them with its own map lines instead, and the client tests get no ID. Traceability skips superseded ACs. Why: later work changes old behavior, and old specs are records (`principles.md` `## Artifacts and context`).

## Test design

After a unit is done, its tests are the truth for its behavior (`principles.md` `## Artifacts and context`). So each test is strong, and each test has a reason to exist. Why: agents add tests by default, and more agent tests do not give better results.

- A test protects one of: an AC (including edge cases of the AC's logic), a risk in the `testing.md` risk table, or a bug that happened (its reproduction test). A test that protects none of these is not written.
- Not tested: private internals, what the type checker or lint already catches, framework or library behavior, snapshot dumps used as assertions, copy wording (headlines, marketing text, labels) that no AC names. A test of content checks that it is there and works (the section shows, the link goes to its target). Why: the user judges copy in `uat`, and a wording test breaks on each copy edit.
- Tests check behavior from outside. Avoid mocks, except at external boundaries (network, paid services, time).
- Assertions check the observable result. These are review findings: a missing or tautological assertion, a conditional assertion, a shape-only assertion, a mock that asserts itself, a skip or only marker, an assertion on copy wording that no AC names.
- A red AC-test run fails for the right reason: the AC is not met, because the behavior or the code under test is missing (an assertion fails, or the entry point or export that the AC needs does not exist yet). The wrong reason is a defect in the test itself: a typo, a wrong path, a syntax error, or a setup crash. No stub code comes before the AC-test commit. Why: a stub is production code, and the AC-test commit comes first.
- A test name states the behavior. Why: the test suite then reads as the current spec.
- No coverage-percent targets. Why: a percentage gets gamed. AC traceability replaces it.
- The project's test design lives in `testing.md` (`project-files.md` `## File jobs`). `strict` adds a test design section to the milestone `plan.md`.
- The test quality criteria (the findings above, as one fixed list) live in one plugin reference file. The builder, the test writer, and the review share it.

