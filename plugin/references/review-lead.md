# Review lead

How the main session of `build`, `quick`, and `uat` gets a unit review with its fix rounds from one `review-lead` agent, on top of `build-rules.md`. `<ID>` is the unit ID, and `<plugin root>` the folder that holds this `references/` folder.

## Goal

Every finding of the review ends fixed, rejected, or stated for the user, and you read only a short list. Failure modes to avoid: a message such as "still waiting" taken as a result; a reviewer or a fix agent of your own beside a lead; a point for the user that stays in the list; a review that ends with its lead.

## Invariants

- Who runs the review: one `review-lead` at a time. It starts each reviewer, `merger`, verifier, and fix agent, so you start none. Only in these cases, run the review yourself and read `<plugin root>/references/review.md` and its parts. Why: a review doubles the context of a large session, and in these cases the fixes are your own work or no lead can work.
  - A `design` milestone, or a quick whose change the session makes itself (`build-rules.md`).
  - A lead that could start no agents or saved nothing new (`- No saved result`), or the rest after a missing reviewer (`- Stopped`).
  - An `- Agent: reviewer` or `- Agent: verifier` blocker whose step the user wants to run again: only that one agent, in that step. What it finds to fix is an issue of the next lead.
- Before the start: hand in each agent text of a handoff file, by `<plugin root>/references/review-resume.md`. Then note the line of `specstral result progress <ID>`. Why: a lead sees no handoff file, and the line shows later whether it saved something.
- The start: one `review-lead`, by `agents.md`, at the role `review_lead` of `config.yaml`, or `opus high` without that line. In an interactive session it runs in the background, in a headless one (`claude -p`) in the foreground. Its step is `lead-1`, and each later lead of the unit counts on (`lead-2`), also in a later run and after one that saved nothing. The brief, each kind in its own tags:
  - `<context>`: the project folder, `<ID>`, the command, the session kind (interactive or headless), the base commit, for a later lead what is left (each answer with its `D-##`, an agent to run again, the late code), the user's cost cap when there is one, each open item with `waits:`, and a text that no commit may hold (`skip-marker.md`). In workspace mode also the workspace path and the client range (`workspace.md`). The base: the commit before the first one that no `complete` review covers (the first commit of this build, of the late code that the `review` item names, or of these `uat` issues).
  - `<rules>`: the absolute path of `<plugin root>/references/`.
  - `<spec>`, `<plan>`, `<constitution>`, `<agents>`, `<testing>`, `<test_quality>`, `<architecture>`, `<design>`: the file paths, those that exist.
  - `<issues>`, only in `uat`: by `review-uat.md`.
  - Last, the request: `specstral result add <ID> <step> review-lead` and the absolute path of `<plugin root>/references/result-add.md`, with "save your result by this file, and return only the line that the command prints".
- The update line, only in an interactive session: every 30 minutes, show the user how far the review is: a background command, `sleep 1800 && specstral result progress <ID>`. When it ends, show its line unchanged, as a line of its own, not in other words; a sentence of yours can stand beside it. Then start the next. Stop it when the lead ends. Why: the user sees progress, and your prompt cache stays valid.
- A lead that a headless session moved to the background: wait with a background command, `for n in $(seq 45); do specstral result list <ID> <step> >/dev/null 2>&1 && break; sleep 10; done` (under 8 minutes), again while the lead runs and is not in the list. The end of an agent of the lead can reach you: it is no reason to start work. Why: a headless session stops background work 10 minutes after its last turn.
- While a lead runs, start no other agent, and change no row of `## Findings`, no blocker of the review, and not the `review` item. Why: the lead writes them, and its fix agents commit on the same branch.
- The list (a contract): when the lead has ended, run `specstral result list <ID> <step>` before you change the record or start an agent. The list counts, not the message. Why: the message of a lead that ended before its agents hides the missing review.
- What a line asks for:
  - `result: complete`: close the `review` item when the lead ended before that edit (`strict`: with the skipped lenses of the `full text:` file and their reasons), and go on with verify. `result: stopped`: `- Stopped`.
  - `issue:`: the `## UAT log`, by `review-uat.md`.
  - `blocker:`: nothing now (`- Open blockers` of `build-rules.md`).
  - `to ask:`: `- Stopped`. `AC change:`: a line of the last summary, by `ac-changes.md`, and for a new AC in `build` and `quick` its checklist item.
  - `not run:`: run the check at verify, a failed one by the fix loop of `build-rules.md`. A reason that starts with an `F-##`: the check proves that fix, and when it cannot run, that row gets the result `blocker`, and `## Blockers` the line `- F-##: closed in text, not proven: <check> did not run`. Why: a fix that reads right can still fail its check.
  - `suggestion:`: `close.md`. `rotate:`: a row by `- Secrets in a session:` of `start.md`.
- Before you commit, compare the new amendments in `git diff HEAD -- <spec>` with the `AC change:` lines. One of the lead with no such line, or with another mark than `no question asked`, waits for the user as a waiting change of `ac-changes.md`. Why: only you can get a yes, and a reviewer skips a change with the mark of one.
- Commit the changes of the lead in `.specstral/` (the record, an amendment, a project doc, a backlog row) by `- Record commits` of `build-rules.md`. The message of the close commit names each `F-##` with the result `fixed in the close commit`. A fixed pre-existing finding of a `feature` quick: before the close, read `<plugin root>/references/old-problems.md` for its changelog entry, its backlog row, and the summary. Why: the lead commits nothing.
- Stopped: the lead finished every finding that does not wait for an answer.
  1. A waiting change of an AC among the points: first the `waits:` mark and verify, by `ac-changes.md`.
  2. Write each point as a `- Gate 3: <question>` blocker, and ask all open points together.
  3. Record each answer: a change of an AC by the steps of `ac-changes.md`, a live write by `live-write.md`, each other one as a `D-##` row in the record's `## Decisions`. A finding that the user accepts or puts on the backlog gets the result `accepted: <reason>` or `listed, B-###`. Then remove the blocker.
  4. Start a new lead for the rest, also for an agent to run again. When the user goes on without a reviewer, do the rest yourself, because the command refuses `complete` without it. When no answer leaves a fix, an agent, or a re-review, only close the `review` item.
- No saved result: the list does not name the lead. The first line that fits:
  - It returned its full text after refusals: hand that in, by the `- Hand-in:` line of `review-resume.md`. Refused again: the next line that fits.
  - It had no tool to start agents: run the rest of the review yourself, by `review.md` and the `- A rerun after a stop` line of `review-resume.md`, and start no other lead in this run.
  - `specstral result progress <ID>` shows another step than the noted line, or more agents, findings, or votes (the minutes do not count): start a new lead, which goes on from the saved results.
  - Else: run the rest yourself, as above. Why: the review gets done also with nobody at the screen, and no saved result is made twice.
- A rerun with an open `review` item, or a stopped fix review of `uat`: list the last `lead-` step before anything else of the review.
  - `complete`, and no later commit outside `.specstral/`: the review is done; work from its lines. With such a commit it counts no more: start a new lead. Why: no reviewer of it has read that commit.
  - `stopped`: go on at the first step of `- Stopped` that the record does not show as done.
  - No lead is saved: start one. Why: the noted line is gone with the session.

## Done when

- The last lead of the review is in the list of its step and each of its lines is handled, or you ran the rest of the review yourself.
- The `review` item is closed, or it waits on a stated blocker. No update command runs.
