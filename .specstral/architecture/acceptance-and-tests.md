# Acceptance and tests

## Acceptance criteria

- Format: `AC-01: <observable result>, when <condition>.`
- One line. Observable from outside: UI, API, CLI output, or a file. No implementation words.
- Other types (`milestone-types.md`) name their check: a `guard` AC names its tool check (for example `Check: npm run lint`), a `docs` AC names the doc and what a reader finds in it, a `spike` AC is one question that the research file answers (`AC-01: The research file answers <question>.`), and a `design` AC names a screen or state that the design shows (`AC-01: The design shows <screen or state>, when <condition>.`).
- Given/When/Then only when the setup matters.
- Each AC test references its full AC ID (`M-###.AC-##` or `Q-###.AC-##`) in the test name or a comment. `specstral check` verifies that each AC has at least one. In workspace mode, the AC tests live in the client repo with no ID, and `## AC tests` of the unit record maps each AC to its client test ([workspace flow](workspace-flow.md) `## AC tests`).
- An AC that replaces an AC of a `done` unit ends with `(supersedes M-###.AC-##)`. The new unit re-tags the changed tests with its own AC ID; in workspace mode it maps them with its own map lines instead, and the client tests get no ID. Traceability skips superseded ACs. Why: later work changes old behavior, and old specs are records (`principles.md` `## Artifacts and context`).

## Test design

After a unit is done, its tests are the truth for its behavior (`principles.md` `## Artifacts and context`), so each test is strong and has a reason to exist: it protects an AC, a risk of the `testing.md` risk table, or a past bug. The criteria, the red-run reason, and the findings list: `plugin/references/test-quality.md` `## Goal`, `## Invariants`, and `## Findings`, the one fixed list that the builder, the test writer, and the review share (M-036).

- The project's test design lives in `testing.md` (`project-files.md` `## File jobs`). `strict` adds a test design section to the milestone `plan.md`.
- The name of a new test or code file says its area and behavior, and holds no unit or finding ID: `plugin/references/test-quality.md` `## Invariants` (Q-038). The implementer and the verifier hold the rule in their own files too. Why: finding numbers start again in each unit, so an ID in a file name does not say which finding it means.
- No stub code comes before the AC-test commit. Why: a stub is production code, and the AC-test commit comes first.
- No coverage-percent targets: AC traceability replaces them.
