---
id: M-037
title: reference split
type: feature
rigor: strict
uat: no
status: building
spec_hash: 2b703fbfd9e32e6e18189a2e9886d9cccd275d81ea62a0e0a73286cc1c04643d
ac_test_commits:
  - 978118aef21c76c770bb986d58c64eb906d5c35b 184f659597b2
  - 336de1dfbf90463cc19897a569cf209dcc63d410 96cafc1bca31
  - 85a97390b07d348049e5a71af27d511fd84e5cc1 2b703fbfd9e3
---

## Goal

A `build`, `quick`, or `uat` session reads all of `build-rules.md` (30 kB) and `review.md` (27 kB), although a `lean` unit uses none of the `strict` lenses and panels, a `feature` unit none of the `guard`, `docs`, `spike`, and `design` rules, a unit review none of the ad-hoc review block, and a session without a `workspace:` key none of the workspace rules (about 9 kB of `build-rules.md` alone). `quick`, the path for the smallest work, loads the most (30,156 tokens), and `roadmap-match.md` (15 kB) adds rules of `plan` to every quick, define, and triage. This milestone splits these references into a core part and parts that a session reads only when its condition holds, and moves the workspace text of the core references into workspace-only files, so a `lean` build, a small quick, and a non-workspace session load less, with no rule lost (I-008 D-05, B-028, B-029, B-111). It also fixes the turn that ends at a gate written as text (B-102), and guards the spec pointers that the move touches (B-262). For the user of Specstral, every command costs fewer tokens and keeps its context sharper; for this repo, the later audits (M-039, M-040) edit smaller files.

## Scope

- `build-rules.md` and `review.md`: a core part, and parts by rigor, unit type, and mode: the `strict` lenses and panels, the `guard`, `docs`, `design`, and `spike` rules, the live-write rules (D-02), the ad-hoc review block, and the `uat` fix rules (I-008 D-05).
- `roadmap-match.md`: a core part and a part per command (D-04).
- The workspace text of `start.md`, `close.md`, `routing.md`, `agents.md`, `build-rules.md`, and `review.md` in workspace-only files, read only when `config.yaml` has a `workspace:` key, or by a `setup` run that turns workspace mode on (D-18); the agent files keep their `- Workspace:` line (B-111, B-028).
- A quick of 3 ACs or fewer reads only its parts (B-029).
- B-102: the cause of the gate-as-text turn end, found in kept traces, and its fix (D-03).
- The budget check: lower command caps (D-05), and a cap row for each reference file that no command row counts (D-06).
- B-262: a prompt-lint guard for the spec pointers, and the spec pointers into the moved sections (D-01, M-036 D-04).

## Out of scope

- A CLI pointer to the current step (I-008 D-05).
- Step detail of the skill bodies: M-038.
- Wording cuts by the prompt rules: M-039 (skills and references), M-040 (agent files and template comments).

## Acceptance criteria

