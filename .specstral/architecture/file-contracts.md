# File contracts

## Frontmatter and section contracts

Frontmatter uses a restricted YAML subset: `key: value` with string scalars, lists of strings (inline `[a, b]` or block `- a`), and one level of nested maps (only in `config.yaml`). `specstral check` rejects anything else and unknown keys.

| File | Fields |
|---|---|
| Initiative `plan.md` | `id`, `title`, `status` |
| Milestone `spec.md` | `id`, `title`, `type`, `rigor`, `uat`, `status`, `spec_hash`, `ac_test_commits` (list) |
| `report.md` | `id`, `changelog` (list) |
| `Q-###.md` | `id`, `title`, `type`, `rigor`, `status`, `spec_hash`, `ac_test_commits` (list), `changelog` (list) |
| `R-###.md` | `id`, `title`, `date` |

- CLI-owned fields: `status`, `spec_hash`, `ac_test_commits`. Only `specstral set` writes them.
- `ac_test_commits` item: `<commit> <hash12>`, the full commit SHA and the first 12 characters of the `spec_hash` it was recorded under. Why: `--ac-tests` is allowed once per approval (`work-units.md` `## States`).
- Fields without a value are left out.

Section contracts. The CLI and the Stop hook parse these, so headings and line formats are exact:

| File | Section | Line format |
|---|---|---|
| `report.md`, `Q-###.md` | `## Checklist` | `- [ ] <item>` open, `- [x] <item>` closed; an open item that waits on a change of its AC ends with `(waits: <the change>)`, and one that the agents could not finish with `(waits: <the failing check>; tried: <what was tried>)` (`define-build-uat.md` `## build`, Q-047, Q-050); the `review` item that opens again for late code is `- [ ] review (late code: <AC>)`, or `- [ ] review (late code: <AC> first review)` for an unfinished item, also only text for the CLI (Q-050), which the CLI reads as text, and a `## UAT log` line can hold the same mark |
| `report.md`, `Q-###.md` | `## Blockers` | `- <F-##, Gate 3, or Agent>: <text>` (only open blockers; a decided blocker moves to Findings or Decisions: an `Agent:` blocker (`prompt-rules.md`) to a `D-##` row) |
| `report.md`, `Q-###.md` | `## Findings` | table: ID, severity, confidence, pre-existing, lens, location, text, result; one row per saved Medium, High, or Critical finding ([review results](review-results.md) `## Check and release`), also for each finding of a group, where each one but the main finding has the result `the same defect as F-##` ([finding groups](finding-groups.md) `## Flow`); a failed check has the lens `checker` and the name of the check as its location ([worker results](worker-results.md) `## Failed checks at the close`) |
| `report.md`, `Q-###.md`, initiative `plan.md`, milestone `spec.md` | `## Decisions` | table: ID, decision, why, rejected alternative |
| `report.md`, `Q-###.md` | `## AC tests` | `- <commit>: <red-run command> → <failure summary>`, one line per AC-test commit; in workspace mode also `- <full AC ID>: <client file with the workspace prefix>: <test name>`, one line per client AC test ([workspace flow](workspace-flow.md) `## AC tests`) |
| `report.md`, `Q-###.md` | `## Client commits` | workspace mode only: `- <commit>: <subject>`, the full SHA, one line per client commit of the unit ([workspace flow](workspace-flow.md) `## Commits`) |
| `report.md`, `Q-###.md` | `## Not added` | `- <suggestion>: <reason>`, one line per suggestion that got no backlog row (I-009 D-06); the section exists only while it has a line. A review finding stays in `## Findings` and is not repeated here |
| `report.md`, `Q-###.md` | `## Learnings` | `- <text>` |
| Milestone `spec.md` | `## Acceptance criteria` | ACs (`acceptance-and-tests.md` `## Acceptance criteria`) |
| Milestone `spec.md` | `## Open questions` | `- <question>`; the section exists only while a question is open |
| Milestone `spec.md` | `## Amendments` | `- D-##: <change>`; an accepted change (`define-build-uat.md` `## build`, Q-047) ends with `(no question asked: <reason>; not taken: <options, or none>)`, a small change that the user asked for in `uat` with `(the user asked for it)`, and a change after a yes with `(the user said yes)`; `undoes D-##` in the text names an accepted change that it takes back. `check` reads them as text |
| Initiative `plan.md` | `## Milestones` | table: ID, slug, type, rigor, goal, scope sketch, in build order (`cli.md` `## CLI`). A full row fills every cell. An index row (the milestone has a folder) is `\| M-### \| <slug> \| \| \| → spec.md \| \|` |
| Initiative `plan.md` | `## Open questions` | `- M-###: <question>` for a full row of this initiative; `- <question>` only in a draft (`commands.md` `## Start, interview, and close routines`). The section exists only while a line is left |
| Milestone `plan.md` | `## Tasks` | `- T-##: <task>` |
| `Q-###.md` | `## Spec` | goal, then `### Acceptance criteria`, `### Open questions`, `### Amendments` (same formats as above) |
| `Q-###.md` | `## Route` | one line: `quick`, or `<failed rule> → <route>` |
| `roadmap.md` | `## Next` | one row per item, in order, the first row next: an initiative row with no mark, for example `- <title>: <text>`, which may name backlog rows; or a `Quick:` pointer row, `- Quick: <short title> (B-###, B-###)`, which names the backlog rows that one quick takes, or none (I-007 D-02). The named backlog rows stay in `## Backlog` with their text. A named `B-###` that `## Backlog` does not hold is a `check` warning (`cli.md` `## CLI`). Quick rows live only in `## Next` (I-007 D-03) |
| `roadmap.md` | `## Backlog` | `- B-###: <text> (added <YYYY-MM-DD>)`; a row that waits on a milestone or a date has the due field before `(added …)`: `- B-###: <text> (due <YYYY-MM-DD or M-###>) (added <YYYY-MM-DD>)`, a real date or a known `M-###` (`cli.md` `## CLI`). The field is the `(due …)` group directly before `(added …)`; a `(due …)` group elsewhere in the row is text (I-006 D-03). Marks inside `<text>`, which `check` reads as text: it starts with `Rule:` (a proposed project rule) or `Rare:` (a rare problem with serious harm, I-009 D-03), and it ends with ` Source: <ref>.` (`user` for an idea of the user, M-042 D-02, D-03) and then ` Checked: <YYYY-MM-DD>.` (the day on which a `triage` last checked the row and kept it, once per row, I-009 D-09), both before the due and added groups |
| `roadmap.md` | `## Manual actions` | `- <unit ID or setup>: <action>` |
| `testing.md` | `## Test paths` | ``- `<glob>` ``, one glob per line (Node `path.matchesGlob`); other lines are prose |
| `architecture.md` | any section | a link to an area file: `[<text>](architecture/<area>.md)`, `<area>` a lowercase slug |

