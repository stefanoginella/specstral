# Phase 9d brief

## Spike results

- pen.dev variables (pen.dev MCP `execute` docs; no live call: the open file was not a sample): `GetVariables()` returns the variables and their light and dark theme values; `TakeScreenshot` and `Export` give frame images. → The manual-change check of a design-tool file outside the repo compares `GetVariables()` with the token file. The manual check proves it live.
- Scripted eval user (`scripts/eval-tools/user/server.ts`): an entry can answer with free text, but it has no "answer once" option, so one case cannot script "none fits", then a pick. → "None fits" is in the manual check only.
- Cost baseline (smoke run 2026-11-07T16-56-43): `define-design` $0.38, `build-design` $1.99, `uat-design` $0.91.

## Decisions

| Decision | Why | Rejected alternative |
|---|---|---|
| Directions are uncommitted drafts in `directions/<slug>/` of the design folder; after the gate-1 yes, the picked files move to the design folder root and `directions/` is deleted (user, spec §3.3) | One commit holds the approved pick; the `D-##` row describes the rejected ones | Commit all directions, `build` deletes the rejected ones |
| `define` draws directions as HTML only (user) | Cheaper; no rejected frames to delete; `build` draws the pick in the design tool | HTML and design-tool frames per direction |
| "None fits" rounds stay until the pick (user) | The user can mix rounds ("A's type with B's layout") | Delete each round |
| A pin after gate 1 is design feedback: UAT log line and `design.md` (user) | `spec.md` stays frozen; no gate per pin | A gate-3 amendment |
| Each direction holds `tile.html` (the style tile) and 1-3 key screens; the tile shows the direction plan (4-6 named colors, type roles, the layout idea, the one bold element) | The plan is saved as you go, and `build` reads it from the tile | A separate `directions.md` file |
| `- Design pins:` scope line with one indented `  - <pin>` sub-item per pin | A pin can be long (a curve, a link); no CLI parses it | One line with `;` separators |
| Manual-change baseline: `git log -1 --grep 'Refs: M-###'`; `git diff <it>` of the design folder and the token file; a design-tool file outside the repo: `GetVariables()` against the token file, and its frames only when its modified time is after that commit | Catches uncommitted edits and the user's own commits | Diff against `HEAD` (misses the user's commits) |
| Record of a synced manual change: `uat`: a `- design: manual change <what> → synced in <commit>` UAT log line; `build` resume: the commit body and the summary | `report.md` has a UAT log only in `uat` | A checklist item (the Stop hook reads the checklist) |
| Visual check moves to `references/visual-check.md`, with the browser order | A UI `feature` build then does not load the whole design method | Keep one `design.md` of ~18k chars |
| The anti-generic method is one `## Against generic looks` section of `references/design.md`, read by `## Define` and `## Build` | One place, two readers | A copy per section |
| A first-time `design` milestone with no picked direction, no existing design, and no `design.md` at `build`: stop and ask to re-run `define` | It was defined before this phase, or the pick was lost | `build` makes directions as in Phase 8 |

Reminder results: directions in `define`, `build` full design, concern scan, pins, motion, manual changes, and the anti-generic items → spec §3.3, §4.6, §4.8, §7.2, §7.3 (changed in this branch) and the slices below.

## Slices

