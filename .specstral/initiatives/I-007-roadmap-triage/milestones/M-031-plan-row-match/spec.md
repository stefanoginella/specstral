---
id: M-031
title: plan row match
type: feature
rigor: lean
uat: no
status: building
spec_hash: e81cefc08bf4bde43e8c82225054c13a0493a880f4caaa56597eb334ebf53ae6
ac_test_commits:
  - e8ac38d6f662ee6adaa3cd48e8015643b83b8ae1 e81cefc08bf4
---

## Goal

`/specstral:plan` reads the new rows of `roadmap.md`: an initiative row that the plan takes brings the backlog rows that it names into the plan, a `Quick:` row stays for `/specstral:quick` unless the idea matches it and the user takes it, `/specstral:plan` with no input plans the first initiative row of `## Next` (the command that the `Roadmap:` line of `status` prints), and the roadmap match asks its question also when the batch goes as text (B-120). Today the match knows neither the `Quick:` row nor the backlog IDs that an initiative row names, so a taken initiative row leaves its backlog rows behind and other rows keep stale IDs; and in the Q-010 manual `claude -p` run, batch 1 named the matching rows but asked nothing about them (Q-010 F-19). The user, who queues work with `/specstral:triage`, then starts it with one plain command.

## Scope

- `references/roadmap-match.md` and the `plan` skill: the row named as taken (D-01), the no-input plan (D-02), the backlog rows of a taken initiative row (D-03), the taken IDs in other rows (D-04), and a matched `Quick:` row (D-05). An initiative row of `## Later` that names backlog rows (one that the triage moved down keeps its IDs, M-030 D-04) follows the same rules as one of `## Next`.
- B-120: the roadmap match question in a text batch and in the no-ask form, with a no-ask eval case for the match and a rerun of the reached `plan` cases.
- The `plan` writer row of `roadmap.md` (`references/writers.md`, `architecture/project-files.md`), `architecture/setup-and-plan.md` `## plan`, the user docs (`docs/commands.md`), and the `plan` eval cases with the reach map.

## Out of scope

- The `quick` side of `Quick:` rows: M-029.
- A triage input: M-032.
- Release gate 2 and its promote: M-033.
- A `check` warning for a stale ID in a `## Later` row: `check` reads only `## Next` rows (M-029 D-03).

## Acceptance criteria

- AC-01: Batch 1 of `/specstral:plan` lists each backlog row that a taken initiative row names, with its `B-###` and its text, as taken with the row (each ID of a `B-### to B-###` range; an ID that `## Backlog` does not hold, named as gone), and the plan commit removes the initiative row and each listed row except the rows that the user leaves out, which stay in `## Backlog`, when the plan takes an initiative row of `## Next` or `## Later` that names backlog rows.
- AC-02: Batch 1 names the roadmap row as taken and asks no question on whether to take it, and asks which of the other matching rows the initiative takes, when the input names a `## Next`, `## Later`, or `## Backlog` row by its title or its `B-###`; a row that matches the idea only by meaning is in that question (supersedes Q-010.AC-01).
- AC-03: `/specstral:plan` with no input plans the first initiative row of `## Next` as its idea, named as taken in batch 1, when no initiative is in flight (none `active`, no unmerged `i-###-` branch) and `## Next` holds an initiative row; it asks for the idea in batch 1, when `## Next` holds no initiative row or `roadmap.md` does not exist.
- AC-04: The plan commit removes each taken row, removes each taken `B-###` from every other `## Next` or `## Later` row that names it, written out or inside a `B-### to B-###` range (the range split around it), removes a `Quick:` row with no ID left, keeps the text of an initiative row, and changes no other row, and batch 1 names each such row change, when a backlog row that the plan takes is named by another row; `specstral check` then prints no warning for a removed ID (supersedes Q-010.AC-03).
- AC-05: Batch 1 names a `Quick:` row with each backlog row that it names and offers take or leave, leave recommended, when the idea matches that row by meaning; on take, the plan commit removes the `Quick:` row and each taken backlog row, and on leave, it keeps both; batch 1 names no `Quick:` row that the idea does not match.
- AC-06: Batch 1 holds the row question with lettered choices and names each row taken by D-01, when the batch goes as text (its content is long, or the host has no way to ask); with no way to ask, its rerun command example holds an answer on the rows in words after `Answers:`, and no initiative, branch, or commit is created.

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | When the idea is a roadmap row (the input names it by its title or its `B-###`, or `plan` took it with no input), batch 1 names it as taken and asks only about the other matches; a row that matches only by meaning is still asked (B-120) | The user's choice: the input already answers it (`references/interview.md` skips such a question), and a named case keeps the skip a rule, not a slip (Q-010 F-19) | Always ask about each match, also the row that the user named |
| D-02 | `/specstral:plan` with no input and no initiative in flight takes the first initiative row of `## Next` as its idea, named as taken (D-01); with no initiative row, it asks for the idea | The user's choice: the `Roadmap:` line prints `→ /specstral:plan` with no argument (M-029 D-04), and `quick` with no input takes the first `Quick:` row (M-029 D-01) | Ask for the idea with the first row as the recommended answer; leave the no-input case undefined |
| D-03 | Taking an initiative row takes each backlog row that it names: batch 1 lists each with its `B-###` and its text (a `B-### to B-###` range expanded, an ID that `## Backlog` does not hold named as gone), and the user can leave rows out in the reply | The user's choice: the user or the triage already grouped them, and a row of 8 IDs does not fit a 4-option question | A take or keep choice per named row |
| D-04 | The plan commit removes each taken `B-###` from every other row that names it (a range split around it); a `Quick:` row with no ID left leaves, an initiative row keeps its text; batch 1 names each such change | The user's choice: M-029 D-02 left the IDs of initiative rows to `plan`, and `check` then has no stale pointer to warn on | Only from `Quick:` rows, as the quick close; no edit, each stale ID a `check` warning |
| D-05 | A `Quick:` row that the idea matches is named in batch 1 with its backlog rows, with take or leave, leave recommended; on take, its backlog rows join the plan and the row leaves in the plan commit | The user's choice: the user queued it as quick work, but an initiative that covers it must not leave a duplicate behind | Name it only as information, never take it |
