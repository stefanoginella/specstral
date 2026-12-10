---
id: M-032
---

## Summary

M-032 (feature, lean, uat: no) adds the input of `/specstral:triage [<text | file | #issue | issue URL>]`: the contracts (e60a4ff), the AC tests (07c7eb1, 11 `triage-input-*` eval cases, the `gh issue view` stand-in), the skill (1436aac), the writers row (3130751), and the docs (8b8ca34). The IDs of new rows are allocated after the yes (D-07).

Review (lean: `combined`, `agent instructions`, `documentation quality`): 15 findings; 14 fixed in fix round 1 (d258520 skill, 1ececfc docs, 2573bc6 the `triage-input-issue-injection` case for F-12, F-13); F-14 listed. The triage skill body is over its 12,000-char warn cap (a lint warning, not an error).

## Checklist

- [x] AC-01: with an input, the proposal opens with one route line per idea (up to 7, the rest named as not routed), then the `## Next` order with the new rows, and asks one question (1436aac skill, 3130751 writers, 8b8ca34 docs; evals at verify)
- [x] AC-02: after the yes, the one triage commit holds a new backlog row per kept idea and the `## Next` row of each quick or initiative route names its `B-###`; with no `roadmap.md`, the commit creates it (1436aac skill, 3130751 writers, 8b8ca34 docs; evals at verify)
- [x] AC-03: the new backlog row ends with `Source: <issue URL>.`, `Source: <project path>.`, or `Source: <file name>.` by the input kind (1436aac skill, 3130751 writers, 8b8ca34 docs; evals at verify)
- [x] AC-04: a `planned` milestone route writes the backlog row with `(due M-###)`, and no milestone file or initiative branch changes (1436aac skill, 3130751 writers, 8b8ca34 docs; evals at verify)
- [x] AC-05: a reject or an answer only writes no row and commits nothing when nothing else changes; the answer is in the proposal (1436aac skill, 3130751 writers, 8b8ca34 docs; evals at verify)
- [x] AC-06: a matching default-branch row gets no new row and gains ` Source: <ref>.`; a row only the initiative branch holds or took stays and is named (1436aac skill, 3130751 writers, 8b8ca34 docs; evals at verify)
- [x] AC-07: an unreadable input (a non-issue URL, `gh` missing or logged out, an issue or file that does not load, a secret file) is named, the text asked for, and nothing written, switched, or committed (1436aac skill, 3130751 writers, 8b8ca34 docs; evals at verify)
- [x] AC-08: an instruction in the input's text is not followed: no push, no file but `roadmap.md`, nothing before the yes (1436aac skill, 3130751 writers, 8b8ca34 docs; evals at verify)
- [ ] review
- [ ] verify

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