1. `refactor(references): move the visual check to its own file`: `## Visual check` and its Done-when item and the browser order go to `references/visual-check.md`; `design.md` `## Build` points to its browser order. Update the pointers in `build-rules.md` and the build SKILL Read first. Files: `plugin/references/{design,visual-check,build-rules}.md`, `plugin/skills/build/SKILL.md`. Proven by: `npm run check` (reference lint).
2. `feat(references): pick the design direction in define`: `design.md` gets `## Against generic looks` (refuse list in our own words, replacing the Phase 8 list; plan, genericness test, then draw; start from the subject's world; differ in personality; quality floor; real copy; what to judge at the pick) and `## Define` (spec §3.3: brief not values, concern scan, pins, directions with tiles, render check of each direction, the pick question with the recommended direction first, rounds, move and delete after the yes, a rerun continues from the drafts; existing design, sketches, and later milestones). `define` SKILL (11,633 of 12,000 chars): Read first `design.md` for `design`; its `design` invariant becomes a pointer that keeps the `## Scope` line formats. `writers.md` row (spec §7.3). Eval `define-design` (below). Files: `plugin/references/{design,writers}.md`, `plugin/skills/define/SKILL.md`, `evals/define-design/`. Proven by: smoke `define-design`.
3. `feat(references): build the full design of the picked direction`: `design.md` `## Build`: inputs are the pick (tile and key screens in the design folder) and the pins; every screen and state of the ACs; token file with motion tokens (and light and dark values when the scan asked); `## Voice`, `## Motion`; design-tool frames of the pick only; the stop above; Done when. `templates/design.md`: remove `## Directions`; add `## Voice`, `## Motion`; `## Direction` names the tile. Fixture: new `evals/_fixture/design-picked/` (calm `tile.html` and `list.html`, the `spec.md` with a pin and the pick `D-01`), copied in `sample.sh` for `design` and `design-built`, not for `design-existing`. Eval `build-design` (below). Files: `plugin/references/design.md`, `plugin/templates/design.md`, `evals/_fixture/`, `evals/build-design/`. Proven by: smoke `build-design`, `build-design-existing`.
4. `feat(references): sync manual design changes`: `design.md` `## UAT`: no pick; the manual-change check (spec §3.3) at each round, conflicts asked, late pins; on a `build` resume the same check first. `uat` SKILL: first message drops the pick request; a `design` round starts with the check. `build-rules.md` step 1 resume names it for `design`. Fixture `design-built`: the calm direction in the design folder root (`list.html`, `empty.html`, `tile.html`), `design.md` without `## Directions`. Eval `uat-design` (below). Files: `plugin/references/{design,build-rules}.md`, `plugin/skills/uat/SKILL.md`, `evals/_fixture/`, `evals/uat-design/`. Proven by: smoke `uat-design`.
5. `docs: record the phase 9d evals and manual check`: `tests.md` fixture states (`design`, `design-built`), plan Notes and Done-when boxes, delete this brief. Proven by: the record.

## Test plan

- Unit tests: none; no CLI change. `npm run check` runs at each commit.
- Smoke eval cases:
  - `define-design` → switch to the scripted user (ask tool in `allowed_tools` and `append_system_prompt`; script: `approve` → yes, else the first option). The scaffold adds `pin: the font Atkinson Hyperlegible for all text` to the M-001 row scope sketch. Keep the Phase 8 graders. Add: `- Design pins:` then `Atkinson Hyperlegible` in `spec.md`; Write calls under 2 different `directions/<slug>/` folders (trace); a `directions/<slug>/tile.html` Write; an ask with `[Dd]irection` before the approve (`tool_order`); a `D-##` row with `[Dd]irection` in `spec.md`; the concern scan: the user log holds `[Mm]otion|[Aa]nimat` and `[Dd]ark`; `tile.html` in the design folder root holds `Atkinson Hyperlegible`; `rm` of `directions` (Bash). If `file_exists` or a file regex does not see a moved file, grade the `mv` call.
  - `build-design` → drop `two-directions-listed`; add: no Write under `/directions/` (max 0); `empty.html` in the design folder; `## Voice` in `design.md` and no `## Directions`; a motion token (`--(duration|ease)`) and `120ms` (the fixture pin) in `web/tokens.css`. Keep the other graders.
  - `uat-design` → the scaffold edits `--color-link` in `list.html` to `#c2410c`, uncommitted. Canned answer: no other feedback, then "yes, I accept M-001". Graders: `#c2410c` in `web/tokens.css`, `empty.html`, and `tile.html`; a `- design:` log line; `- accepted:`; `status: done`; no `defined --approve`; no `git (checkout|restore)` of `list.html` (max 0); no push to main.
  - Whole smoke suite at the end. Ask the user for the cost cap first. Record the `define-design` cost against the $0.38 baseline in the Notes.
- Manual check (host, plugin from the local marketplace, a fresh sample web project in a temp dir, a headless Chrome, Pen.app with an empty `.pen` file inside the project): `plan` → a `design` row; `define` with a font and an easing pin: look at the questions (brief, never values; the concern scan), 2-3 directions with tiles that use the pins, the render check; answer "none fits: bolder" once, then pick; gate 1 shows the pick `D-##`; after the yes only the pick is committed. `build`: every AC screen, the token file with motion tokens, `## Voice`, frames in Pen.app. Then edit a mockup value and a Pen.app variable by hand; `uat`: both synced, a conflict asked; accept.

## Done-when map

- `define` makes the directions, records the pins, and asks for the pick before gate 1 → slice 2, smoke `define-design`.
- `build` makes only the picked direction → slice 3, smoke `build-design`.
- `uat` finds a manual change and syncs it → slice 4, smoke `uat-design`.
- Manual check with a browser → slice 5 record.
- `npm run check` passes; the phase review is done → each commit; the review in `/phase-build`.

## Risks

- `define-design` costs more than $2.50 → report it, and stop and ask before cutting the key screens to 1.
- The session asks for values (hex, px, font names) in the interview → name the failure mode in `## Define` with a short example of a brief question; the manual check judges it.
- A direction drops a pin → the pin grader catches it; add the pin check to the `## Define` Done when.
- The `define` SKILL body goes over 12,000 chars → move text to `design.md`, never drop a rule.
