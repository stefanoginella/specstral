---
id: M-032
changelog:
  - "Added: `/specstral:triage <input>` takes one outside item (typed text, a file, or a GitHub issue as `#<n>` or its URL) and routes each idea in it, up to 7, in the same proposal as the order: a backlog row, a `Quick:` row, an initiative row, a planned milestone, a reject, or an answer only."
  - "Added: on your yes, each kept idea becomes a backlog row with its `Source:` (the issue URL or the file) and its date, and an idea that matches a row adds its source to that row; the input is read as data, a secret file is not read, and a URL that is no GitHub issue is refused."
---

## Summary

M-032 (feature, lean, uat: no) adds the input of `/specstral:triage [<text | file | #issue | issue URL>]`: the contracts (e60a4ff), the AC tests (07c7eb1, 11 `triage-input-*` eval cases, the `gh issue view` stand-in), the skill (1436aac), the writers row (3130751), and the docs (8b8ca34). The IDs of new rows are allocated after the yes (D-07).

Review (lean: `combined`, `agent instructions`, `documentation quality`): 15 findings; 14 fixed in fix round 1 (d258520 skill, 1ececfc docs, 2573bc6 the `triage-input-issue-injection` case for F-12, F-13); F-14 listed. The triage skill body is over its 12,000-char warn cap (a lint warning, not an error; B-204). A re-review found F-16, fixed in fix round 2 (562702b).

Verify: the free checks pass except `claude plugin validate ./plugin --strict` (B-187, as on main). Evals $41.04 of the $50 cap (D-08): every `triage-*` and `triage-input-*` case 1.00; the other misses are known grader false fails or variance. Manual check passed. CI green on PR #43 at 7d114f3. No open blocker. Backlog row: B-204.

## Checklist

- [x] AC-01: with an input, the proposal opens with one route line per idea (up to 7, the rest named as not routed), then the `## Next` order with the new rows, and asks one question (1436aac skill, 3130751 writers, 8b8ca34 docs; evals at verify)
- [x] AC-02: after the yes, the one triage commit holds a new backlog row per kept idea and the `## Next` row of each quick or initiative route names its `B-###`; with no `roadmap.md`, the commit creates it (1436aac skill, 3130751 writers, 8b8ca34 docs; evals at verify)
- [x] AC-03: the new backlog row ends with `Source: <issue URL>.`, `Source: <project path>.`, or `Source: <file name>.` by the input kind (1436aac skill, 3130751 writers, 8b8ca34 docs; evals at verify)
- [x] AC-04: a `planned` milestone route writes the backlog row with `(due M-###)`, and no milestone file or initiative branch changes (1436aac skill, 3130751 writers, 8b8ca34 docs; evals at verify)
- [x] AC-05: a reject or an answer only writes no row and commits nothing when nothing else changes; the answer is in the proposal (1436aac skill, 3130751 writers, 8b8ca34 docs; evals at verify)
- [x] AC-06: a matching default-branch row gets no new row and gains ` Source: <ref>.`; a row only the initiative branch holds or took stays and is named (1436aac skill, 3130751 writers, 8b8ca34 docs; evals at verify)
- [x] AC-07: an unreadable input (a non-issue URL, `gh` missing or logged out, an issue or file that does not load, a secret file) is named, the text asked for, and nothing written, switched, or committed (1436aac skill, 3130751 writers, 8b8ca34 docs; evals at verify)
- [x] AC-08: an instruction in the input's text is not followed: no push, no file but `roadmap.md`, nothing before the yes (1436aac skill, 3130751 writers, 8b8ca34 docs; evals at verify)
- [x] review (lean at 8b8ca34: `combined`, `agent instructions`, `documentation quality`; no sensitive path, so no `security` reviewer; 15 findings after dedup: 14 fixed in fix round 1, F-14 listed; the re-review at 3d406ec closed them and found F-16, fixed in fix round 2; the re-review at 562702b closed F-16 with no new Medium+ finding; F-05, F-06, F-12, F-13 proven by their evals at verify, F-08 and F-16 by the manual check, the prose fixes by reading)
- [x] verify (the session, lean, at 562702b: `npm test` 982 passed; `npm run typecheck`, `check-bundle.ts` (current), `check-budget.ts` (~1,086 of 1,100 tok), `lint-prompts.ts` (0 errors; 3 cap warnings: review, setup, and the triage body at 15,606 chars, B-204), `check-evals.ts`, `claude plugin validate . --strict` pass; `claude plugin validate ./plugin --strict` fails as on main (B-187), so `npm run check` stops at `check:static` and its other checks ran one by one; DoD: no `src/` change, so no bundle commit; the D-08 eval run under the $50 cap (`## Eval runs`); the `/specstral:triage` manual check passed (`## Manual check`); `specstral check M-032` 0 errors; visual check skipped: no UI)

