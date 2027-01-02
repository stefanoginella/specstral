# Work units

## Hierarchy

```
Project (the repo root)
├── Initiative I-###
│   └── Milestone M-###
│       └── Task T-##   (strict only)
└── Quick Q-###
```

## Units

**Initiative `I-###`**

- A releasable effort: a full feature or a full first implementation.
- SemVer bump: minor or major (`git.md` `## Versioning`).
- 1 milestone is fine. Soft warn at ~12 milestones (M-041 D-04): offer a split. The extra milestones become a new initiative in `roadmap.md` (Next or Later). This is the only overflow method.
- One initiative is `active` at a time. `specstral new I` refuses while another initiative is `active`, or while an unmerged `i-*` branch exists.

**Milestone `M-###`**

- A significant step of an initiative. One `build` session builds it.
- Soft warn at ~12 ACs or ~15 tasks, a `design` milestone included (M-041 D-02, D-06, D-07). Why: the unit records show no strain at the old caps of ~8 ACs and ~10 tasks, and findings follow rigor and domain, not the AC count ([R-011](../research/R-011-unit-sizes.md)).
- The first `feature` milestone of an initiative is a thin end-to-end slice (its main path, plus only the edge cases it needs to be usable), with no AC number of its own: the milestone cap holds for it (M-041 D-03); the other edge cases come later.
- Has a type (`milestone-types.md`) and a rigor (`## Rigor`). The two fields are separate.

**Task `T-##`**

- A unit of work in a `strict` milestone. `lean` milestones have no tasks: the implementer plans the work itself and `report.md` lists what it did. Why: Claude 5.5 models do long multistep work well when they get the full spec up front.

**Quick `Q-###`**

- A small change to released work: a minor feature, a fix, an issue. Too small for an initiative.
- SemVer bump: patch or minor. Default rigor: `lean`.
- Type: `feature` (default), `docs`, or `guard` (same meaning as for milestones, `milestone-types.md`).
- Routing rules: `release-and-quick.md` `## quick`.

## States

Only the CLI writes states (`specstral set`). It refuses transitions in the wrong order.

| Unit | States | Main file (holds the status) |
|---|---|---|
| Initiative | `active` → `released` | `initiatives/I-###-slug/plan.md` |
| Milestone | `planned` → `defined` → `building` → `done` (→ `building`: a reopen, below) | `initiatives/…/milestones/M-###-slug/spec.md` |
| Quick | `planned` → `defined` → `building` → `done` → `released` | `quick/Q-###-slug.md` |

Initial states (written by `specstral new`): initiative `active`, milestone `planned`, quick `planned`. A milestone row (`file-contracts.md` `## Frontmatter and section contracts`) has no status field: it is `planned`.

Transition rules:

