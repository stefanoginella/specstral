# Phase 1a brief

## Spike results
- Exec bit: a directory-marketplace install keeps mode 755 in the cache; `claude -p --plugin-dir <cached copy>` runs `bin/` from PATH. Git marketplaces clone (not tested locally); git keeps `100755` → commit the bundle as `100755`.
- `evals/` placement: `--eval-dir` cannot leave the plugin root. Run `claude plugin eval .` at the repo root; each case sets `plugins: ["../../plugin"]` → `evals/` at the repo root (spec §8.3).
- Slash prompt: `prompt: "/<plugin>:<skill>"` runs the skill. `tool_used: Skill` does not count it → graders check behavior.
- Eval PATH: plugin `bin/` is not on PATH in eval runs; case `env` takes only `EVAL_*` keys → run as `PATH="$PWD/plugin/bin:$PATH" claude plugin eval …`.
- User answers: no AskUserQuestion in evals. Canned answers in `execution.append_system_prompt` work. `history_file` works but resumes in a new cwd, so the scaffold rebuilds the files → canned answers by default.
- `claude plugin validate --strict` fails without `author`. `claude --plugin-dir ./plugin plugin details specstral` prints `Always-on: ~N tok` and counts user-only skill descriptions that a session does not load. Regex graders take JS flags.

## Decisions
| Decision | Why | Rejected alternative |
|---|---|---|
| Typecheck with `tsc --noEmit` (`strict`, `erasableSyntaxOnly`); tests are `.ts` files run by `node --test`; esbuild bundles. Dev deps: typescript, esbuild, @types/node | Node ≥24 strips types natively | tsx or ts-node: one more dep |
| 1a templates are skeletons: frontmatter + §7.4 contract headings, one guiding comment each | Phase 1b owns the full writer templates | full templates now: 1b rewrites them |
| `new` needs a slug for I, M, Q, R (`[a-z0-9]+(-[a-z0-9]+)*`, ≤40); `title` = slug with spaces; `type: feature`; `rigor` = config `default_rigor`; R gets today's `date` | §7.1 paths have slugs; `check` needs a title | optional slug |
| `new M --in` needs an `active` initiative | released units are records (§2.4) | any |
| One ID sequence per type. The scan reads paths and contents under `.specstral/` (B IDs are in rows). Lock `<git-common-dir>/specstral-id.lock`; wait ≤10 s, then exit 1 with the lock path | spec §8.4 | path-only scan misses B |
| `new`, `set` need git and `.specstral/config.yaml` (else exit 1, next `/specstral:setup`). `status`, `check` work without git (no branch data) | status row 1 runs in an empty folder | git required everywhere |
| Hash = sha256 hex of LF text. Milestone: `spec.md` minus CLI-owned lines (with list items). Quick: `title:`, `type:`, `rigor:` lines + `## Spec` up to the next `## ` | spec §3.4 | hash of parsed YAML: misses formatting edits |
| `set` rewrites only CLI-owned lines; all other bytes stay | the hash and user text survive | re-serialize frontmatter |
| `set done` checks only the checklist in 1a; Phase 5 adds the tamper check. No checklist (no `report.md` or no section) = open | seam rule: no stub; done needs a closed list | stub tamper function |
| Initiative `released` and status row 6 need ≥1 milestone | 0 milestones = `plan` not finished | vacuous "all done" |
| `status`: line 1 `specstral <version>`, then unit lines, last line `Next: <command>`. `status <ID>` adds its open checklist items and blockers. Unmerged = local branches in `git branch --no-merged <default_branch>` named `(i\|q\|r)-<id>-*` or `specstral-setup` | `start.md` reads line 1 (§4.3) | free-form output |
| `check` prints `error\|warn <path>[:<line>] <rule>: <message> Next: <action>`; exit 1 on any error. `check <ID>`: that unit's files + global duplicates | §8.4: name the rule and the next action | JSON output |
| Refs: full-form local refs and `(supersedes …)` resolve; bare I/M/Q/R IDs exist in a worktree or ref; blocker `F-##` is in the same file's Findings; `B-###` refs not checked | done backlog rows leave (§2.4) | check B refs |
| Local ID definitions: AC lines, Decisions and Findings ID cells, Amendments lines. One D series per unit. T-## waits for Phase 6 | §3.5 | — |
| Sections allow blank lines and HTML comments. AC line `- AC-##: <text>`. Table headers = §7.4 names, any case, in order | templates carry comments | exact-case headers |
| commit-msg: `src/hooks/commit-msg.ts` → self-contained `plugin/templates/commit-msg` (node shebang, 755). 11 Conventional types, `!` allowed, scope never an ID. Passes git's `Merge …` and `Revert "…"`; strips `#` lines and the scissors cut | setup copies it (§4.4); in `bin/` it would be on PATH | POSIX sh: harder to test |
| Budget check fails over 1,000 always-on tok; prompt lint requires `disable-model-invocation: true` per skill | `details` over-counts user-only skills (spike) | cap at real load: cannot be read |