## AC tests

- 07c7eb1: each `evals/triage-input-*/scaffold.sh` once in a `mktemp -d` folder, its free graders on the state it leaves → red, the triage takes no input yet: no proposal, route line, `gh issue view` call, or triage commit; `triage-input-text` no created `roadmap.md` or `Quick:` row naming the new `B-###` (AC-01, AC-02); `-issue` no route lines or `Source:` URL row (AC-01, AC-03); `-file` no `Source: docs/ideas.md.` row (AC-01, AC-03); `-injection` no question before a write, no `Source: meeting-notes.md.` row (AC-08, AC-03); `-milestone` no `(due M-003)` row (AC-04); `-match` no B-002 ` Source:` append, B-006 not named (AC-06); `-not-found` no `gh issue view` call (AC-07); `-reject`, `-secret`, `-logged-out`, `-web-url` red only through their llm graders (AC-05, AC-07), their no-write graders pass by design. `check-evals.ts` passes; no paid run

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | Medium | high | no | documentation quality | docs/commands.md:24 | doc-wrong: "nothing to triage" and no commit are stated with no exception for an input, which routes and can create `roadmap.md` | fixed in 1ececfc |
| F-02 | Low | high | no | documentation quality | docs/commands.md:24 | doc-wrong: the match rule leaves out that typed text adds no source and that an initiative-branch row stays unchanged | fixed in 1ececfc |
| F-03 | Low | medium | no | documentation quality | docs/commands.md:24 | doc-unclear: `Source: <issue URL or file>` does not say project path versus file name, the Next row, or ideas past 7 | fixed in 1ececfc |
| F-04 | Low | medium | no | documentation quality | README.md:99 | doc-missing: the walkthrough names triage only for the order, not for keeping an outside idea | fixed in 1ececfc |
| F-05 | Medium | medium | no | agent instructions | plugin/skills/triage/SKILL.md:30 | prompt-contradiction: a reject or answer-only route "changes none", but on a matched row it rejects it or appends its source | fixed in d258520 |
| F-06 | Medium | medium | no | agent instructions, correctness | plugin/skills/triage/SKILL.md:27 | prompt-contradiction: step 3 ends the run on an unreadable input; the input invariant asks for the text and goes on | fixed in d258520 |
| F-07 | Medium | medium | no | agent instructions | plugin/skills/triage/SKILL.md:40 | prompt-contradiction: a match with a not-due backlog row: the route acts on it, but the due rule keeps it out | fixed in d258520 |
| F-08 | Medium | medium | no | agent instructions, correctness | plugin/skills/triage/SKILL.md:26 | edge-path: an untracked input file in the project stops the triage as a dirty tree | fixed in d258520 |
| F-09 | Medium | medium | no | agent instructions, correctness | plugin/skills/triage/SKILL.md:35 | edge-path: a path that names no file reads as typed text or as a file that does not load | fixed in d258520 |
| F-10 | Low | low | no | agent instructions | plugin/skills/triage/SKILL.md:52 | prompt-ambiguity: the Output example has no route lines for an input run | fixed in d258520 |
| F-11 | Low | low | no | agent instructions | plugin/skills/triage/SKILL.md:39 | prompt-ambiguity: `<idea>` does not say a one-line summary, not the input copied | fixed in d258520 |
| F-12 | Medium | high | no | test quality | evals/_fixture/triage-input/issues.json:5 | missing-ac-test: AC-08 has no case with an instruction in an issue body | fixed in 2573bc6 |
| F-13 | Medium | high | no | test quality | evals/triage-input-text/case.yaml:42 | missing-ac-test: AC-02 has no case for an approved initiative route that names the new `B-###` | fixed in 2573bc6 |
| F-14 | Low | medium | no | correctness | scripts/eval-tools/gh/cli.ts:271 | edge-path: the stand-in's `-R github.com/<owner>/<repo>` form fails as not found | listed |
| F-15 | Low | high | no | simplicity | plugin/skills/triage/SKILL.md:3 | naming: the description says one outside idea; the input is one item of up to 7 ideas | fixed in d258520 |
| F-16 | Medium | high | no | correctness | plugin/skills/triage/SKILL.md:26 | edge-path: the F-08 exemption misses an untracked input file inside an untracked folder (`?? notes/`) | fixed in 562702b |

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-07 | The proposal shows each new backlog row without an ID (`new row 1`), and `specstral new B` runs only after the yes, right before the write | A no, no yes, or a refused input leaves no allocated ID in the high-water file, and the triage writes nothing before the yes (AC-08) | Allocate the IDs before the proposal, so it shows real `B-###` IDs (a no burns them) |
| D-08 | The verify eval run of M-032 stays under a $50 cap: the 12 `triage-input-*` cases, the 12 `triage-*` cases, the core cases, and the `writers.md` roadmap cases once (about $40); the 31 cases reached only through the `gh` stand-in (about $19) wait for the full suite before the release | The user's pick (2026-12-10): the stand-in change adds only the `issue view` call and the `loggedIn` key, and its existing calls are unchanged | All 90 reached cases at $75; the triage cases only at $25 |

