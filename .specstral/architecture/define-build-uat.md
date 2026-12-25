# Define, build, and uat

## define

`/specstral:define <M-###>`

Goal: the approved WHAT of one milestone. The rules of the command: `plugin/skills/define/SKILL.md` `## Invariants` (M-036); the AC forms by type and the `strict` `plan.md`: `plugin/references/define-variants.md` `## Invariants`; the `design` scope lines: `plugin/references/design.md` `## Define` (M-038).

- Interview + research (`commands.md` `## Start, interview, and close routines`), scaled by rigor (`work-units.md` `## Rigor`).
- Major HOW choices (the `- Major HOW choice:` line of `plugin/skills/define/SKILL.md` `## Invariants`, equal in `build-rules.md` and `implementer.md`: a new runtime dependency or external service, a change of the data model or of a stored format, a new or changed public interface), at both rigors: the interview asks each one with a real alternative that `architecture.md`, `constitution.md`, and the initiative decisions do not answer; the answer is an `M-###.D-##` row in `spec.md`, and smaller choices stay with `build`. Why: the user decides the choices that later work builds on, before the approval.
- Starts a milestone row with `specstral new M-###`, which turns the row into a `planned` `spec.md` and an index row (`cli.md` `## CLI`).
- Due rows (M-027): the first interview batch, at a first define and at a re-define, names each `## Backlog` row `(due M-###)` of the milestone, on the default branch and on the initiative branch, and asks take, keep, or reject, take recommended. A taken row's `B-###` goes in the `## Scope` of `spec.md`; the define commit removes the taken and the rejected rows from `roadmap.md` (a row that only the other branch holds stays, and the summary names it); a kept row keeps its due field. Why: the due field records where the user meant the work to go (`plugin/references/roadmap-match.md` `## Invariants`).
- Writes `spec.md`: goal (what and why: the problem and who it is for, one paragraph), scope, out of scope, ACs (`acceptance-and-tests.md` `## Acceptance criteria`), decisions (`M-###.D-##`), open questions while any are open, and the frontmatter fields `type`, `rigor`, `uat` (yes when an AC needs a check that no test, eval case, or session run can prove, always for `design`; a session check of `## build` step 5 is `no`, as `build`'s verify runs it; the kinds: `plugin/skills/define/SKILL.md` `## Invariants`). Why: a uat item that a check already proved costs the user's time, and too many of them make the user give up the process.
- Shows the user any conflict between the spec and `constitution.md`. It never resolves one silently.
- `strict`: also writes `plan.md` (HOW, tasks, test design). One approval covers both files.
- `design`: the concern scan, the design pins, and the direction pick before gate 1 (`milestone-types.md`).
- Gate 1: one question. It shows the goal, the ACs, the `uat` value (for a `no` that rests on a session check, that check), the rigor, and the `D-##` decisions; `strict` also shows the `## Approach` of `plan.md` (the shape and each choice with its reason), the tasks, and the test design. Why: an approval of choices that the user did not see is a blind yes (`principles.md` `## Human gates`). On yes, the model runs `specstral set M-### defined --approve`.
- A `defined` milestone can be re-defined: run `define` again and approve again.

## build

`/specstral:build <M-###>`

Goal: implement a `defined` milestone autonomously, with review, until the checks pass. The rules of the command: `plugin/skills/build/SKILL.md` `## Invariants`; the order and the rules of the work: `plugin/references/build-rules.md` `## Invariants` (M-036).

Start: `specstral set M-### building`. The CLI refuses if the milestone is not `defined` or `building`, or if the hash differs. If the milestone is already `building`, the session resumes from the `report.md` checklist. A changed file outside `.specstral/` that the open items do not explain is the user's: a `- Gate 3: changed files:` blocker and a stop (in the client repo: the start refusal, `workspace-flow.md`). Why: a unit commit never holds the user's own edits, and a stopped agent can leave its work uncommitted (Q-040). Who does the work depends on the rigor (`work-units.md` `## Rigor`).

Invariants (for `feature` milestones; other types follow `milestone-types.md`):

1. AC tests come first: one or more per AC, seen red, in one AC-test commit before any production code (a harness commit may come before it), recorded with `specstral set M-### building --ac-tests` and an `## AC tests` line in `report.md` (steps 3 to 5 of `build-rules.md`). Why: a runnable check before the code is what makes agent work reliable.
2. Then implement and refactor, with unit tests where `acceptance-and-tests.md` `## Test design` allows them.
3. The builder never edits an AC test. It reports a wrong AC test. Every AC-test fix is a gate-3 question; when a test writer wrote the AC tests, it proposes the fix. Why: test tampering is a real failure mode, and the AC tests define "done".
4. An approved AC change (amendment, AC-test fix, re-define) gets a new approval and a new AC-test commit with its `--ac-tests` record (`work-units.md` `## Rigor`).
5. Review (`review.md`), then verify: the real checks (tests, lint, type check, build), the DoD in `constitution.md`, `specstral check M-###` (AC traceability and tamper check), and a session check for each `feature` AC whose result shows only in a running environment that `testing.md` names; the `verify` item records its command and result, and one that could not run is a `blocker` finding (`plugin/references/build-rules.md` `## Invariants`, step 8). Why: `uat` then shows it as evidence and asks the user only what needs a person, and a `uat: no` milestone cannot close past it unseen.
6. Push only after verify is green, with the draft PR and the CI wait (step 9 of `build-rules.md`; the PR body: `plugin/skills/build/SKILL.md` `## Output`). Why: CI sees only green heads, although the AC-test commit is red. Without a remote or CI, the local checks decide. The close commit that follows gets no CI run of its own when the skip marker is safe (`git.md` `## Commits`, Q-041).

Other rules:

- `report.md` keeps a checklist: one item per AC (`lean`) or per task (`strict`), plus review and verify. The `Stop` hook continues the session when items are open and no blocker is stated (`cli.md` `## Hooks`). Why: a model can end a turn with a progress report, and the work stops there.
- Build-time decisions: the `report.md` Decisions table, same `M-###.D-##` series. A departure from a spec `D-##`, and a major HOW choice that the project files do not answer, are gate-3 questions; the answer is a `D-##` in `report.md` (a departure names the `D-##` it replaces), with no new approval (`plugin/references/build-rules.md` `## Invariants`). Why: the user makes the major choices (`commands.md` `## Start, interview, and close routines`), the spec does not change, and a new approval would need a new AC-test commit with no test to change (`work-units.md` `## States`). Smaller choices: the build decides and records them when they had a real alternative.
- Gate 3: a change of scope or ACs stops the build with one question. Before it asks, the build writes the question as a blocker (`Gate 3: <question>`), so the Stop hook lets the session wait. On yes: the change goes into `spec.md` under `## Amendments` with a `D-##`, then `specstral set M-### defined --approve` and `specstral set M-### building`. On a big change: stop, and the user re-runs `define`.
- Unresolved review findings become blockers in `report.md` (`review.md` `## Fixes and rounds`). Build finishes all other work and ends. The user decides each blocker: in `uat` for a milestone with UAT (fix, accept with a reason, or a backlog row), else at gate 2 in `release` (`release-and-quick.md` `## release`), or before it in a `uat` that the user runs on the `done` milestone (`## uat`).
- User docs (for example the README) are updated in the build that changes the behavior they describe.
- Workspace mode: the unit's code, tests, and docs go to the client repo, on its client branch, with the push and draft PR there; its `.specstral/` files and the trace stay in the root ([workspace flow](workspace-flow.md)).
- A unit that changes UI reads `design.md` and uses the token file, when they exist. Verify runs a visual check against a high-fidelity design of the current initiative, run by the session, also in `strict`: `plugin/references/visual-check.md` `## Invariants`. HTML mockups are a guide, never compared, and an older design is a record: the code is the truth (`principles.md` `## Artifacts and context`). Without a reachable design or a browser, the checklist item records `visual check skipped: <reason>`.
- End: with `uat: no` and the checklist closed, build sets the milestone `done`. With `uat: yes`, the next command is `uat`.
- The guard milestone does not put the test suite in pre-commit hooks. Why: the AC-test commit is red by design.

## uat

`/specstral:uat <M-###>`

Goal: the user accepts a milestone with a check that only a person can make. The rules of the command: `plugin/skills/uat/SKILL.md` `## Invariants` (M-036); the design feedback: `plugin/references/design.md` `## UAT`; the bigger change: `plugin/references/review-uat.md` `## Invariants` (M-038).

- Gives the human actions: only the checks that no test, eval case, or session run proves (the kinds of the `uat` value, `## define`); each other AC, and the part of a mixed AC that a check proves, is named once as evidence with its check. When no check needs a person, it asks one question: the open blockers and the acceptance. Why: a uat item that a check already proved costs the user's time.
- Shows the open blockers from `build`. The user decides each one (fix, accept with a reason, or a backlog row; for an `Agent:` blocker (`prompt-rules.md`), fix means: run the step again). A `Gate 3:` blocker for a major HOW choice (`## build`) is asked as that question: the answer is a `D-##` in `report.md`, with no new approval. A `Gate 3:` blocker for a live write (`principles.md` `## Safety`) is asked as that question too: on yes the session runs the write, on no it becomes a manual action. A deploy blocker is not asked: it stays open for `release` (`principles.md` `## Safety`).
- The user reports issues in the chat. Each issue is logged in `report.md` and handled:
  - A bug (AC not met, or an obvious defect): fixed in the session. When the type has tests, a failing reproduction test comes first (`review.md` `## Fixes and rounds`).
  - A small behavior or UX change (about 1 AC, no new screen): gate 3 in the session. Logged as an amendment `M-###.D-##` (re-approval, `## build`) and fixed in the session.
  - A bigger change: the user picks a new milestone (a row in the initiative `plan.md`, with its ID from `specstral new M --in I-###`) or a backlog row, whose text ends with ` Source: user.`; the row of a decided blocker has no such text (M-042 D-02). The issue row in `report.md` names the new ID, or the ID of the open row that already holds the idea.
  - Design feedback on a `design` milestone (`milestone-types.md`): applied in the session, with no gate 3. Each round starts with the manual-change check (`milestone-types.md`).
- Fixes follow the build rules: tests, checks, push, CI green. In workspace mode, the human actions use the client app, and each fix round is one client commit ([workspace flow](workspace-flow.md) `## uat and quick`).
- When the user accepts: `specstral set M-### done`.
- A `done` milestone (Q-043): the user can also run `uat` on one, before the release, to try it by hand. The rules: `plugin/references/uat-done.md` `## Invariants`. Why: a small bug found by hand then needs no new milestone.
  - The first message shows the open blockers, and one thing to try by hand for each AC that no later AC supersedes, also for an AC that a test proves, with no limit on the list (D-06, D-07). It changes no file and no state. Why: the user asks for this `uat` on purpose, and a try that finds nothing must not block the release (D-01).
  - The first bug that the user reports, small change that the user approves, or blocker that the user wants fixed reopens the milestone (`work-units.md` `## States`), and each reported issue gets its log line at once, so a stopped session loses none. The fix rules above hold (a `docs` or `guard` milestone has no tests: its checks prove the fix, `milestone-types.md`), a `## Backlog` row that holds the issue leaves with the fix, and the milestone is `done` again only after the user accepts again.
  - When the milestone cannot be reopened, `uat` fixes nothing, and names the reason and the next command, which carries the issue as its text. While another milestone is `building`, it also offers to save the issue as a `## Backlog` row that names the milestone, with no due field, and writes it only after a yes (D-05). Why: a bug that only the chat holds is lost, and a row due at the other milestone would show at once with a `define` for it.
