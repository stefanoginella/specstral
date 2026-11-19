---
id: M-006
title: review gaps
type: feature
rigor: lean
uat: yes
status: building
spec_hash: e966a857c9027060b676ef880996c4e244d546685dabd266459966f4b0bb9c92
ac_test_commits:
  - c4dc8594068e6dc3bd06294c73a6b4fff3ea0057 4a76eb9202ed
  - 11436917b1e75d35c3d179606296870ea5c43399 e966a857c902
---

## Goal

The review pipeline of `build`, `quick`, and `uat` has 4 gaps, and the review command of the whole-repo review initiative will build on it. A `lean` diff of prompts gets no agent-instructions reviewer. A re-review can call a fix closed when the check that proves it did not run: M-003 F-01 reopened after fix round 1, and the round-2 re-review said "closed" with no eval run. A re-review never adds the `security` reviewer, also when the fix diff touches a sensitive path. A `lean` High or Critical finding without confidence `high` is rejected with no verifier. This milestone closes the 4 gaps for each Specstral user, and adds the orientation line of `AGENTS.md` for the sessions of this repo (I-003 D-07).

## Scope

- The spec first: `architecture/review.md` (`## Lens selection`, `## Pipeline`, `## Fixes and rounds`), the rigor table of `architecture/work-units.md`, and the role table of `architecture/project-files.md` `## config.yaml`. Then `plugin/references/review.md`, `plugin/agents/reviewer.md`, the fix review line of `plugin/skills/uat/SKILL.md`, and the role comments of `plugin/templates/config.yaml`.
- (1) `lean`, every unit type but `design`: 1 more `reviewer` with the lens set `agent instructions`, role `lean`, when the diff changes prompts, skills, agent files, `AGENTS.md`, or `CLAUDE.md`, like the `security` add-on (D-01, D-04).
- (2) A re-review names the check that proves each fix. When that check has not run since the fix, the re-review returns "closed in text, not proven: <check>", not "closed". The session runs the check when it can, before the next round or at verify; a check that did not run by the end is a blocker (D-03). The `## Findings` result text stays as it is (D-05).
- (3) A re-review and a `uat` fix review add the `security` reviewer when the fix diff touches a sensitive path of `constitution.md`, in both rigors, for the unit types whose first review adds it: `feature` and `guard` units and quicks (D-04). Role: the role of the first review's `security` reviewer (`lean`; `strict_deep` in `strict`).
- (4) `lean`, every unit type: 1 `verifier`, role `strict_deep`, method "any", for each High or Critical finding without confidence `high`, in place of a rejection. `plausible` votes get a reproduction test first, as in `strict` (D-01, D-02).
- The orientation line under `## Product` in this repo's `AGENTS.md` (I-003 D-07), with the text of the I-003 milestone row.

## Out of scope

- New lenses, and a change to the `strict` verifier panels (I-003 row).
- The `/specstral:review` command and its whole-repo baseline: the whole-repo review initiative (I-003 D-08).
- An agent-instructions reviewer in re-reviews and `uat` fix reviews: the re-review checks the fix of each finding, also an agent-instructions finding, with its own lens set.
- A `lean` verifier for a Medium finding without confidence `high`: it stays rejected with a reason.
- A `security` reviewer for a `docs` or `design` unit on a sensitive path (D-04).
- This repo's own `config.yaml` comments: the setup rerun of I-003 D-05 writes them from the template.

## Acceptance criteria

