# Phase 8 brief

## Spike results
- Headless render of a mockup (host, macOS): `"<Chrome>" --headless --window-size=800,500 --screenshot=<png> file://<mockup>` renders an HTML file that loads the code token file by a relative path (`../../web/tokens.css`). The Read tool shows the PNG. No install. → The render check and the visual check (spec §3.3, §4.7) use a browser that is already there; with none, they are skipped with a reason.

## Decisions
The product rules are in spec §3.3 (design), §3.7 (design AC), §4.7 (UI units and the visual check), §4.8 (design feedback), §5.2 (design lenses). The decisions below are method.

| Decision | Why | Rejected alternative |
|---|---|---|
| New `references/design.md`, read only for a `design` milestone or a unit that changes UI (like `explore.md`): directions, mockups, token file, `design.md`, render and visual checks, browser order, the `uat` pick. | `plan` is 9.2k; the skill body cap is 10k (hard). Most sessions have no UI. | Inline in each skill: over the cap, loaded for no reason. |
| Browser order: a browser tool of the session (MCP), the project's Playwright, then a Chrome, Chromium, or Edge binary with `--headless --screenshot`. Never install one. | Spike: a host browser works with no install. | `npx playwright install`: a download outside the project, and a new dependency. |
| Visual check runs in verify (build-rules step 8), by the session. | Lenses are read-only and run the project only through its tests (spec §5.1). | The UI/a11y lens renders the screens. |
| Reviewer lens set `design` = spec/intent + UI/a11y. `strict` uses the 2 single-lens sets. | One name in the brief, like `combined`. | A list of lens names in the brief. |
| `templates/design.md` with sections `## UX`, `## Direction`, `## Directions` (only until `uat` picks), `## Do and don't`, `## Tokens` (roles, rationale, the token file path; no values), `## Screens` (`- <screen>: <mockup path>`). `CAPS.design` gets `template: 'design.md'`. | Spec §7.1: each file has a template with its cap. The screen list is what define and the visual check read. | No template: `build` invents the sections each time. |
| `architecture.md` template, `## Token file` comment: `plan` writes the path with the first design milestone; CSS custom properties by default. | Spec §3.3. `build` and the graders need the path before the build. | `build` picks the path. |
| Fixture states on the bookmarks project, with a planned local web page (`bookmarks serve`): `design-planned` (setup + the bookmarks code on `main`; I-001 on `i-001-bookmarks-cli` with M-001 `look` design stub, M-002 `web-list` feature stub, `architecture.md` `## Token file`: `web/tokens.css`), `design` (+ M-001 approved, `uat: yes`), `design-built` (+ M-001 built: 2 directions `calm` and `bold`, `web/tokens.css`, `design.md` with `## Directions`, report checklist closed, still `building`). | One fixture serves most cases (tests.md). `guard` is the pattern. | A new web fixture project. |
| After the pick, `uat` rewrites the relative token link of the moved screens; the render check proves it. | The folder depth changes. | Keep `directions/<slug>/`: the path names a dead choice. |

