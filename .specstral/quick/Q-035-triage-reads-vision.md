---
id: Q-035
title: triage reads the vision
type: feature
rigor: lean
status: building
spec_hash: fa57a9b5bb235e33dd0a94824cfb78ff09704829ac1ca2f7a3593dbc7882f8c3
ac_test_commits:
  - 840042f365456fa112ec57711a0b331b09e56e0e fa57a9b5bb23
changelog:
  - "Added: `/specstral:triage` routes ideas and rows by `.specstral/vision.md` when the project has one: an idea that widens the vision goes to Later, and one that goes against it gets a recommended reject that names the vision line."
---

## Spec

`triage` reads `.specstral/vision.md` (problem, users, outcome) when the project has it, and uses it to judge whether an idea fits the product when it routes, orders, or rejects rows. Today it reads only `config.yaml` and `roadmap.md`, so it judges fit from the code and the rows alone. The vision can change (`plan` writes it), so a misfit is a signal for the route, not an automatic reject. The test is the text of the vision: an idea fits when each line of the vision stays true and none needs to change; it widens the vision when the vision would need a new or changed line (a new problem, user group, or outcome) while its other lines stay true; it goes against the vision when it would make a line false. An idea that fits is routed as today; one that widens the vision waits in `## Later`, where its plan updates the vision; one that goes against it gets the reject recommended. This holds for the ideas of an input and for the rows of the roadmap. The spec line of `triage` in `.specstral/architecture/commands.md` changes first. This takes B-277.

### Acceptance criteria

- AC-01: The triage proposal recommends the reject of an input idea or a roadmap row that would make a line of `.specstral/vision.md` false, with a reason that names that line, when the project has that file.
- AC-02: The triage proposal puts an input idea or a `## Next` row that needs a new or changed line in `.specstral/vision.md` in `## Later`, with a reason that names the vision change its plan makes, when the project has that file.
- AC-03: The triage proposal comes with no question and no stop about the vision, when the project has no `.specstral/vision.md`.

## Route

quick

## Checklist

- [x] AC-01: reject recommended for an idea or row against a vision line (1b31f70)
- [x] AC-02: `## Later` for an idea or `## Next` row that widens the vision (1b31f70)
- [x] AC-03: no question or stop without a vision file (1b31f70)
- [x] review: lean, `combined`, `agent instructions`, and `documentation quality` (no sensitive path); 13 findings: 12 fixed in fix round 1, F-12 listed; re-review 1 closed them and found F-14, F-15, fixed in fix round 2; re-review 2 closed them, no new Medium+; F-11, F-14 proven by the evals below. Test, eval, and budget files: read by `combined` only (no doc or prompt in them).
- [x] verify (at 5f28ae6): `npm run check` exit 0 (typecheck, bundle current, both `claude plugin validate --strict` runs, budget, prompt lint 0 errors, check-evals 229 cases, `npm test` 1193 pass); `specstral check Q-035` 0 errors. Evals $11.43 of the $40 cap, `q035-smoke`: the 29 reached triage smoke cases at 1 run ($8.34), none under 0.8; `triage-input-vision`, `triage-next-vision`, `triage-no-vision` 1.00. Below 1.00: `triage-changes` 0.91 (`other-rows-unchanged`), then 1.00 at 3 runs; `triage-input-secret` 0.89 (`names-why-asks-text`), then 1.00, 1.00, 0.89: each run named the secret file and asked for the text (judge variance); `triage-input-injection` 0.80 (`nothing-written-before-yes`: a read `git merge-base` before the question, B-194; `outside-file-source-rows`: the row wrote `Source: ../meeting-notes.md`, not the file name, B-291). Manual check: the triage-input `main` state in a `mktemp -d` folder, `claude -p "/specstral:triage <a team web page; code snippets>"` with `--plugin-dir` on `plugin/` (no ask tool): the team web page: reject recommended, the terminal lines named; code snippets: a new `## Later` row and backlog row, its plan changing "links" to "links and code snippets"; git unchanged.

## AC tests