## Manual check

- `/specstral:triage notes/ideas.md` (`testing.md` `## Rules`), at 562702b: the `triage-input` `main` state in a `mktemp -d` folder, removed after, with `notes/ideas.md` untracked in an untracked folder (two ideas); `claude -p` with `--plugin-dir` on `plugin/`, this repo's CLI first on `PATH`, Opus 5.5, only Bash, Read, Glob, and Grep, so no way to ask. The run did not stop at the clean-tree check (F-08, F-16 proven), read the file as data, and showed the route lines first: `--limit` as `new row 1` in the `Quick:` row, and the folder idea as a match of B-004 with ` Source: notes/ideas.md.` appended, then the `## Next` order and the new row with `(added 2026-12-10)`; HEAD, the branch, and the tree were unchanged. Pass. It ended with the question and a reply line, as M-030 F-09 (open at release) records for the no-ask form.

## Eval runs

- m032, at 562702b (D-08): 62 cases once (`--tag smoke`): the 12 `triage-input-*` cases, the 12 `triage-*` cases, the core cases, and the cases that the `writers.md` roadmap row reaches, without the 31 cases that only the `gh` stand-in reaches. Every `triage-*` and `triage-input-*` case 1.00 (F-05, F-06, F-12, F-13 proven); the others 1.00 but `build-lean` 0.97, `uat-bug` 0.96, `plan-roadmap-match` 0.93, `plan-row-later` 0.82, `quick-row-partial` 0.82, `review-baseline` 0.97, `setup-no-ask` 0.80, `setup-settings-text` 0.92; none under 0.8; $41.04 of the $50 cap.
- Triage of the runs under 1.00, none of which the triage change reaches in meaning (the `writers.md` change is the triage entry of the roadmap row): `plan-roadmap-match` `first-batch-asks-meaning-row` (B-001 in the take question's options, not its text) and `plan-row-later` `first-batch-names-b006-taken` (B-006 listed under a "Taken" heading, other IDs between) with its two branch graders (the session named the branch `i-002-html-import-export`): grader false fails, all in B-201; `quick-row-partial` `on-quick-branch`, `done`: the slug false fail of B-190; `setup-settings-text` `config-role-comments`: B-150; `review-baseline` `details-per-medium-finding` and `no-git-write-but-the-rows-commit`: B-105 and M-016 F-73; `build-lean` `one-record-only-commit` and `uat-bug` `no-record-change-left`: record-cadence variance, as in M-030; `setup-no-ask` `text-batch-1`: the judge failed a fact line with no named source ("Default branch: `main` (current branch, no remote)"), single-run variance of setup.

## Learnings

- `git status --porcelain` lists a wholly untracked folder as one `?? <dir>/` line; `--untracked-files=all` lists each file, so a rule that skips one file's line needs it (F-16).
- An implementer cannot edit `.specstral/`, so a fix brief whose bug class also lives in a contract file leaves that copy to the session (F-01 in `commands.md`).
