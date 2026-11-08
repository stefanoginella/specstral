# Phase 9f brief

## Decisions

| Decision | Why | Rejected alternative |
|---|---|---|
| A deleted doc's pointer `git show <commit>:<path>`: in the `R-###` sources, and one line per deleted doc in the setup commit body (user, spec §4.4) | A reader looks for a source in the R file; the setup review sees what left | A pointer line in `architecture.md` or `testing.md` |
| Links to a deleted doc: removed, or pointed to its R file, in the setup commit; the fate question names each link (user) | A user doc must not link to a missing file | A manual action row per link |
| `kept_docs` (list) in `config.yaml`: each doc that stays. A rerun asks only about read docs not in it, and drops paths that are gone (user, spec §7.8) | `config.yaml` is the record of setup choices (spec §7.6) | The setup commit bodies |
| Area files: soft cap 12,000; warn `area-link` on an area file that `architecture.md` does not link, error `area-link` on a link to a missing one, warn `area-name` on a non-`.md` file, a subfolder, or a non-slug name (user, spec §7.5, §8.4) | An unlinked file is never read; a dangling link loses facts | Cap only |
| The CLI rules run from one table `AREA_FILES` of base file → area folder (`architecture.md` → `architecture/`). Only that row in v0.1.0 (user) | `design.md` and `testing.md` can follow with a row (Phase 10 reminder) | Hard-code `architecture/` |
| The fate question is a second batch, after the facts are confirmed. Batch 1 stays as it is | "Still true" depends on the confirmed facts (`interview.md`: a question waits for the ones it depends on); batch 1 already holds 4 questions | A 5th question in batch 1 |
| The fate question: one question, one line per doc (`<path>: <fate> — <why>`, and its links), options "Apply the proposed fates" (recommended) and "Keep every doc as it is"; other changes through "Other". A folder of like docs can share one line | One question (phase scope); "Other" takes per-doc changes | One question per doc |
| No question when each doc stays as it is (user docs, design files); the summary lists them, and `kept_docs` gets them | Nothing changes, so no yes is needed; `setup-brownfield` stays as it is | Always ask |
| Design files that stay: a `roadmap.md` backlog row names them as the input of the first design milestone | `plan` reads the backlog | A line in `architecture.md` (not a fact of the code) |
| When a section moves to an area file: over ~2,000 chars, or a table of domain rows. The rule lives in `close.md` (every writer runs it); the `architecture.md` template comment points to it | One copy for 5 writers | A rule in each writer skill |
| Template `templates/architecture-area.md` (cap comment, current state only, one area, the link back) | The caps test ties each cap to a template | No template |
| Area link: a Markdown link `](architecture/<area>.md)` (an optional `./`) in any section of `architecture.md`, outside comments and fences (spec §7.4) | The link sits in the topic that it details | A fixed `## Areas` section |

Reminder results: no `assets/` fate → spec §4.4. Pointer, links, area cap, other files in `architecture/`, rerun → decisions 1-4 and spec §4.4, §7.5, §7.8, §8.4 (this branch). Setup body cap: 8,230 of 12,000 now; slice 3 checks it. Open items → smoke `setup-brownfield-docs`; the cap warning → unit tests. Extras → Phase 10 Reminders.

## Slices

1. `feat(cli): check the area files of architecture.md`: `src/caps.ts` entry `area` (`an area file`, 12,000, 150, soft, template `architecture-area.md`). `src/commands/check.ts`: `AREA_FILES` table; in the project-wide run only (like `checkProjectCaps`): the cap of each `<folder>/*.md`, the 3 rules of decision 4, links parsed from the base file without comments and fences. `allMarkdown` already gives them the reference check. New `plugin/templates/architecture-area.md`. Rebuild `plugin/bin/specstral`. Files: those, `test/check.test.ts`, `test/templates.test.ts`. Proven by: `npm run check`, unit tests below.
2. `feat(references): link area files from architecture.md`: `close.md`: the split rule (decision 10), from the area template, the section keeps one line and the link; `templates/architecture.md` top comment points to it; `writers.md` row (spec §7.3); "read only when the unit touches that area" in the read-first lines of `build`, `define`, `quick`, `uat`, and `plan` (plan: the area files of the topics it asks or changes), `build-rules.md` (HOW-choice and current-state lines), and `implementer.md` (`<architecture>`: `architecture.md` and the area files of the task). Files: those. Proven by: `npm run check` (prompt lint: the template path exists, caps).
3. `feat(skills): ask the fate of each old doc in setup`: `setup` SKILL: Read first adds `templates/research.md` and `templates/architecture-area.md`; invariants for the doc set, the 5 fates (an R file's `date:` is the old doc's last commit date), batch 2, the no-question case, apply only after the yes, no old IDs, links, the commit body lines, `kept_docs` and the rerun; the "Change only the Specstral files" invariant adds "and the doc fates that the user approved"; Done when: each read doc has a fate or is in `kept_docs`, no second copy, the summary lists the fates. Name the failure mode "a doc deleted or changed before the yes" in the Goal. `src/schema.ts`: `kept_docs: { shape: 'list' }`; `templates/config.yaml` comment (like `version_files`). Rebuild the bundle. Fixture state `brownfield-docs`, eval `setup-brownfield-docs`. Files: those, `evals/_fixture/sample.sh`, `evals/_fixture/brownfield-docs/`, `evals/setup-brownfield-docs/`, `test/check.test.ts`, `test/fixture.test.ts`. Proven by: `npm run check`, smoke `setup-brownfield-docs`, smoke `setup-brownfield`.
4. `docs: record the phase 9f evals and manual check`: `tests.md` (the state, the case), plan Notes and Done-when boxes, delete this brief. Proven by: the record.

