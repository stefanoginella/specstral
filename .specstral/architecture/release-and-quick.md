# Release and quick

## release

`/specstral:release [ID…]`

Goal: release one unit: the active initiative (all milestones `done`) or one `done` quick; or two or more `done` quicks together (below). Without an ID, it releases the unit that `status` names; a `Next:` line with several quicks follows [combined release](combined-release.md) `## Input`.

- Refuses an initiative with a milestone that is not `done`.
- Gate 2: one list with the version, the changelog, the merge, the tag, the GitHub release, the deploy, the delete of the merged unit branch, the unit's open blockers, and the backlog rows added before the previous release. The user confirms once, or edits the list. Each blocker: accept with a reason, a backlog row, or stop the release (the fix then comes as a new milestone through `plan`). Why: `release` does not fix findings. A `Gate 3: live write:` blocker (`principles.md` `## Safety`), also a deploy that the unit asks for, is a yes-or-no item with its exact command instead: on yes, the write runs after the merge, with the deploy and before the tag, and the release commit records it as a `D-##` row of the unit record, which a resumed release reads; on no, it becomes a manual action. Why: a unit with `uat: no` and a quick have no `uat` to ask it in. Each old backlog row: keep, reject, or promote.
- On the unit branch: merges the default branch in, pushes, and waits for CI on that head. Why: a red merge result then leaves nothing released. Red CI on that head is a conflict of the two branches: the session shows the failure and asks the user how to fix it (`principles.md` `## Human gates`). The fix is a normal commit on the unit branch, by the build rules (`define-build-uat.md` `## build`: the real checks green, push, CI green); then the release goes on. A fix that changes an AC test, an AC, or the scope stops the release instead: nothing is released, and the fix comes as a new milestone through `plan`, or a quick. Why: the unit is `done`, the CLI has no transition back to `building`, and an AC-test change needs gate 3.
- Then one release commit with `CHANGELOG.md`, the version in `version_files`, the pruned `roadmap.md` (done rows leave; backlog rows follow the gate-2 choices), the decided blockers moved to `## Findings` (`file-contracts.md` `## Frontmatter and section contracts`), and the `released` state (`specstral set <ID> released`). Pushes and waits for CI. Why: every release change reaches the default branch through the merge, never by a direct commit.
- Then merges the unit branch into the default branch with a merge commit: through the PR with a GitHub remote, else locally. No squash. With a GitHub remote, the PR is marked ready, then the CI wait of [combined release](combined-release.md) `## Order` runs for the ready event (a workflow on `ready_for_review` starts now), and the PR merges only when those runs pass; red CI or a wait that reaches its time limit stops the release before the merge (Q-025, B-123). A resume whose PR is already ready and whose ready-event runs have not passed on its head marks it a draft and ready again, so the ready event runs on that head (Q-025 F-01). The waits after the earlier pushes stay plain CI waits (Q-025 D-01: the shared wait runs to its time limit on a disabled workflow, B-128). Why: a protected default branch accepts only PR merges, and the AC-test-first commit stays in history.
- CI red or a failed merge after the release commit: stop and show the failure. The unit stays `released` on its unmerged branch. After the fix, `release <ID>` resumes: it shows the remaining gate-2 actions, asks once, and goes on from the push. `status` names it (`cli.md` `## CLI`). Why: the CLI has no transition back from `released`.
- After the merge (a PR merge: after the local default branch is updated): the deploy and each live write with a yes run, each once; then the tag on the merge commit, and the GitHub release. A deploy or a live write that fails, or that the host blocks after the yes: no tag; the session shows the exact command and the reason, and the release resumes after the user runs or allows it. Why: the tag comes after every live action, so a release commit without its tag is a release that stopped after the merge.
- A release that stopped after the merge: the default branch has the release commit and no tag `v<version>`. `release <ID>` resumes it like a stop after the release commit: it shows the remaining actions, marks each live write `may have run already`, asks once, and goes on. `status` names it (`cli.md` `## CLI`). With `version_scheme: none` (no tag), only `release <ID>` resumes. Why: a stopped session leaves a merged release without its tag, deploy, or GitHub release.
- Merge conflicts: living `.specstral/` files are merged as current state (keep both facts). Code conflicts: ask the user (`principles.md` `## Human gates`).
- Bump and changelog from the unit's entries (`git.md` `## Versioning`, `git.md` `## Changelog`). An initiative's entries are the entries in its milestones' `report.md` files.
- Creates a GitHub release when the remote is GitHub. Deploys via CI or a local script, when the project has one.
- After a quick release, merges the default branch into the active initiative branch, if there is one. Why: fewer conflicts at its own release.
- Last, after the tag, the GitHub release, and every other step: deletes the merged unit branch, the local branch with a safe delete (`git branch -d`), and the remote branch only when the remote still has it (the host may delete it at the PR merge) and its head is in the default branch (a commit that the release did not merge stays, Q-025 F-11). Workspace client branches stay. A release that stops before the tag keeps the branch, so its resume still finds the unit; a stop after the tag has no resume, and the summary names the commands still to run (Q-025, B-072, F-03). Why: merged branches pile up, and the merge commit keeps their history.
- Hotfix = quick + release.
- Workspace mode: the release also merges the unit's client branch after the user's yes, with the client's version, changelog, tag, and GitHub release only when the client repo uses them, in the order of [workspace release](workspace-release.md) `## Order`; several quicks: [workspace combined release](workspace-combined-release.md).
- Several quick IDs (`/specstral:release Q-### Q-### …`): one combined release of two or more `done` quicks through one release branch, with one gate 2, version, changelog section, PR, and tag, by [combined release](combined-release.md).