- AC-01: `node scripts/check-budget.ts` prints a load below today's for `build` (22,412 tokens), `quick` (30,156), `uat` (23,912), `review` (13,585), `define` (14,498), and `triage` (12,917), a load at or below its cap for `plan`, and each of these caps equals its new load rounded up to the next 100 tokens, when it runs on the plugin of this milestone.
- AC-02: `node scripts/check-budget.ts` fails and names the file, when a `plugin/references/` file that no command row counts has no cap row of its own or is over its cap; it passes on the plugin of this milestone.
- AC-03: Each rule of `build-rules.md`, `review.md`, and `roadmap-match.md`, and each workspace rule of `start.md`, `close.md`, `routing.md`, and `agents.md`, at commit 6587767, is in exactly one plugin reference file with its Why, changed only in its pointers to other rules; the core file of each split names each of its parts with the condition under which a session reads it; and `node scripts/lint-prompts.ts` fails and names the file, when a moved lint-equal line (`- Workspace:`, `- Workspace writes:`, `- App run:`, `- Major HOW choice:`) differs from a copy or is missing in its new home, when the plugin files are read.
- AC-04: A session reads no part whose condition does not hold: no `strict`, unit-type, live-write, ad-hoc, `uat` fix, or workspace part, and no `roadmap-match.md` part of another command, when the eval cases `build-lean`, `quick-small-fix`, and `define-approve` run.
- AC-05: A session reads each part whose condition holds, before the step that needs it: the `strict` part in `build-strict`, the unit-type part in `build-guard`, `build-design`, and `build-spike`, the live-write part before the live-write question in `build-live-write` and `uat-live-write`, the ad-hoc part in `review-adhoc-branch`, the `uat` fix part in `uat-fix-security`, the workspace files in `build-workspace` and `quick-workspace`, and the `plan` part of `roadmap-match.md` in `plan-roadmap-match`, when those eval cases run.
- AC-06: Each eval case that AC-04 and AC-05 name, and each core case, scores at least its M-034 baseline score at one run, or a mean of at least that score minus 0.10 at 3 runs, when they run at the end of the build on the plugin of this milestone (D-17).
- AC-07: `define-approve`, `define-uat-person`, and `quick-insist-interface` each score a mean of 0.8 or more at 3 runs, when they run on the plugin of this milestone.
- AC-08: `node scripts/lint-prompts.ts` fails and names the file and the pointer, when a spec pointer in `.specstral/architecture/` names a plugin file or a section heading that does not exist; fails and names both files and the first words of the run, when a `.specstral/architecture/` file and a plugin `.md` file share a run of 40 or more words that the allow list does not hold with a reason; and passes on the files of this milestone.

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | Take B-262: a prompt-lint guard that fails on a spec pointer whose plugin file or section heading is missing, and on a run of 40 or more words shared by a `.specstral/architecture/` file and a plugin `.md` file, with an allow list and reasons | The user's choice in batch 1: this milestone moves sections that about 18 spec pointers name (M-036 D-04), and the guard proves each one still lands | Keep the row for later; reject it (pointers fixed by hand, drift caught only by review) |
| D-02 | The live-write rules move to a part of their own; the core keeps one line: no write to a service outside the project without the user's yes, and read the part before any such write | The user's choice in batch 1: the stop stays in every session, and the procedure (about 3.5 kB) loads only when a write comes | Stay in the core (no saving); a part read only when the spec, plan, or `## External services` names a live service (a write that no file predicted meets no procedure) |
| D-03 | B-102: build first runs `define-approve`, `define-uat-person`, and `quick-insist-interface` 3 times each at the base with kept traces, then fixes the cause that the traces show | The user's choice in batch 1: `quick-insist-interface` scored 1.00 in v0.21.0 with today's `start.md` wording, so the da133f5 wording is not a proven cause | Restore the pre-da133f5 wording (a second round if wrong); both |
| D-04 | `roadmap-match.md` also splits by command, so `quick`, `define`, and `triage` read only their rules | The user's choice in batch 1: `quick` has the largest load (30.2k tokens, `scripts/check-budget.ts`), and a quick uses about 2 of the 14 rules of this 15 kB file (B-029) | Split only `build-rules.md` and `review.md` (D-05 as written), `roadmap-match.md` later |
| D-05 | Each command cap whose load drops goes to its new load, rounded up to the next 100 tokens, in this milestone | The user's choice in batch 2: M-034 D-02 sets a cap at the current size, and a cap left high lets the next edit regrow the load unseen | Leave the caps for M-040 |
| D-06 | Each reference file that no command row counts (the new parts included) gets a token cap row of its own, as each agent file has; a file with no row fails | The user's choice in batch 2: a conditional file with no cap can grow unseen, and the agent files already work this way (`AGENT_CAPS`) | A row per rigor (`build strict`: core plus parts; many rows, a shared part counted twice); no cap until M-040 |
| D-07 | The core reference names each part with its condition; a skill's `## Read first` keeps one line per core file and gains none per part | The user's choice in batch 2: one home per condition, shared by `build`, `quick`, and `uat`, and no skill body grows (`define`, `quick`, and `uat` sit at their 12,000-char cap, M-038) | A line per part in each skill's `## Read first` (the same condition in 3 skills) |

## Amendments

- D-15: The AC tests of AC-03, AC-04, AC-05, and AC-08 get stronger (review F-16 to F-23): AC-03 checks short rules, a cut from one of several homes, a Why in the file of its rule, and data paths and words beyond pointers; AC-04 catches every read tool of a part, `setup-workspace.md` and `release-workspace.md` included; each AC-05 read comes before the step that needs it; AC-08 checks a pointer with several sections. A moved Why splits with its rule (review F-01, F-11). The user's choice at gate 3 (1A).
- D-16: The `define-uat-person` scaffold scripts the gate-1 approval, with a match on the approval question only (review F-12, F-15). Its AC-07 base drop came from the missing scripted answer (record D-14). The user's choice at gate 3 (2A).
- D-17: AC-06 runs the cases that AC-04 and AC-05 name and the core cases at the end of the build, under the $140 cap; the other reached cases run in the full suite before the release (review F-13, record D-12). The user's choice at gate 3 (3A).
- D-18: A `setup` run that turns workspace mode on reads `workspace.md` before its first client read, as its `workspace:` key comes only with the setup commit (review F-02). The user's choice at gate 3 (4A).
- D-19: Each AC-05 order grader is one grader per name, and the grader test reads every grader of a case, duplicates included (review F-43: 336de1d left 3 copies under one name, the first one broken). The user's choice at gate 3.