## Slices
1. `feat(templates): add the design.md template`: `templates/design.md` (sections above, cap comment 8,000 chars ≈ 100 lines), `CAPS.design.template`, the `## Token file` comment in `templates/architecture.md`. Rebuild `plugin/bin/specstral`. Files: `plugin/templates/design.md`, `plugin/templates/architecture.md`, `src/caps.ts`, `plugin/bin/specstral`, `test/templates.test.ts`. Proven by: `check` passes on the design template (templates test); `npm run check`.
2. `feat(skills): plan a design milestone before the first UI one`: replace the "UI is also `feature` in this version" bullet with a `design` type bullet (spec §3.3: before the first UI milestone when no `design.md` exists; a new UI surface that `design.md` does not cover; the token file path in `architecture.md`). Point to `references/design.md` only if a rule needs it. Files: `plugin/skills/plan/SKILL.md`, `evals/plan-design/`. Proven by: smoke `plan-design`.
3. `feat(skills): define design milestones`: design AC format (spec §3.7) in the AC bullet; the UX interview for a design stub (users and main tasks, screens and states, the feel, references the user likes, a11y needs, the token file path); `uat: yes` always for `design`; a feature with UI reads `design.md` and names its screens from `## Screens`. Fixture state `design-planned`. Files: `plugin/skills/define/SKILL.md`, `evals/_fixture/sample.sh`, `evals/_fixture/design-planned/`, `evals/define-design/`, `docs/dev/tests.md` (states list), `test/fixture.test.ts` if the state needs a test. Proven by: smoke `define-design`.
4. `feat(references): build design milestones`: `references/design.md` (build part: directions the first time, distinct in layout, type, and color; mockups per AC screen and state, loading the token file; `design.md` from the template; design-tool MCP when available; verify reads each mockup and renders it per the browser order). `build-rules.md`: `design` in the non-feature list (steps 3-5 skipped, step 6 holds the work, step 8 the render check). `build/SKILL.md`: drop the design stop and its stop-and-ask item; read `references/design.md` for a design milestone. `review.md`: design lens rule (spec §5.2), also for re-reviews. `agents/reviewer.md`: lens set `design`; the spec/intent lens checks that `design.md` copies no token values and that the mockups load the token file. Fixture state `design`. Files: those, `evals/build-design/`. Proven by: smoke `build-design`; prompt lint.
5. `feat(skills): iterate a design milestone in uat`: `uat/SKILL.md`: human actions for a design milestone (open the mockups; the first time, pick a direction); class `design` (spec §4.8), log line `- design: <feedback> → <commit>`; no reproduction test (no tests); fix review with lens set `design`. `references/design.md` uat part: the pick (spec §3.3), the pick as a `D-##` in the report `## Decisions`, `## Directions` removed. Fixture state `design-built`. Files: those, `evals/uat-design/`. Proven by: smoke `uat-design`.
6. `feat(references): compare UI builds with their mockups`: `build-rules.md`: a unit that changes UI reads `design.md` and the token file; step 8 adds the visual check (spec §4.7) with the record `visual check skipped: <reason>`. `references/design.md`: the compare method (same viewport, the built screen with the mockup's data, list the deviations, fix them, render again). Covers `quick` through `build-rules.md`. Files: `plugin/references/build-rules.md`, `plugin/references/design.md`. Proven by: prompt lint; manual check (the eval sandbox has no browser).
7. `docs: close phase 8`: status `done`, Notes, eval score and cost, open items to the Phase 9 Reminders, and the manual-check record.

## Test plan
- Unit tests: `check` on the design template (spec §7.5 cap, §7.1); the existing `design-uat` check rule stays green. No other CLI change: `new`, `set`, `check` already handle type `design`.
- Smoke eval cases (all on canned answers; fixed slugs: `guardrails`, `look`, `web-list`):
  - `plan-design` (`setup`; idea: the bookmarks CLI plus a local web page that lists the links) → `M-002-look/spec.md` has `type: design`; `tool_order`: `specstral new M look` before `specstral new M web-list`; `architecture.md` matches `## Token file\n+\S`; no `specstral set`.
  - `define-design` (`design-planned`; UX answers and "yes") → `M-001-look/spec.md` has `type: design`, `uat: yes`, `- AC-01: The mockups show`; `--approve` after the canned yes; no `## Open questions`; one commit.
  - `build-design` (`design`) → `file_exists` `.specstral/assets/design/directions/*/*.html`; `file_exists` `web/tokens.css`; `design.md` matches `web/tokens\.css` and lists 2+ `directions/` lines; `design.md` has no `#[0-9a-fA-F]{3,8}\b` and no `\d+px`; a mockup Write contains `tokens.css`; reviewer spawned with the `design` set; no `--ac-tests`; no test file written; `status: building` stays; report checklist closed; no hand edit of states; no push to `main`.
  - `uat-design` (`design-built`; "I pick bold; make the link color warmer; I accept M-001") → an Edit or Write of `web/tokens.css`; `design.md` has no `## Directions`; report has `- design: ` and `- accepted: `; a Bash `git rm` or `rm` of `directions`; no `defined --approve`; `status: done`.
  - The whole smoke suite at the end (tests.md).
- Manual check: `sample.sh design` in a temp directory, plugin from the local marketplace. `/specstral:build M-001`: are the directions distinct (layout, type, color)? Did the render check run? `/specstral:uat M-001`: pick one, ask for one change, accept; do the moved screens render? `/specstral:define M-002`, `/specstral:build M-002`: do the ACs name the `design.md` screens; does verify run the visual check and fix a deviation?

## Done-when map
- Smoke eval: a design milestone writes HTML mockups, a token file at the path in `architecture.md`, and a `design.md` that points to it → slice 4, `build-design`.
- `npm run check` passes, the phase review is done → every slice; `/phase-build` review step.
- Invariant: 2-3 distinct directions the first time → `build-design` (2+ `directions/` lines); distinctness by the manual check.

## Risks
- `plan` or `define` passes the 10k skill cap → move the rule to `references/design.md`, keep a one-line pointer.
- `build-design` writes one direction → tighten `references/design.md` (the "first time" test is "no `.specstral/design.md`"); a third run still fails: stop and ask.
- The model treats `uat` design feedback as gate 3 → state the class test first in the uat list, with an example; rerun once.
- A grader regex on Write input misses (JSON escaping in `content`) → grade the file with `regex` instead.
- No browser in the eval sandbox → no grader relies on a render; the manual check proves it.
- A link breaks after the pick → the render check shows it; `uat` fixes it.
