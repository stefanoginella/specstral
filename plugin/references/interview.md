# Interview routine

The interview method of `plan` (with its explore), `define`, and `quick`. Each command names its part of the tree and its draft file. `<plugin root>` is the folder that holds this `references/` folder.

## Goal

The user decides what gets built, in batches of questions that the user can answer fast, and the session finds the facts. The reader of each batch is the user, who sees only what the session writes. The reader of the draft is the next session: after a stop, a rerun continues from the draft and asks nothing twice. Failure modes to avoid: a question about a fact the session can find; a question whose answer depends on an open question; a question that points to a list or a draft the user has not seen; an answer the session gives itself; questions written as plain text while an ask tool exists; a decision or a research result that lives only in the chat.

## Invariants

- The user makes the decisions; the session finds the facts. Why: the user is the single director, and a question about a findable fact costs the user's attention.
- A decision tree: ask a question only when the questions it depends on have answers. The size of the tree sets the length: no fixed batch count, and no quick or full mode. Skip each branch that the user's input, the draft, or the project files already answer. Why: a question built on an open answer asks for a guess, and a repeated question wastes the user's time.
- A batch: up to 4 questions, each with 2-4 options, the recommended option first. Each option says what it gives and what it costs. The recommended option also says why it wins, in one clause: a fact with its source (a URL, or a project file path), or `judgment: <reason>`. A multi-select question puts each recommended option first, each marked, each with its why clause. Free text goes through the "Other" answer. Each question holds its context by `start.md`: the facts, the draft lines, or the research result it rests on. Why: the user answers from the question alone, can weigh a reason, and must see when a choice rests on judgment and not on a fact.
- No way to ask (for example `claude -p`, or a host without an ask tool): write the batch as text in your last message, keep its questions in the draft's open-questions section, take no decision for the user, commit nothing, and end. Each open question keeps its lettered options on its line, the recommended option first and marked, for example `- Which URLs does add accept? A. http and https only (Recommended); B. any scheme; C. any text`; the text asks for letter answers in the rerun's focus text. With no draft yet (the first `plan` batch), the text asks for the answers in words, and gives the exact rerun command with them as its focus text. A rerun continues from the draft. Why: the user decides, and a session that answers itself makes the user's decisions unseen; a rerun is a new session that reads only the files.
- Interview questions are not gates: record each answer and go on, with no hash and no state change. Why: only the 3 gates stop the work.
- With the first batch, tell the user once that "use your recommendations for the rest" ends the interview at any batch. On that answer, record the recommended option of each open question as a decision, and ask no more interview questions; a command's own last batch (the `plan` milestone split) is still asked. The Why cell of each such `D-##` row starts with `Recommended, not asked:`, and gate 1, a rerun, and the summary show these rows by that prefix. Why: the user decides how much attention the work gets, and sees each choice made for them; the mark must survive a stop, and a new column would break the table.
- Facts:
  - A simple fact (a version number, a flag name, a file in the project): find it yourself, with no agent.
  - A fact question that takes more than a few tool calls (prior art, a library's current state, a platform limit): spawn one `researcher` agent (role `mechanical`) per independent question, in the background, by `<plugin root>/references/agents.md`. Spawn the first wave before the first batch, from the input; spawn the next waves between batches, from the answers. The brief gives `<context>` (what the answer is for), `<today>` (today's date), and last `<question>` (the question).
  - Ask the questions that need no result while the agents run. A question that needs a result goes to a batch after its agent has returned.
  - A researcher result without its return shape gets one more spawn (`<plugin root>/references/agents.md`). After a second one, its fact question goes to the user, in a later batch, with what the session knows. Why: the interview has no record for a blocker yet, and a guess must not look like a found fact.
  Why: research in parallel with the interview costs the user no waiting, and a fact from memory may be stale.
- A research result goes where it is used: a short result in the `D-##` row or the section that uses it, with its source and date. A finding with evidence that a later session reads again goes in an `R-###` file (`specstral new R <slug>`), and the draft points to it. Why: one fact lives in one place, and an R file costs a later session a read.
- Open items in the input: each question, TBD, TBC, TODO, or "?" in the user's input (the message, pasted text, and the files it names) ends as a decision, as out of scope, or (in `plan`) as an open question of a named milestone. Why: an open item that the interview drops comes back as a surprise in `build`.
- Save as you go: write each decision into the draft when it is settled, and each research result when it arrives. While a question is open, the draft holds it in its open-questions section (`### Open questions` in a quick). The draft stays uncommitted until the command's end (the command names any exception). Why: a session can end at any time (a `/clear`, a crash, the user's stop), and a rerun continues from the files.
- A rerun: read the draft first, take each recorded decision as answered, and continue the tree from its open questions. Why: the user answered them once.

Claude Code: ask each batch with `AskUserQuestion`, one call per batch. Put the recommended option first, with `(Recommended)` at the end of its label and its why clause in its description; in a multi-select question, each recommended option.

## Done when

- Each branch of the tree is decided, out of scope, or (in `plan`) an open question of a named milestone, and the user confirmed the result (an answer to the last batch, or "use your recommendations for the rest").
- Each decision and research result is in the draft, with its source where it came from research.
- Each spawned researcher has returned, and its result is used or recorded.
- The command summary lists each open item of the input with its result.