## Size caps

Unit: characters (Unicode code points). Templates show "N chars (≈ M lines)". Why: lines are gamed by long table rows.

- Hard caps (warn at the cap, fail at 1.5×): always-loaded and contract files: the `AGENTS.md` block, `constitution.md`, and the plugin files. A plugin skill body fails at its cap, not at 1.5× (M-038 D-02). Why: only the skill body comes back after compaction, and a body that passes `npm run check` over its cap grows until a rule needs a trim (B-231).
- Soft caps (warn only): all other files. Rule: never drop facts to fit; split or link. Why: hard caps on specs caused fact-dropping compression.
- `specstral check` measures the project files. The plugin repo's own checks measure the plugin files.
- `check` enforces only file caps and `## Summary` caps. Row limits are template guidance (`project-files.md` `## Tree`).
- A file cap counts the whole file. The `AGENTS.md` cap counts the managed block, markers included.
- Caps live in one table in the CLI. A cap change is a visible diff.

Starting caps (tune with real use):

| File | Cap (chars) | ≈ lines |
|---|---|---|
| `AGENTS.md` managed block | 4,500 | 56 |
| `constitution.md` | 10,000 | 125 |
| `vision.md` | 5,000 | 60 |
| `architecture.md`, each area file, `design.md` | 12,000 each | 150 |
| `testing.md` | 10,000 | 125 |
| `roadmap.md` | 15,000 | 190 |
| `glossary.md` | 8,000 | 100 |
| Initiative `plan.md` | 30,000 | 375 |
| Milestone `spec.md` | 30,000 | 375 |
| Milestone `plan.md` | 30,000 | 375 |
| `report.md` | 30,000 | 375 |
| `report-<topic>.md` (a record sibling, `## Record siblings`) | 30,000 | 375 |
| `Q-###.md` | 10,000 | 125 |
| `R-###.md` | 30,000 | 375 |
| Plugin: skill body | 12,000 | 150 |
| Plugin: `start.md` | 8,500 | 106 |
| Plugin: skill description | 250 | 3 |

A 12,000-char skill body (~3k tokens) stays inside the ~5k tokens of a skill that come back after compaction (`prompt-rules.md`).

No cap: `CHANGELOG.md`, `.local/`. The files of `.local/results/`: [review results](review-results.md) `## Files`, [finding groups](finding-groups.md) `## State and files`, [worker results](worker-results.md) `## Files and state`, [review lead](review-lead.md) `## Files and state`.

A milestone `report.md` that would pass its cap moves a section's detail to a sibling (`## Record siblings`); other files split or link.

Summaries: a `## Summary` (≤2,000 chars) at the top of the initiative `plan.md`, `R-###.md`, and a `report.md` over 6,000 chars. Why: the next session reads only the summary. Summary caps are soft: `check` warns on a summary over the cap, and on a `report.md` over 6,000 chars without one.

## Record siblings

A milestone `report.md` over its cap, or one that its next write would pass, moves the detail of one section to a record sibling `report-<topic>.md` next to it, `<topic>` a lowercase slug (for example `report-findings.md`), from the template `report-sibling.md`. Why: the record keeps every fact, and a later session reads only the part it needs (I-004 D-19). Its writers are those of `report.md`, at the close routine (`project-files.md` `## Writers`).

- The last resort (M-022 D-04): a sibling only when the record is over its cap or its next write would pass it. The order: the sibling of the section that the write adds to grows first; else the largest movable section without a sibling moves. `## Summary`, `## Checklist`, `## Blockers`, `## AC tests`, and `## Client commits` never move. At most 2 siblings per record: with 2, the detail goes to the closer sibling by topic, even past its cap, and the session summary names the milestone as too big for one record. The rule: `plugin/references/close.md` `## Invariants` (M-036). Why: the CLI and the Stop hook read these sections, and a record over 90,000 chars is a milestone too big, a `plan` matter.
- The moved section stays in `report.md` in short form (a line or two on what the sibling holds), with the link `[<text>](report-<topic>.md)`. `## Findings` keeps one short row per finding, since its table contract stays, and the sibling holds the full rows; a result change updates both rows.
- The sibling's first line names its record and the section whose detail it holds (for example `# M-019 report.md: ## Findings`), or the checklist items (`# M-019 report.md: the eval runs of T-09`); its headings and table columns repeat that section's.
- A quick record has no sibling: its cap is higher (M-022 D-02).
- `check` (`cli.md` `## CLI`): an error for a link to a missing sibling; warnings for a sibling that its record does not link, a sibling over its cap, a left template comment or an empty section in it, a sibling that is not needed (the record and its siblings hold at most 30,000 chars together), and a third sibling.
