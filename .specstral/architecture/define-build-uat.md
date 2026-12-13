# Define, build, and uat

## define

`/specstral:define <M-###>`

Goal: the approved WHAT of one milestone.

- Interview + research (`commands.md` `## Start, interview, and close routines`), scaled by rigor (`work-units.md` `## Rigor`).
- Major HOW choices, at both rigors: the interview asks each one that has a real alternative and that `architecture.md`, `constitution.md`, and the initiative decisions do not answer. Major: a new runtime dependency or external service, a change of the data model or of a stored format, a new or changed public interface. The answer is an `M-###.D-##` row in `spec.md`. Smaller choices stay with `build`. Why: a choice in `report.md` after the build is a record, not a decision of the user.
- Starts a milestone row with `specstral new M-###`: the CLI creates the folder and a `planned` `spec.md` from the row (title, type, rigor, goal, scope sketch, and its open questions from the initiative `plan.md`), and turns the row into its index row.
- Due rows (M-027): the first interview batch, at a first define and at a re-define, names each `## Backlog` row `(due M-###)` of the milestone, on the default branch and on the initiative branch, and asks take, keep, or reject, take recommended. A taken row's `B-###` goes in the `## Scope` of `spec.md`; the define commit removes the taken and the rejected rows from `roadmap.md` (a row that only the other branch holds stays, and the summary names it); a kept row keeps its due field. Why: the due field records where the user meant the work to go (`plugin/references/roadmap-match.md`).
- Writes `spec.md`: goal (what and why: the problem and who it is for, one paragraph), scope, out of scope, ACs (`acceptance-and-tests.md` `## Acceptance criteria`), decisions (`M-###.D-##`), open questions while any are open, and the frontmatter fields `type`, `rigor`, `uat` (yes or no: does an AC need a person, a check that no test, eval case, or session run can prove? For example a subjective look or the design, how text reads on screen, a live session that a person drives, a live service, or credentials. A change to CLI output that tests prove is `no`, and so is a session check of `## build` step 5, through a tool that `testing.md` names (a CLI, an MCP, a local environment such as a DDEV site with wp-cli): `build`'s verify runs it. Always yes for `design`). Why: a uat item that a check already proved costs the user's time, and too many of them make the user give up the process.
- Shows the user any conflict between the spec and `constitution.md`. It never resolves one silently.
- `strict`: also writes `plan.md` (HOW, tasks, test design). One approval covers both files.
- `design`: the concern scan, the design pins, and the direction pick before gate 1 (`milestone-types.md`).
- Gate 1: one question. It shows the goal, the ACs, the `uat` value (for a `no` that rests on a session check, that check), the rigor, and the `D-##` decisions (marked when taken from "use your recommendations for the rest"); `strict` also shows the `## Approach` of `plan.md` (the shape and each choice with its reason), the tasks, and the test design. Why: an approval of choices that the user did not see is a blind yes (`principles.md` `## Human gates`). On yes, the model runs `specstral set M-### defined --approve`.
- A `defined` milestone can be re-defined: run `define` again and approve again.

## build

`/specstral:build <M-###>`

Goal: implement a `defined` milestone autonomously, with review, until the checks pass.

Start: `specstral set M-### building`. The CLI refuses if the milestone is not `defined` or `building`, or if the hash differs. If the milestone is already `building`, the session resumes from the `report.md` checklist. Who does the work depends on the rigor (`work-units.md` `## Rigor`).

Invariants (for `feature` milestones; other types follow `milestone-types.md`):

1. AC tests come first. One or more per AC, written from the spec, run and seen red, and committed in one commit before any production code. When the project has no test runner yet, a harness commit (test runner and the minimum scaffold to run it) can come before the AC-test commit. Right after the AC-test commit, the session runs `specstral set M-### building --ac-tests`. `## AC tests` in `report.md` records the red-run command and a short failure summary. Why: a runnable check before the code is what makes agent work reliable.
2. Then implement and refactor, with unit tests where `acceptance-and-tests.md` `## Test design` allows them.
3. The builder never edits an AC test. It reports a wrong AC test. Every AC-test fix is a gate-3 question; when a test writer wrote the AC tests, it proposes the fix. Why: test tampering is a real failure mode, and the AC tests define "done".
4. An approved AC change (amendment, AC-test fix, re-define) gets a new approval, a new AC-test commit, a red run (or a `green: <reason>` record, `work-units.md` `## Rigor`), and a new `--ac-tests` record.
5. Review (`review.md`), then verify: the real checks (tests, lint, type check, build), the DoD in `constitution.md`, and `specstral check M-###` (AC traceability and tamper check). For each `feature` AC whose result shows in a running environment that the AC tests do not run (the local site, a service's data reached through an MCP or a CLI that `testing.md` names), verify runs that session check too: in a local environment with its `testing.md` commands (no temporary home), a live write after the user's yes, an MCP check by the session, also in `strict`. The `verify` item records its command and result; one that could not run is a `blocker` finding, so a `uat: no` milestone cannot close past it unseen. Why: `uat` then shows it as evidence and asks the user only what needs a person.
6. Push only after verify is green: push the initiative branch, open or update the draft PR, wait for CI, fix red CI. Why: CI sees only green heads, although the AC-test commit is red. Without a remote or CI, the local checks decide. The draft PR body: the `## Summary` of the initiative `plan.md`, then `## Testing`, `## Risk`, and `## How to revert`.

Other rules:

- `report.md` keeps a checklist: one item per AC (`lean`) or per task (`strict`), plus review and verify. The `Stop` hook continues the session when items are open and no blocker is stated (`cli.md` `## Hooks`). Why: a model can end a turn with a progress report, and the work stops there.
- Build-time decisions: the `report.md` Decisions table, same `M-###.D-##` series. Build follows the `D-##` decisions of the approved spec: a departure from one is a gate-3 question, asked like a major HOW choice; on yes, it is a `D-##` in `report.md` (in a quick, in `## Decisions`) that names the spec `D-##` it replaces, with no new approval. Why: the ACs did not change, and a new approval would need a new AC-test commit with no test to change (`work-units.md` `## States`). A major HOW choice (`## define`) that the spec, the initiative decisions, `architecture.md`, and `constitution.md` do not answer is a gate-3 question: the build writes it as a `Gate 3:` blocker and asks; the answer is a `D-##` in `report.md`, with no new approval, because the spec does not change. Smaller choices: the build decides and records them when they had a real alternative. Why: the user makes the major choices (`commands.md` `## Start, interview, and close routines`).
- Gate 3: a change of scope or ACs stops the build with one question. Before it asks, the build writes the question as a blocker (`Gate 3: <question>`), so the Stop hook lets the session wait. On yes: the change goes into `spec.md` under `## Amendments` with a `D-##`, then `specstral set M-### defined --approve` and `specstral set M-### building`. On a big change: stop, and the user re-runs `define`.
- Unresolved review findings become blockers in `report.md` (`review.md` `## Fixes and rounds`). Build finishes all other work and ends. The user decides each blocker: in `uat` for a milestone with UAT (fix, accept with a reason, or a backlog row), else at gate 2 in `release` (`release-and-quick.md` `## release`).
- User docs (for example the README) are updated in the build that changes the behavior they describe.
- Workspace mode: the unit's code, tests, and docs go to the client repo, on its client branch, with the push and draft PR there; its `.specstral/` files and the trace stay in the root ([workspace flow](workspace-flow.md)).
- A unit that changes UI reads `design.md` and uses the token file, when they exist. When a high-fidelity design of the current initiative exists for a screen it changes (a design-tool frame from one of its design milestones, or one the user gives for it) and the session can reach that design-tool MCP: verify exports the frame as an image, renders the built screen in a headless browser at the same size, compares the two, and fixes the deviations. HTML mockups are a guide, never compared. An older design is a record: the code is the truth (`principles.md` `## Artifacts and context`), so a later change is not a deviation. The session runs this visual check, also in `strict`. Without a reachable high-fidelity design or a browser, the checklist item records `visual check skipped: <reason>`. Why: a build drifts from the approved design, and a reviewer that reads code does not see it.
- End: with `uat: no` and the checklist closed, build sets the milestone `done`. With `uat: yes`, the next command is `uat`.
- The guard milestone does not put the test suite in pre-commit hooks. Why: the AC-test commit is red by design.

## uat

`/specstral:uat <M-###>`

Goal: the user accepts a milestone with a check that only a person can make.

- Gives the human actions: only the checks that no test, eval case, or session run proves (the kinds of the `uat` value, `## define`), each with the reason it needs a person, how to run it, and what to look at. Each other AC is named once as evidence, with the check that proves it (a test file, an eval case, or a session check with its command and result). For a mixed AC, the human action is only the part that needs a person (for example whether sample names look real), and the part that a session check proves is evidence; the session runs that check itself when no verify run recorded it (a live write: a blocker of the first message). When no check needs a person, it says so and asks one question: the open blockers that it asks (not a deploy blocker) and the acceptance, which takes effect after the fixes that the answer asks for.
- Shows the open blockers from `build`. The user decides each one (fix, accept with a reason, or a backlog row; for an `Agent:` blocker (`prompt-rules.md`), fix means: run the step again). A `Gate 3:` blocker for a major HOW choice (`## build`) is asked as that question: the answer is a `D-##` in `report.md`, with no new approval. A `Gate 3:` blocker for a live write (`principles.md` `## Safety`) is asked as that question too: on yes the session runs the write, on no it becomes a manual action. A deploy blocker is not asked: it stays open for `release` (`principles.md` `## Safety`).
- The user reports issues in the chat. Each issue is logged in `report.md` and handled:
  - A bug (AC not met, or an obvious defect): fixed in the session. When the type has tests, a failing reproduction test comes first (`review.md` `## Fixes and rounds`).
  - A small behavior or UX change (about 1 AC, no new screen): gate 3 in the session. Logged as an amendment `M-###.D-##` (re-approval, `## build`) and fixed in the session.
  - A bigger change: the user picks a new milestone (a row in the initiative `plan.md`, with its ID from `specstral new M --in I-###`) or a backlog row. The issue row in `report.md` names the new ID.
  - Design feedback on a `design` milestone (`milestone-types.md`): applied in the session, with no gate 3. Each round starts with the manual-change check (`milestone-types.md`).
- Fixes follow the build rules: tests, checks, push, CI green. In workspace mode, the human actions use the client app, and each fix is a client commit ([workspace flow](workspace-flow.md) `## uat and quick`).
- When the user accepts: `specstral set M-### done`.
