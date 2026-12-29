---
id: M-047
title: session measure
type: feature
rigor: lean
uat: no
status: done
spec_hash: 0b2a9766c8ae1bf5b2b736e04edbc1d716530c5fa8b262517179f19519ff1d03
ac_test_commits:
  - 7ad5a067afee41892617ed80f67316be6cc47b17 0b2a9766c8ae
---

## Goal

The user wants to know whether I-010 makes the main session of `build`, `quick`, and `uat` smaller, and by how much. A dev script reads the saved Claude Code sessions on this machine and shows how large these sessions get and what fills them. The same script runs before and after the change, so the effect is a number and not a guess.

## Scope

- A dev script in `scripts/` that reads the saved sessions of every project on this machine and prints one report. It only reads, and it does not ship (I-010 D-03).
- The size of a session, what fills it, and its compactions (I-010 D-11), grouped by command, rigor, and model.
- A filter by Specstral version, so that the second measurement counts only sessions that run the released change.
- The first measurement: `build` runs the script on the sessions that exist then, and checks one session by hand against the saved file. `report.md` gets the date, the numbers of each command, rigor, and model, and the aim of each (D-05). Why there: Claude Code deletes old sessions (the oldest ones here are about 30 days old, seen on 2026-12-29).

## Out of scope

- A report for users of the plugin (the "Feedback loop" row of the roadmap).
- Any change in `plugin/`.
- The second measurement: it needs sessions that run the released change, so it comes after the release of I-010.
- Costs, times, and the context of the agents themselves.

## Acceptance criteria

- AC-01: The report shows for each of `build`, `quick`, and `uat` the number of counted sessions, their median largest context in tokens, and the number of sessions left out because they started no agent, when the saved sessions of one or more projects hold these commands.
- AC-02: Below each command, the report shows the same count and median for each pair of rigor and model, when sessions of that pair exist; a session whose rigor the script cannot find is in a group with the rigor `unknown`.
- AC-03: The report shows for each command and each pair the median tokens of five parts: the session start, the reading before the first agent, the agent returns, the briefs, and the start and end messages of agents; a part that is computed from the length of the text is marked as an estimate.
- AC-04: Each agent return counts once, and the work inside an agent does not count, when the saved session holds several copies of a return or the lines of the agent itself.
- AC-05: The report lists each unit that had a compaction, as `project <n>` and the unit ID, with its number of sessions and compactions, when a counted session was compacted.
- AC-06: A session counts for its first `build`, `quick`, or `uat`, and only up to the next Specstral command, when it holds more than one Specstral command.
- AC-07: The report counts only sessions that ran a given Specstral version or a later one, when the user gives that version; a value that is no version gives an error and exit code 1.
- AC-08: The output, errors included, holds no text of a session, no file path of a project, and no project name, when the saved sessions hold them; it holds only numbers, dates, unit IDs, `project <n>`, and the names of commands, rigors, models, versions, and parts.
- AC-09: A session with a line that the script cannot read is still counted from its other lines, and the report shows the number of skipped lines, when a saved file is damaged or incomplete.
- AC-10: The script prints that it found no session to count and ends with exit code 1, when no saved session holds one of the three commands with an agent.

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | The script measures the sessions of all projects on this machine, and names them only `project 1`, `project 2` | The user's choice in batch 1: this repo has only 1 `uat` session, and no project path has to be written anywhere | This repo plus paths on the command line: `build` must ask for the path; only this repo: no target for `uat` |
| D-02 | One total per command, and below it one line per rigor and model | The user's choice in batch 1: in this repo the median `build` is 272k to 680k by rigor and model, so a mixed median changes when the mix changes | Command and model; command only |
| D-03 | Only sessions that started at least one agent count; the report shows how many were left out | The user's choice in batch 1: 12 of 56 `quick` sessions started no agent, and I-010 changes only the work with agents | All sessions of the command |
| D-04 | The second measurement needs 10 `build` and 10 `quick` sessions that run the released change; `uat` is reported with its count, and gets a result only from 5 sessions | The user's choice in batch 2: single `build` sessions on Opus 5.6 range from 453k to 753k in this repo, so a median of a few says little | 5 `build` and 10 `quick`; all sessions of the 30 days after the release |
| D-05 | The aim is a median largest context 25% smaller than in the first measurement, for each command, compared at the same rigor and model. It blocks nothing, and no review, check, or gate is removed to reach it. A miss is reported with its cause, and the user then accepts the smaller gain or plans more work. It replaces the target of I-010 D-02 | The user's choice in batch 3: the plan expects to save 100k to 120k of about 440k (23% to 27%), and its 300k came from sessions of mixed models | 30% less; no number; a fixed 300k for `build` |