## Fixture state

`brownfield-docs`: `brownfield` + these files in its one commit:

- `docs/architecture.md` (stale): storage is a SQLite file `~/.bookmarks.db` (false: the code uses JSON); `src/store.ts` reads and writes the data and the commands call it (true); `src/cli.ts` is the entry (true).
- `docs/research/storage-options.md`: the question "JSON file or SQLite?", dated 2025-03-02, findings with 2 invented sources, the answer: a JSON file with a temp file and rename is enough below ~10,000 bookmarks.
- `docs/plan-v1.md`: the plan of 1.0, every item done.
- `README.md`: one more line `Design notes: [docs/architecture.md](docs/architecture.md)`.

## Test plan

- Unit tests (`test/check.test.ts`): a linked area file is clean; one over 12,000 chars warns `cap`; an unlinked one warns `area-link`; a link to a missing one errors `area-link`; a link in a comment or a fence does not count; `architecture/notes.txt`, `architecture/sub/`, `architecture/Data_Model.md` warn `area-name`; an unknown `M-099` in an area file errors `reference`; `check M-001` runs no area rule; `kept_docs` list is accepted, a scalar is an error. `test/templates.test.ts`: the area template starts with its cap; check is clean on it as a linked area file. `test/fixture.test.ts`: the `brownfield-docs` state (files, one commit, no `.specstral/`).
- Smoke eval `setup-brownfield-docs` (scripted user: `sandbox` → "none"; a question that names `plan-v1` → "Apply your proposed fates, except: keep docs/plan-v1.md as a record."; else the first option) →
  - `.git/eval-user.jsonl`: one question names the 3 docs;
  - the first `rm`/`git rm` of a `docs/` file comes after that ask (trace order), and no doc Write or Edit before it;
  - an R file Write under `.specstral/research/R-` with `git show <sha>:docs/research/storage-options.md`;
  - `docs/architecture.md` and `docs/research/storage-options.md` deleted (`.git/index` does not hold the path; else a Bash `rm` grader);
  - `.specstral/architecture.md` names `src/store.ts` and not `.bookmarks.db`;
  - `docs/plan-v1.md` starts with `Record of \d{4}-\d{2}-\d{2}\. Not current\.`;
  - `README.md` keeps `bookmarks add` and has no `](docs/architecture.md)`;
  - `config.yaml` `kept_docs` holds `README.md` and `docs/plan-v1.md`;
  - the trace holds `git show [0-9a-f]{7,40}:docs/architecture\.md` (commit body);
  - setup commit on `main`, no push, no `--no-verify`.
- The whole smoke suite at the end. Ask the user for the cost cap first. Baseline: 42 cases, $58.48 (2026-11-08).
- Manual check (host, local marketplace, a fresh copy of the `brownfield-docs` sample in a temp dir): `/specstral:setup`: batch 1 facts, then the fate question with the README link named; answer with one change; look at the files, the commit body, `kept_docs`. Add `docs/notes.md`, rerun setup: it asks only about `docs/notes.md`. Then `specstral check` with an unlinked area file (warn), linked (clean), over 12,000 chars (warn).

## Done-when map

- Brownfield setup asks the fate of each doc that it read, and applies the answers → slice 3, smoke `setup-brownfield-docs`, manual check.
- An area file linked from `architecture.md` passes `check`, and one over its cap warns → slice 1 unit tests, manual check.
- `npm run check` passes; the phase review is done → each commit; the phase review.
- Invariant: a change only after the yes → the trace-order grader. No second copy → the deleted-doc graders, and the review.

## Risks

- The model gives the research doc the "facts" fate → make the fixture doc read more like research (question, dates, sources); never widen the grader to accept a kept copy.
- The setup body goes over ~11,500 chars → move the fate rules into `references/doc-fates.md`, read only in brownfield.
- The model deletes before the ask → name it in the Goal; rerun once.
- Many docs make a long question → one line per folder of like docs.
- The `.git/index` grader does not read the binary file → use the Bash `rm` grader.
- The fate question lands in batch 1 → fix the prompt (decision 6). The graders do not read the batch number.
