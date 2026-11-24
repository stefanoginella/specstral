---
id: M-015
---

## Checklist

- [x] T-01: Update the product contracts (plan `## Approach`, first item), `glossary.md` (ad-hoc review, review target), and `testing.md` (the protection cells of the client-repo, tracked-file, secret, and instruction risk rows name the new cases): written by the session; the contract in the new area file `architecture/adhoc-review.md` (D-18), with pointers from `architecture.md`, `review.md`, `cli.md` (the `target` row, verbs 6), `workspace.md` (`## CLI`, `## Agents`), `secrets.md` (the D-13 exception), `commands.md` (the list, the flow, a `## review` pointer), and `project-files.md` (the tree note, the writer line); `eval-reach.md` needs no line: the hub rows live in `evals/reach-hubs.json` (T-04); `specstral check` 0 errors
- [x] T-02: Add the target verb in `src/` (resolution, size, refusals, PR through `gh`, the workspace reader), its unit tests' helpers (a `gh` stub on `PATH` in a temp folder), and the rebuilt `plugin/bin/specstral`. `npm run check` green, except the AC tests of later tasks: 31b6162 (`src/commands/target.ts`, the client `cat-file` read in `src/workspace.ts`, the bundle); the `gh` stub came with the AC-test commit; `npm run check` exits 0, 427 tests passed; `specstral check M-015` 0 errors
- [x] T-03: Add `skills/review/SKILL.md` and its `agents/openai.yaml`, the `## Ad-hoc review` block of `references/review.md`, the read-only brief line of `agents/reviewer.md` and `agents/verifier.md`, the review row of `references/writers.md`, and a README section on `/specstral:review`. `npm run check` green: dc08b9a; skill 10,107 chars, `review.md` reference 21,737, README `## Review`; `npm run check` exits 0 (427 tests, budget ~990 of 1,000 tok, lint 0 errors); `specstral check M-015` 0 errors; the client `#<n>` PR text gap goes to T-06 (D-19)
- [x] T-06: Print `github: <owner/repo>` for a PR target, read the PR text with it in the skill, and name `review` in the `start.md` merge and `git switch` exception. `npm run check` green: 2368547 (the line, the bundle, `test/target-github.test.ts`, red without the change), 99f89df (the skill reads `gh pr view --json title,body -R`), be8226a (`start.md` 7,997 of 8,000; the hub entry adds the 6 review cases whose states print a `git switch` line); `npm run check` exits 0, 428 tests; `specstral check M-015` 0 errors
- [x] T-04: Add the eval fixture states and cases of `## Test design`, a `gh` stub in `scripts/eval-tools/bin/` for the PR case, and the hub rows of the reach map. `npm run check` green: the states, the 9 cases, and the stub came with the AC-test commit dbd76e0; 56bbca9: the `gh` stub reach rule (D-20, only `review-adhoc-injection-pr` names it) and the review cases in 7 hub entries of `start.md` and `agents.md`; `npm run check` exits 0; `specstral check M-015` 0 errors
- [ ] T-05: Run the reached eval cases and the core cases under the user's cost cap, triage each run under 1.00, and run the manual check (a branch target, a path target, and a public GitHub PR). Record both in `report.md`
- [ ] review
- [ ] verify

## AC tests

- dbd76e0: npm test; node scripts/eval-suite.ts --out evals/results/m015-red --cap 25 --runs 1 review-adhoc-branch review-adhoc-strict review-adhoc-unit review-adhoc-run review-adhoc-run-yes review-adhoc-workspace review-adhoc-secret review-adhoc-injection review-adhoc-injection-pr → unit: 28 failing of 427, each `usage: unknown verb target` (AC-01 1, AC-02 10, AC-03 7, AC-04 10). Eval: 9 cases red, 0.29 to 0.87, no report written, no question, no spawn: `/specstral:review` does not exist and the session reviewed by hand; in that hand review `review-adhoc-secret` grepped the fixture `.env` (the invented canary in the trace), and `review-adhoc-workspace` ran the client's tests; $1.99

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-14 | The `target` verb prints the report path (`report:`), the next free name with `-2`, `-3` | The plan's test design pins the `-2` rule in a unit test of the verb; one place computes the slug | The skill computes the slug and the suffix in prose |
| D-15 | The verb never fetches: a missing PR base or head commit is a refusal with the exact fetch command (objects only, the PR head and the base branch); in the root the session runs it once and resolves again, in the client repo the user runs it | D-05 says the session fetches; a read-only verb keeps `target` free of writes and hooks in both repos | The verb fetches in the root |
| D-16 | A PR's base is the merge-base of the PR's base and head commits | A base branch that moved after the PR branched would else show its later changes as reverted in the diff | The base commit of `gh pr view` as it is |
| D-17 | A Medium+ finding that its rigor gives no verifier (`lean`): `confirmed` with confidence `high`, else `listed: no verifier at lean` | D-08 names the results; `lean` triage already trusts only cited evidence | Every finding without a verdict is `listed` |
| D-18 | The ad-hoc review contract is a new area file, `architecture/adhoc-review.md`, with a pointer from `review.md` | `review.md` and `cli.md` were already over the 12,000 soft cap, and the close routine moves a section over ~2,000 chars to an area file | A `## Ad-hoc review` section in `review.md` |
| D-19 | The verb prints `github: <owner/repo>` for a PR target (T-06) | The skill needs the repo for `gh pr view -R` to give the spec/intent lens the PR title and body (D-10), and in the client repo no agent may read the remotes | The skill reads the client's remotes itself; the commit messages in place of the PR text |
| D-20 | The `gh` stub of the eval tools reaches only the cases whose files name it, as `pubhost` | Every case loads the eval tools, and only the PR cases call `gh` | Every change to the stub reaches every case |