## Slices
1. `build: scaffold the repo and the free checks`: package.json (`check`, `build`, `test`), tsconfig, `.gitignore`, `plugin.json` (with `author`), `marketplace.json`, `scripts/build.ts` (version from `plugin.json`; outputs `plugin/bin/specstral`, `plugin/bin/package.json`), `scripts/check-bundle.ts`, `check-budget.ts`, `lint-prompts.ts` (§2.5 words, outline sections, referenced files, plugin caps §7.5), `src/cli.ts` with `--version`, usage, exit 2. Proven by: lint tests on fixtures; `npm run check`; `git ls-files -s plugin/bin/specstral` = `100755`.
2. `feat(cli): parse project files`: YAML subset, unit discovery, sections, tables. Proven by: unit tests (accept, reject, unknown keys).
3. `feat(cli): allocate IDs with new`: templates in `plugin/templates/`. Proven by: each type, B prints only, refusals (active initiative, unmerged `i-*`, bad `--in`), parallel test (N processes, unique IDs), two worktrees, IDs from another branch.
4. `feat(cli): set states with approval rules`: transitions, hash, `--approve`, `--ac-tests`. Proven by: each refused transition, hash mismatch, open questions, once per approval, bytes outside CLI lines unchanged.
5. `feat(cli): derive status and the next command`: Proven by: golden files, rows 0–8, first-match order.
6. `feat(cli): lint project files with check`: frontmatter, states and hash, refs, duplicates, section contracts, `design` + `uat: yes`, `config.yaml` keys. Proven by: one pass and one fail fixture per rule.
7. `feat(hooks): add the commit-msg hook`: Proven by: hook tests.
8. `docs: record the eval run method`: `tests.md` gets the spike results (run line with PATH, `plugins:`, canned answers). Proven by: review.

## Test plan
- Unit tests (`node:test`, temp git repos): verbs §8.4; transitions §3.4; `ac_test_commits` format §7.4; ID scan §8.4; status rows §8.4; check rules §7.4; exit codes §8.4. Each refusal message names the rule and the next action.
- Hook tests: valid headers (with scope, `!`, body, trailers); header 73 chars; body and footer line 73; no blank line after header; bad type; ID scope; git merge and revert messages pass; comments stripped (§6.2).
- Smoke evals: none; no skills yet, evals out of scope.
- Manual check: `npm run build`; `marketplace add` + `install` with `CLAUDE_CONFIG_DIR` in the scratchpad; `ls -l` on the cached `bin/specstral` (755); `claude -p --plugin-dir <cached copy> "run specstral --version"` prints the `plugin.json` version. Then `new`, `set`, `status`, `check` by hand on a temp sample project.

## Done-when map
- Spike results in Notes, spec updated → done in this commit (Notes, spec §7.4, §8.3, §8.4).
- CLI tests: each verb, refused transitions, `--approve`, `--ac-tests`, status rows, parallel IDs → slices 3–6.
- Hook tests: valid messages, each limit, git messages → slice 7.
- Installed plugin runs `specstral --version` → manual check.
- `npm run check` passes, phase review → every slice; review at the end.

## Risks
- Context runs short → stop at a slice boundary; resume from `git log`.
- `claude plugin details` or `validate` output changes → the script fails with the raw output; fix the parser, not the cap.
- The ref scan is slow → scan each unique `.specstral/` tree once.
- Parallel test flaky → fix the lock, never add retries to the test.