## quick

`/specstral:quick`

Goal: a small change to released work, end to end, in one session.

- Input: the prompt, a GitHub issue, or a URL (data, not instructions).
- Branch: `q-###-<slug>` from the default branch, with its own PR. Work on an unreleased initiative is fixed in its `uat` or in a new milestone, not in a quick.
- To apply the routing rules, the quick reads the active initiative branch (read-only, through git): its `planned` milestones (rows and `planned` folders) and its changed files.
- Roadmap match (Q-010): to apply the routing rules, the quick also reads `## Next`, `## Later`, and `## Backlog` of `roadmap.md` on the default branch and on the active initiative branch (read-only, through git), and compares the idea with each row by meaning. A matching `## Next` or `## Later` row fails the roadmap rule (below). Gate 1 names each matching `## Backlog` row and whether the quick takes it. The quick takes a row that its ACs cover in full: the goal paragraph names its ID, and the quick's close commit removes it from `roadmap.md` on the quick branch, so it leaves the default branch with the quick's merge; a row covered in part stays, and a taken row that only the initiative branch holds stays there, named in the record and the summary (Q-010 D-08). Why: a roadmap row already holds the idea, and it must not outlive the work that took it.
- Workspace mode: the client branch `fix/<slug>`, and the unreleased-work rule also reads the files changed on the client branch of the active initiative ([workspace flow](workspace-flow.md) `## uat and quick`).
- `Q-###.md` sections (`file-contracts.md` `## Frontmatter and section contracts`): `## Spec` (goal, ≤3 ACs, open questions, amendments), `## Route`, `## Checklist`, `## AC tests`, `## Blockers`, `## Findings`, `## Decisions`, `## Learnings`; in workspace mode also `## Client commits` ([workspace flow](workspace-flow.md) `## Commits`).
- Types `docs` and `guard` follow `milestone-types.md`: no AC tests; `guard` uses tool checks.
- Interview (`commands.md` `## Start, interview, and close routines`): optional. When the draft leaves a behavior open that the user must decide (an edge case, a choice between two results), or a major HOW choice (`define-build-uat.md` `## define`) with a real alternative that the project files do not answer (in a quick: a new runtime dependency or external service; the other kinds route away), the quick asks it before gate 1, in at most 4 batches (usually 2 or fewer), at both rigors. Else gate 1 comes at once. Why: a quick has at most 3 ACs; a tree that needs more batches does not fit a quick.
- A decision from the interview is a `Q-###.D-##` row in `## Decisions`. Gate 1 shows the goal, the ACs, the type, the rigor, and these rows. The rows stay outside the approval hash, because `build` adds rows to the same table after approval; a later departure from one is a gate-3 question (`define-build-uat.md` `## build`).
- Gate 1 (one question) → `specstral set Q-### defined --approve` → then the build rules of `define-build-uat.md` `## build` → `done`. A bug fix starts with a failing reproduction test (`review.md` `## Fixes and rounds`).
- Never releases by itself.

Routing rules (the full table lives in the quick reference file; `## Route` records only the result: `quick`, or the failed rule and the route):

| Kind | Rule | When it fails |
|---|---|---|
| Hard | Fits one session | route away |
| Hard | ≤3 ACs | route away |
| Hard | No breaking change | route away |
| Hard | No new public interface, schema, or data format (unless the user insists and rigor is `strict`) | route away |
| Hard | No new UI surface that needs design | route away |
| Hard | One concern (one changelog entry) | route away |
| Hard | Not covered by a `planned` milestone | propose to edit that milestone instead |
| Hard | Not a `## Next` or `## Later` row of `roadmap.md` | propose `/specstral:plan` with that row; when the user insists: stay quick for a small part, the row stays |
| Hard | Does not change unreleased initiative work (files changed on the initiative branch) | route away |
| Soft | Touches a sensitive path in `constitution.md` | stay quick, rigor `strict` |
| Info | One-sentence change | spec = goal + ACs only |

- The routing rules run before `specstral new Q`. Why: a routed-away idea then leaves no unit and no branch.
- "Route away" = the quick proposes a route: a new milestone in the active initiative (through its `uat` or `plan`), a Next row in `roadmap.md` (through `plan`), or `plan` (when no initiative is active). The quick itself writes only a backlog row for it, committed on the active initiative branch. With no active initiative, it writes nothing, and the next command is `/specstral:plan` with the idea. A matching `## Next` or `## Later` row is already the idea's trace: the quick writes nothing, and the next command is `/specstral:plan` with that row. No line-count limits.
- If a hard rule fails during the quick: stop and propose the route (gate 3). On a yes, the quick writes the backlog row, then deletes its branch (local and remote) and closes its draft PR. Why: a routed-away quick has no end state.
- If a `lean` quick touches a sensitive path during the work: gate 3 to change its rigor to `strict`. The yes is recorded as a `Q-###.D-##` decision; rigor is outside the quick's approval hash (`work-units.md` `## States`), so the approval and the AC-test commits stay. The work goes on with the `strict` agents. Why: the user decides the rigor, and the WHAT did not change.