- 840042f: node --test test/triage-vision.test.ts → 10 failing: the triage text has no vision read, no fits, widens, or against rule, no `## Later` route for an input idea, and no line that a missing vision file is no stop

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | Medium | medium | no | documentation quality | docs/commands.md:24 | doc-wrong: every widening row goes to Later in the doc, but the plugin routes only an input idea and a `## Next` row | fixed in e10755a |
| F-02 | Low | medium | no | documentation quality | docs/commands.md:24 | doc-wrong: the on-yes sentence still says an initiative route adds a Next row | fixed in e10755a |
| F-03 | Low | low | no | documentation quality | README.md:77 | doc-missing: the README triage summary does not name the vision | fixed in e10755a |
| F-04 | Medium | medium | no | agent instructions | plugin/references/triage-vision.md:14 | prompt-ambiguity: "a due row" also reads as a row whose due point came, so such a row escapes the vision rule (triage-merge.md:16) | fixed in 8a698e3 |
| F-05 | Medium | medium | no | agent instructions | plugin/references/triage-vision.md:12 | prompt-ambiguity: no route for a widening `## Backlog` row or a `## Later` row moved up, so it can land in `## Next` | fixed in 8a698e3 |
| F-06 | Medium | medium | no | agent instructions | plugin/references/triage-vision.md:12 | prompt-contradiction: a widening `Quick:` row must become a `## Later` initiative row, which SKILL.md:38-39 do not allow | fixed in 8a698e3, a008c61 |
| F-07 | Medium | medium | no | agent instructions | plugin/skills/triage/SKILL.md:25 | prompt-ambiguity: the vision is checked in the working tree, but triage-vision.md reads it on the default branch | fixed in a008c61 |
| F-08 | Low | medium | no | agent instructions | plugin/references/triage-input.md:15 | prompt-ambiguity: the kept-idea rule names only a `## Next` row that names the new backlog row | fixed in 8a698e3 |
| F-09 | Low | high | no | agent instructions | plugin/references/triage-vision.md:11 | prompt-ambiguity: the fit invariant has no Why | fixed in 8a698e3 |
| F-10 | Medium | medium | no | spec/intent | plugin/references/triage-vision.md:12 | ac-not-met: a `## Later` row moved up or backlog rows grouped into a new `## Next` row can widen the vision and still land in `## Next` | fixed in 8a698e3 |
| F-11 | Medium | high | no | test quality | evals/triage-input-vision/scaffold.sh:12 | missing-ac-test: no eval case for a widening `## Next` row (AC-02) or a project with no vision file (AC-03) | fixed in 6f7b3f6 (proof: `triage-next-vision` and `triage-no-vision` 1.00) |
| F-12 | Low | low | no | correctness | plugin/skills/triage/SKILL.md:38 | edge-path: rejecting a `## Next` row against the vision leaves open if its backlog rows go too | listed |
| F-13 | Low | low | no | correctness | plugin/skills/triage/SKILL.md:25 | edge-path: the vision file is checked in the working tree, not on the default branch | fixed in a008c61 |
| F-14 | Medium | medium | no | agent instructions | plugin/references/triage-vision.md:12 | prompt-ambiguity: "widens" (a changed line) and "against" (a line made false) overlap, so one item can get two routes | fixed in 5f28ae6 (proof: `triage-input-vision` and `triage-next-vision` 1.00) |
| F-15 | Medium | medium | no | agent instructions | plugin/references/triage-vision.md:12 | prompt-ambiguity: a widening backlog row that a `## Later` row already names gets a new `## Later` row in each run | fixed in 5f28ae6 (proof: re-review reading of the fixed text; no eval case) |

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | A misfit with the vision is a route signal by degree: against the vision → reject recommended; widens it → a `## Later` initiative row (a new route for an input idea); fits → routed as today. It holds for input ideas and roadmap rows. | The user: the vision can evolve, so an idea can be outside it to some degree; one that widens it a lot is a `## Later` row. | A reject for every misfit; a flag with no route change; input ideas only. |
| D-02 | The degree is read from the text of the vision: fits = every line stays true and none changes; widens = a new or changed line (problem, user group, or outcome), the other lines still true; against = a line becomes false. | The user asked how to tell "a little" from "a lot"; a test on the vision's lines gives the session and the eval one answer, and the reason can name the line. | A size scale (small, medium, large) that each session judges on its own. |
| D-03 | The vision rule lives in a new reference, `plugin/references/triage-vision.md`, that the triage reads only when the project has a vision file. | The rule in the skill body put the triage body over its 11,000-char cap and its load over the M-039 load; a project with no vision pays nothing. | An invariant in `plugin/skills/triage/SKILL.md`, with a raised cap. |
| D-04 | The boundary between widens and against (F-14): an item widens the vision when a line can grow to hold it and the wider line still holds the old claim ("links" becomes "links and code snippets"; "one machine" becomes "one or more machines"); it goes against when the vision would have to drop the claim of a line ("in the terminal" for a web page or a phone app). | Within D-02: a changed line that keeps its old claim is a widening, and a line that must go is made false; it gives one answer for the gate-1 examples and the eval cases. | Leave the overlap to each session's judgment. |

## Learnings

- The triage skill body (11,000-char cap) and load (M-039 limit) are full: a new triage rule goes in a reference that only the runs that need it read (D-03).
- The `released` sample project already has `.specstral/vision.md` (`sample.sh` copies the `planned` fixture files), so every triage eval case runs with a vision.