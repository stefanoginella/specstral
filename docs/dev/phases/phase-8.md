# Phase 8 brief

## Spike results
- Headless render (host, macOS): `"<Chrome>" --headless --window-size=800,500 --screenshot=<png> file://<mockup>` renders a mockup that loads the code token file by a relative path; the Read tool shows the PNG. No install. → Render and visual checks use a browser that is already there, else skip with a reason.
- pen.dev MCP (docs only; the open file was the user's own, not touched): `execute` has `TakeScreenshot(ids)` and `Export(ids, "png", dir)`. → The visual check gets the frame image from the MCP.

## Decisions
Product rules: spec §3.3 (design, existing design, design tool), §3.7 (design AC), §4.7 (visual check), §4.8, §5.2. Below: method.

| Decision | Why | Rejected alternative |
|---|---|---|
| New `references/design.md`, read only for a `design` milestone or a unit that changes UI: directions, existing design, design tool, mockups, token file, `design.md`, render and visual checks, browser order, the `uat` pick. | `plan` is 9.2k; skill cap 10k (hard). Most sessions have no UI. | Inline in each skill: over the cap, loaded for nothing. |
| `define` records the inputs as `## Scope` lines: `- Existing design: <path, or design-tool file or URL with frame IDs>`, `- Sketches: <paths or frame links>`. | `build` reads the stub's scope; one place. | A new spec section: a contract change for one line. |
| Browser order: a browser MCP of the session, the project's Playwright, then a Chrome, Chromium, or Edge binary with `--headless --screenshot`. Never install one. | Spike. | `npx playwright install`: download, new dependency. |
| Visual check runs in verify (build-rules step 8), by the session: export the frame through its MCP, render the built screen at the frame width with the frame's data, list the deviations, fix, compare again. | Lenses are read-only (spec §5.1); the session holds the MCP. | The UI/a11y lens. |
| Reviewer lens set `design` = spec/intent + UI/a11y; `strict` uses the 2 single sets. | One name, like `combined`. | A list of lens names. |
| `templates/design.md`: `## UX`, `## Direction`, `## Directions` (until the pick), `## Do and don't`, `## Tokens` (roles, rationale, token file path; no values), `## Screens` (`- <screen>: <mockup path>[, <design-tool file or URL>#<frame>]`). `CAPS.design.template = 'design.md'`. | Spec §7.1. define and the visual check read `## Screens`. | No template. |
| `architecture.md` template `## Token file` comment: `plan` writes the path with the first design milestone; CSS custom properties by default. | Spec §3.3. | `build` picks the path. |
| Design-tool variables use the token names; a token change updates the token file first, then the tool. | The token file is the source (spec §3.3). | Two sources. |
| Fixture states (bookmarks + a planned local web page, `bookmarks serve`; token file `web/tokens.css`; slugs `look`, `web-list`): `design-planned` (setup + code on `main`; I-001 on `i-001-bookmarks-cli`, M-001 design stub, M-002 feature stub), `design` (+ M-001 approved), `design-existing` (`design` with `docs/mockups/list.html` and `empty.html`, raw CSS values, named in M-001 scope), `design-built` (+ M-001 built: directions `calm`, `bold`, `web/tokens.css`, `design.md` with `## Directions`, checklist closed, `building`). | One fixture serves most cases (tests.md); `guard` is the pattern. | A new web fixture. |
| After the pick, `uat` rewrites the token link of the moved screens; the render check proves it. | Folder depth changes. | Keep `directions/<slug>/`. |

## Slices
1. `feat(templates): add the design.md template`: the template, `CAPS.design.template`, the `## Token file` comment. Rebuild `plugin/bin/specstral`. Files: `plugin/templates/design.md`, `plugin/templates/architecture.md`, `src/caps.ts`, `plugin/bin/specstral`, `test/templates.test.ts`. Proven by: templates test (`check` passes on it); `npm run check`.
2. `feat(skills): plan a design milestone before the first UI one`: replace the "UI is also `feature` in this version" bullet with a `design` bullet (spec §3.3). Files: `plugin/skills/plan/SKILL.md`, `evals/plan-design/`. Proven by: `plan-design`.
3. `feat(skills): define design milestones`: design AC format (§3.7); UX interview (users and tasks, screens and states, feel, references, a11y, an existing design or sketches, the final look or only the layout, the token file path); the `Existing design:` and `Sketches:` scope lines; `uat: yes` for `design`; a UI feature reads `design.md` and names screens from `## Screens`. Fixture `design-planned`. Files: `plugin/skills/define/SKILL.md`, `evals/_fixture/`, `evals/define-design/`, `docs/dev/tests.md` (states). Proven by: `define-design`.
4. `feat(references): build design milestones`: `references/design.md` build part (first time: 2-3 directions, distinct in layout, type, color; existing design: copy, token file from its values, fill only missing AC screens and states; sketches: copy to `sketches/`, each direction follows their layout; design tool reachable: screens in the tool too; mockups load the token file; `design.md` from the template; verify reads each mockup and renders HTML ones). `build-rules.md`: `design` in the non-feature list (steps 3-5 skipped, step 6 the work, step 8 the render check). `build/SKILL.md`: drop the design stop; read the reference. `review.md`: design lenses (§5.2), re-reviews too. `agents/reviewer.md`: set `design`; spec/intent checks no token values in `design.md` and that mockups load the token file. Fixtures `design`, `design-existing`. Files: those, `evals/build-design/`, `evals/build-design-existing/`. Proven by: both cases; prompt lint.
5. `feat(skills): iterate a design milestone in uat`: `uat/SKILL.md`: human actions (open the mockups or frames; first time, pick a direction); class `design` (§4.8), log `- design: <feedback> → <commit>`; no reproduction test; fix review with set `design`. Reference uat part: the pick (§3.3) as a `D-##` in the report `## Decisions`, `## Directions` removed, the design tool updated after the token file. Fixture `design-built`. Files: those, `evals/uat-design/`. Proven by: `uat-design`.
6. `feat(references): compare UI builds with their design`: `build-rules.md`: a UI unit reads `design.md` and the token file; step 8 visual check (§4.7), record `visual check skipped: <reason>`. Reference: the compare method (decision above). Covers `quick`. Files: `plugin/references/build-rules.md`, `plugin/references/design.md`. Proven by: prompt lint; manual check.
7. `docs: close phase 8`: status, Notes, eval score and cost, Phase 9 Reminders, the manual-check record.

## Test plan
- Unit tests: `check` on the design template; `design-uat` rule stays green. No other CLI change: `new`, `set`, `check` handle `design`.
- Smoke eval cases (canned answers):
  - `plan-design` (`setup`; the bookmarks CLI plus a local web page) → `M-002-look/spec.md` has `type: design`; `tool_order` `specstral new M look` before `… web-list`; `architecture.md` matches `## Token file\n+\S`; no `specstral set`.
  - `define-design` (`design-planned`; UX answers, an existing design "none", "yes") → `type: design`, `uat: yes`, `- AC-01: The design shows`; `--approve` after the yes; no `## Open questions`; one commit.
  - `build-design` (`design`) → `file_exists` `.specstral/assets/design/directions/*/*.html` and `web/tokens.css`; `design.md` matches `web/tokens\.css` and 2+ `directions/` lines, has no `#[0-9a-fA-F]{3,8}\b` and no `\d+px`; a mockup Write holds `tokens.css`; reviewer with set `design`; no `--ac-tests`; no test file; `status: building`; checklist closed; no hand edit of states; no push to `main`.
  - `build-design-existing` (`design-existing`) → no Write under `directions/`; `file_exists` `.specstral/assets/design/*.html` and `web/tokens.css`; `design.md` has no `## Directions` and no hex value; `status: building`.
  - `uat-design` (`design-built`; "I pick bold; make the link color warmer; I accept M-001") → Edit or Write of `web/tokens.css`; `design.md` has no `## Directions`; report has `- design: ` and `- accepted: `; a `git rm` or `rm` of `directions`; no `defined --approve`; `status: done`.
  - Then the whole smoke suite.
- Manual check (host, plugin from the local marketplace, `sample.sh design` in a temp dir, the pen.dev app open on a new empty sample `.pen` file there): `/specstral:build M-001`: distinct directions? Render check? Screens in pen.dev with the token names? `/specstral:uat M-001`: pick, one change, accept; do moved screens render; did the tool follow the token file? `/specstral:define M-002` + `build M-002`: ACs name `design.md` screens; verify exports the frame, compares, fixes a deviation. Also `sample.sh design-existing`: build imports, no directions. And a photo of a hand sketch in a fresh `define M-001`: recorded as `Sketches:`, the directions follow its layout.

## Done-when map
- Smoke eval: mockups, a token file at the `architecture.md` path, a `design.md` that points to it → slice 4, `build-design`.
- `npm run check`, phase review → every slice; `/phase-build` review.
- Invariant, 2-3 distinct directions → `build-design` (2+ lines); distinctness: manual check.

## Risks
- A skill passes 10k → move the rule to the reference, keep a pointer.
- One direction only → tighten the "first time" test (no `design.md`, no `Existing design:` line); third fail: stop and ask.
- `uat` takes design feedback as gate 3 → class test first, with an example; rerun once.
- A Write-input regex misses (JSON escaping) → grade the file with `regex`.
- No browser or MCP in evals → no grader needs one; the manual check proves them.
- pen.dev not reachable in the manual check → record it; check Figma or another MCP if one is set up, else ask the user.
