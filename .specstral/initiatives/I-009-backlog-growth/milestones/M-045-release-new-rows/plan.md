## Approach

- Prompts, contracts, and user docs only, with no CLI change and no new bundle (D-04). The release already reads and writes `roadmap.md` in the session.
- The rule has one home: a new section `## New backlog rows` in `plugin/references/release-order.md`. The gate-2 list of `plugin/skills/release/SKILL.md` gets one short item that names it. Why: each release reads that file before its list, also a combined one, a workspace one, and a resumed one, and the skill body has about 1,200 characters left under its limit of 12,000.
- How the session finds the rows: `git diff --unified=0 <merge base> <unit branch> -- .specstral/roadmap.md`. A new row is an added `- B-###:` line whose ID is on no removed line of the same diff. Why: an older row with a changed text shows as a removed and an added line with one ID, so it does not count as new, and a row that was added and removed again does not show at all. The removed IDs with no added line are the rows that no item may name (the rule of today), so one command serves both rules. With no `roadmap.md` in the merge base, every row is new.
- The list reads the rows of the unit branch before step 1 of the order. Rows that come from the default branch with the merge of step 1 are not new rows of the unit.
- A drop is a reject for step 2 of the order: the row leaves `## Backlog`, and its ID leaves each `## Next` row, by the rule that is there. The item names a `## Next` row that would change, as the due item does.
- The release commit message holds words of a dropped row, and row text can come from an issue. So with a dropped row, the session writes the message with the file tools to a file in `.specstral/.local/tmp/`, runs `git commit -F <file>`, and removes the file. One line per dropped row, `- Backlog: dropped B-###, <a few words>`, at most 72 characters. Why: a backtick or a `$` in a shell argument runs as a command, and `plugin/references/triage-commit.md` has the same form and the same file.
- The order "the first item that a row fits" gets the new rows as its fourth place. The line that counts the other rows leaves the named new rows out.
- An unclear drop uses the rule of today, "ask again only when an edit leaves an item unclear". The new section says what is unclear for a drop: the words fit no open row, or can mean different rows.
- Combined release: `plugin/references/release-combined.md` repeats the row items of the release skill in its gate-2 list and in its `## Resume`, so both get the new rows, per quick, each against the merge base of its own branch. The two workspace files name no row item: they take the root list as it is, and their rule for client text already forbids a `B-###`.
- Resume after the release commit: the list shows only the steps still to do, so it needs no new rule.
- Prompt size: `release` has 9,654 of 9,700 tokens, and `release-combined.md` 4,071 of 4,100. The new text needs about 350 and 60 tokens. First cut text that says the same thing twice in these files. Then raise the caps in `scripts/check-budget.ts` to the new size, rounded up to the next 100, with the reason in the commit body.

## Tasks

- T-01: The contracts: `architecture/release-and-quick.md` `## release` (a line for the new rows with D-01 to D-06, the fourth place in the order of the items, the line "No other open roadmap row is named", the release commit), and `architecture/combined-release.md` `## Gate 2` and `## Resume` (D-07).
- T-02: The single release: `release-order.md` (the new section, step 2, and the introduction), the item and the order in the release skill, the caps, and the `release` row of `docs/commands.md`. Its AC tests are green (AC-01 to AC-08, AC-12).
- T-03: The combined release and the release that is run again: `release-combined.md` `## Invariants` and `## Resume`, and its cap. A read of `release-workspace.md` and `release-combined-workspace.md` shows that both take the new item from the root list. Its AC tests are green (AC-09 to AC-11).
- T-04: The row "A real problem gets no backlog row and is forgotten" and the row of the live writes in `testing.md` `## Risks` name the new protection and its eval cases.

## Test design

Two levels. Eval cases on the sample project prove the behavior: their graders read the questions in `.git/eval-user.jsonl`, the roadmap listing, and the git state at the end. Free text tests in `test/release-new-rows.test.ts` check each rule in the release prompts, and find it by its content, as `test/release-gate-list.test.ts` does. Each new case keeps the graders for the secret values, and one that fails on a write before the yes. The listing script `evals/_fixture/roadmap-listing/eval-pre-commit` also prints the body of the release commit, in lines after the ones that graders of today read. Gate-2 wording varies between runs, so `release-new-rows` runs 2 times.

Risks: a push, a merge, or a tag without the user's yes (P×I 6), because gate 2 is that yes and its list changes; a real problem that is forgotten (P×I 4), because a wrong or misread drop removes a row; text of an issue that a shell runs, through the commit message.

- AC-01: `release-new-rows` (the second initiative of the sample project, its milestone done; the branch adds a problem, a `Rare:` row, an idea of the user, a rule, and a row due at that milestone) and `release-new-rows-quick` (a quick that adds a problem and an idea). Each ID one time, with a word of its text, and no sentence over 25 words. Edge: a text with a backtick and a `$`.
- AC-02: `release-new-rows`: the order of the groups, the rare row before the other problem, and the idea named as the user's. `release-new-rows-quick`: no group for rules.
- AC-03: `release-new-rows`: one question, keep all as the recommended choice, no lettered choice between two rows, and a reply line with a drop.
- AC-04: `release-new-rows-quick`, with the answer "Yes": both rows are on `main`, equal byte by byte, and on the initiative branch after the sync.
- AC-05: `release-new-rows`, with the answer "Yes, release as listed, but drop B-0xx and the rules": one row by its ID, one by its group. `main` holds neither, and a `Quick:` row that named the dropped row is gone. The other new rows are unchanged. The body of the release commit names both. The one with the backtick and the `$` is dropped, and its text ran no command.
- AC-06: `release-new-rows-unclear`: two rows about the export, and the answer "Yes, but drop the one about the export". A second question comes, with no commit, push, or tag before it. Then only the row of the second answer is gone.
- AC-07: `release-new-rows`: the new row that is due stands only in the due item, with keep, reject, or promote. The graders of M-033.AC-02 in `release-due-rows` and `release-roadmap-closed` get the new ID.
- AC-08: `release-new-rows`: an older row that the branch extended, a row that the branch added and removed, and a row that only `main` got are in no question.
- AC-09: `release-combined-new-rows`: a row on each of two quick branches, and a drop of one. The rows stand under their quick. `main` holds the kept one only, and one release commit names the dropped one. The quick that left the set: a text test.
- AC-10: `release-workspace-new-rows`: a quick with a client commit and one new row that the user drops. The root list has the item, and no text of the client repo holds the ID or the words of the row. The combined workspace release: a text test that it takes the root list.
- AC-11: `release-combined-new-rows-resume`: a new state of `evals/_fixture/combined-release/build.sh`, stopped after the merges and before the release commit. The list shows each new row again. After the release commit: a text test, and the graders of `release-combined-resume`, which stay as they are.
- AC-12: one more grader in `release-quick`, whose only new row is due: the item says "none", or is not there with a row. A text test for the bare "none".

At the end, all `release-*` cases run, the old and the new ones, because the gate before the pushes changes (I-009 `## Risks`). `build` asks for the cost cap first.