- `planned`: editable. A `planned` milestone is a row in `## Milestones` of the initiative `plan.md` (ID, slug, type, rigor, goal, scope sketch), with no folder, until `define` starts it. `define` creates the folder and a `planned` `spec.md` from the row (`specstral new M-###`), and the row becomes an index row that keeps only the ID and the slug. Why: a milestone fact lives in one place, its row until `define`, then its `spec.md` (`principles.md` `## Artifacts and context`).
- Approval hash: `spec_hash` is a sha256 of the frozen part of the unit. Milestone: `spec.md` without the CLI-owned fields (`file-contracts.md` `## Frontmatter and section contracts`). Quick: the `title` and `type` fields and the `## Spec` section of `Q-###.md`. Why: the quick file also holds the build record, which changes during the build, and a rigor change during a quick changes who does the work, not the WHAT (`release-and-quick.md` `## quick`).
- Approval has one path: `specstral set <ID> defined --approve`. The model runs it only right after the user's yes at gate 1 or gate 3, for a change that the user asked for in `uat`, or for an accepted change, whose amendment line says that no question was asked (`define-build-uat.md` `## build`, Q-047). It records a new hash, and it refuses while the spec has open questions (`file-contracts.md` `## Frontmatter and section contracts`). It is allowed from `planned`, `defined` (re-define), and `building` (amendment or re-define).
- `building` needs `defined` (or `building`, for a resume; or a `done` milestone, for a reopen, below) and a matching hash. Every other `set` on a `defined` or `building` unit also verifies the hash and refuses on a mismatch. Why: edits after approval are caught at every step, also on resume.
- `--ac-tests` (with `building`) adds the current commit, or the commit that `--commit <sha>` names, to the unit's AC-test commits, only when the tamper check would accept it: one plain commit of test files only, in the history of HEAD, and not yet recorded (`cli.md` `## CLI`). It is allowed once per approval. Why: a new AC-test commit needs a new approval, so each change of an AC test leaves an amendment in the spec, which the review and the `release` list read (`define-build-uat.md` `## build`, Q-047).
- Milestone or quick `done` needs no open checklist items, a row for each saved Medium, High, or Critical finding ([review results](review-results.md)) and for each failed check of the newest checker result ([worker results](worker-results.md)), and a passing tamper check. A `feature` unit also needs an AC-test commit recorded under its current approval. Why: an amendment needs new AC tests (`define-build-uat.md` `## build`), and a build that skips the AC-test commit passes a tamper check with no commits. Open blockers are allowed; they are decided in `uat` or at gate 2 (`define-build-uat.md` `## build`).
- Reopen (Q-043): `specstral set M-### building` takes a `done` milestone back to `building`, so that `uat` can fix what the user finds by hand before the release (`define-build-uat.md` `## uat`). It writes only the state: `spec_hash` and `ac_test_commits` stay, so an unchanged spec needs no new approval and no new AC-test commit. Else it changes nothing, and the refusal names the reason and the next step. It needs all of these:
  - The type is `feature`, `guard`, or `docs` (Q-043 D-04). Why: after `done`, the code is the truth for a design, and a `spike` has nothing to try.
  - The initiative is `active`. Why: released work changes through a quick or a new initiative.
  - No other milestone of the initiative is `building` (Q-043 D-02). Why: both share one branch, and the AC tests of an unfinished milestone can be red by design, so the checks of a fix would fail. So also after the reopen: while a reopened milestone of the initiative is `building`, `specstral set` refuses to start another one, and a reopened `defined` one goes back to `building` only when no other is.
  - The spec matches the approval hash. The next step is to undo the edit: a `done` milestone takes no new approval.
  - A `feature` milestone passes the tamper check (`cli.md` `## CLI`). The next step is to undo an uncommitted change; for a committed one, a new milestone.
  - In workspace mode, the start refusals of `workspace-flow.md` `## The start` pass.
- A quick has no reopen. Why: it is small, and a new quick changes it after the release.
- A reopened milestone is one that is `defined` or `building` while a commit in the history of the current branch holds its `spec.md` as `done`. It goes back to `done` by the same rules as every milestone, only through `uat`, after the user accepts again. Why: the history already holds the fact, so no new field can go stale.
- Initiative `released` needs all its milestones `done`. Quick `released` needs `done`.
- Roadmap Next and Later items are rows, not folders, until `plan` starts them.

## IDs

- Global IDs, unique in the project, 3 digits (they grow past 3 digits when needed): `I-###`, `M-###`, `Q-###`, `R-###` (research), `B-###` (backlog row).
- Local IDs, unique in their unit, 2 digits: `D-##` (decision), `T-##` (task), `AC-##` (acceptance criterion), `F-##` (review finding).
- Full form: `M-###.T-01`, `Q-###.F-02`. Initiatives have only local `D-##`: `I-###.D-03`.
- The CLI allocates global IDs (`specstral new`). Why: branches and worktrees can allocate at the same time.
- The session numbers local IDs in sequence; `specstral result add` numbers the findings that an agent of a unit review saves ([review results](review-results.md)). Parallel subagents never number IDs. Why: parallel numbering gives duplicates, and the command gives each number under a lock. `check` fails on duplicate global and local IDs.
- No other ID schemes.

## Rigor