- AC-01: Build spawns 1 more `reviewer` with the lens set `agent instructions`, at the model and effort of the `lean` role, next to its first-review reviewer, when the diff of a `lean` unit that is not `design` changes a prompt, skill, agent file, `AGENTS.md`, or `CLAUDE.md`; and spawns none when the diff changes none of them.
- AC-02: Build spawns 1 `verifier` at the model and effort of the `strict_deep` role for each High or Critical finding without confidence `high`, and the finding's `## Findings` row ends `fixed in <commit>` after a `confirmed` vote or `rejected: <cited code or spec line>` after a `refuted` vote, never a rejection for missing evidence, when the review of a `lean` unit returns such a finding.
- AC-03: The finding's `## Findings` row ends `fixed in <commit> (red: <failure>)` when the session's reproduction test ran red, else `blocker` with a `- F-##:` line in `## Blockers`, when the `lean` verifier votes `plausible`.
- AC-04: The finding's `## Findings` row ends `fixed in <commit>` when the check passes, and the finding goes to the next fix round when it fails, when a re-review returns "closed in text, not proven: <check>" for a fix and the session can run that check (for example an eval under the unit's cost cap).
- AC-05: The finding's `## Findings` row ends `blocker`, and `## Blockers` holds `- F-##: closed in text, not proven: <check> did not run`, when the check that proves a fix did not run by the end of the build (for example a manual check that only the user can run).
- AC-06: Build spawns 1 `reviewer` with the lens set `security` next to the re-review reviewer, at the model and effort of the first review's `security` reviewer (`lean`, or `strict_deep` in `strict`), when the fix diff of a `feature` or `guard` unit or a quick touches a sensitive path of `constitution.md`; also in a `uat` fix review.
- AC-07: The `config.yaml` that setup writes names the agent-instructions reviewer in the comment of the `lean` role and the `lean` verifier of a High or Critical finding in the comment of the `strict_deep` role, when setup writes it (first run, or a rerun).
- AC-08: A reader of this repo's `AGENTS.md` finds under `## Product` the line that the product spec and the project are one repo: `.specstral/architecture.md` and its area files describe the plugin in all projects, `plugin/` implements it, and `constitution.md`, `testing.md`, and `config.yaml` are the rules of this repo only, with its Why.

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | The `lean` agent-instructions reviewer runs on the `lean` role; the `lean` verifier on the `strict_deep` role. The `config.yaml` template comments of both roles name them | The user's pick: a High or Critical verdict gets the deepest model, and the reviewer matches the `lean` security add-on | Both `lean`; both `strict_deep` |
| D-02 | The `lean` verifier uses the method "any". A `plausible` vote: the session writes a reproduction test first; red: fix; no red test: blocker | The user's pick: the `strict` rule (`architecture/review.md` `## Fixes and rounds`), so one rule covers both rigors and no code ships for a defect that may never happen | `plausible` → fix; `plausible` → blocker; method reproduce only |
| D-03 | A re-review fix that is "closed in text, not proven": the session runs the named check before the next round or at verify (an eval under the unit's cost cap). Pass: `fixed in <commit>`; fail: open again; not run by the end (for example a manual check only the user can run): result `blocker` and `- F-##: closed in text, not proven: <check> did not run` | The user's pick: M-003 F-01 was proven only by an eval run, and a blocker is how the user decides | A blocker after round 2 with no extra run; a `listed` result |
| D-04 | The `lean` agent-instructions add-on runs for every unit type but `design` (also `docs`: it can change `AGENTS.md` or `CLAUDE.md`). The re-review `security` reviewer follows the first-review rule: `feature` and `guard` units and quicks, not `docs` or `design`. The `lean` verifier applies to every `lean` unit | The user's pick: an agent reads a prompt in a docs diff the same way, and review and re-review keep one security rule | Both for `feature` and `guard` only; both for every type but `design` |
| D-05 | A fix that a named check proved keeps the result `fixed in <commit>` | The user's pick: proven is the normal case, an unproven fix is a blocker (D-03), and the `## Findings` result list stays as it is | `fixed in <commit> (proven: <check>)` |

## Amendments

- D-07: AC-06 gets one more test, the `lean` build re-review: a fix diff that touches a sensitive path adds the `security` reviewer at the `lean` role (review finding F-04). The user's yes at gate 3.