Rigor sets how much process a milestone gets. It changes who does the work (models, number of agents, lenses, artifacts). It does not make prompts longer.

- Levels: `lean` and `strict`. Default `lean` (in `config.yaml`). Set per milestone or quick in its frontmatter. No rigor per initiative.
- `plan` proposes a rigor for each milestone. It proposes `strict` when the milestone touches a high risk in the `testing.md` risk table (P×I ≥ 6) or a sensitive path in `constitution.md`. The user approves the rigor with the spec in `define`.

| Setting | `lean` | `strict` |
|---|---|---|
| Interview + research (`commands.md` `## Start, interview, and close routines`) | a smaller tree (`define`: usually 2-4 batches) | a deeper tree: failure modes, limits, risks, sensitive paths; + prior art |
| Artifacts | `spec.md`, `report.md` | + `plan.md` with a test design section; approved with the spec |
| Tasks | none | `T-##` |
| Who builds | the session orchestrates: one test writer, one implementer for all AC items (over 8 ACs: one per group of at most 8 AC items, in build order, one after another; M-041 D-14), one implementer per fix round (review, `uat`, a failed check, or red CI); a quick whose code change takes a handful of tool calls (one AC whose change edits one existing source file and its test), and a `design` or `spike` unit, stay with the session | the session orchestrates: test writer, implementer per task, verify agent (agent `checker`) |
| Who explores the code ([code map](code-map.md)) | 1 `explorer` in a `feature`, `guard`, or `docs` milestone and in a quick with 4 or more ACs; else the session | the same |
| AC tests | the test writer, first (the session, in a quick of a handful of tool calls) | the test writer, first |
| Verify | the session runs the checks | the verify agent |
| Who runs the review and its fix rounds ([review lead](review-lead.md)) | the `review-lead`; the session in a quick of a handful of tool calls, and in a `design` milestone | the `review-lead`; the session in a `design` milestone |
| Review lenses | 1 combined lens agent; + a security lens on sensitive paths; + an agent instructions lens on a diff of prompts (`review.md` `## Lens selection`) | core + relevant lens agents (`review.md` `## Lens selection`) |
| Merger (unit reviews with 2 or more findings that can be grouped, [finding groups](finding-groups.md)) | 1 per review step | 1 per review step |
| Verifiers | 1 per High or Critical finding without confidence `high` | 1 per Medium+ finding; panel of 3 for High and Critical |
| Agent role (`project-files.md` `## config.yaml`) | `lean`; `strict_deep` for the verifiers; `review_lead` for the lead | `strict`; `strict_deep` for the security lens and the panels; `review_lead` for the lead |

Why `lean` orchestrates too (Q-017): a `lean` session that wrote the code itself filled its context (340k to 500k tokens in this repo's builds), and the fallback implementer never ran. One agent per sizeable part keeps each chain of work in one context and the session small; a change of a handful of tool calls costs less than a fresh context. The review stays a separate agent, because a fresh context finds what the author missed.

A `strict` quick gets the `strict` column, except `plan.md` and tasks: its checklist has one item per AC. Its interview keeps the quick's batch cap (`release-and-quick.md` `## quick`). Why: a quick has at most 6 ACs, and `strict` has one meaning.

The `strict` verify agent also re-runs the AC tests at each recorded AC-test commit and sees them fail. A later AC-test commit whose tests pass with the code already there (for example an approved AC-test fix) records `green: <reason>` as its failure summary; only then the verify agent accepts a green run. Why: an AC test that passes before the code proves nothing, and a fix of a wrong test can meet correct code.

Invariants at both levels:

- Constitution and safety rules apply.
- The user approves the WHAT (goal + ACs).
- Feature code has at least one test per AC. A real check (tests, build, or type check) runs before work is done.
- CI green. No secrets.
- IDs and states only through the CLI.

Unit-test TDD is optional. Unit tests are written where `acceptance-and-tests.md` `## Test design` allows them. No forced red-green ritual. Why: forced TDD in agent loops costs much more tokens with no measured quality gain. The AC tests written first are the part that works.

