# Commands

The full reference of the Specstral commands. For the overview, see the [README](../README.md).

## Flow

```
setup → plan → milestone loop → release
Milestone loop (per M-###): define → build (review inside) → uat (if needed)
Any time: quick (on released work), review, status, handoff
```

## Reference

| Command | What it does |
|---|---|
| `/specstral:setup [settings]` | Set up Specstral in the project. Rerun to reconfigure or repair, or with settings text to change only what it names. |
| `/specstral:plan [idea \| focus]` | Plan one initiative: an interview, the project files, and the milestones. With a vague idea, it offers an explore first. It names the roadmap rows that match the idea, and asks which ones the initiative takes. It also names each backlog row due by date or at a done milestone (the rows that `status` sends to `plan`), and each row due at a milestone that you drop, and asks whether to take, keep, or reject it. Take: its facts go into the initiative `plan.md` (for a dropped milestone, into another milestone), and the row leaves the roadmap. Keep: the row stays, with its due field; a row due at a dropped milestone loses it. Reject: the row is removed. |
| `/specstral:define M-### [focus]` | Define one milestone (goal, scope, acceptance criteria). You approve it. It first names each backlog row due at this milestone (the rows that `status` sends to `define M-###`), and asks whether to take, keep, or reject it. Take: the row goes into the spec's `## Scope`, and leaves the roadmap. Keep: the row stays, with its due field. Reject: the row is removed. |
| `/specstral:build M-### [focus]` | Build one approved milestone: AC tests first, then code, review, and checks, until it is done. Runs without questions, except for the cases in [Safety](../README.md#safety). |
| `/specstral:uat M-### [focus]` | Check what no test or eval can prove on the built milestone, often nothing. It fixes what you report, and records your acceptance. |
| `/specstral:release [I-### \| Q-### …]` | Version, changelog, merge, and tag, after one confirmation. The confirmation also names each backlog row that is due: at a milestone of the released initiative, or by a date that has come (a quick: by a date only). Keep it (recommended), reject it, or promote it: a kept row stays with its due field, and a promoted row moves to the end of Next, without its ID, due field, and added date. It also names each backlog row added before the previous release, with the same keep, reject, and promote. Roadmap rows that the release does not touch are not named; one line may count them. With a GitHub remote, the PR merges only after the CI that marking it ready starts has passed. Last, the merged branches are deleted, locally and on the remote. Two or more done quicks (`Q-### Q-###`) ship together as one version, through one release branch (and one PR with a GitHub remote). |
| `/specstral:quick [<idea \| #issue \| URL \| Q-### [focus]>]` | One small change to released work, end to end. A bigger idea, or one that a Next or Later roadmap row other than a `Quick:` row holds, goes to `plan`; a backlog row that the quick fixes leaves the roadmap. A `Quick:` row of Next, `- Quick: <short title> (B-###, B-###)`, queues one quick and the backlog rows that it takes: with no input, the quick takes the first one, and an idea that matches one takes it. The quick removes each backlog row that it fixes from each `Quick:` row, and a `Quick:` row with no ID left. With no input and no `Quick:` row, it asks for the idea. |
| `/specstral:review [target] [--strict\|--lean] \| --baseline [path] [--budget <n>] [--all-lenses] [--import <file>]` | Review one unit, PR, branch, commit, range, or path, read-only, and write a local report; with `--baseline`, the whole repo by risk, within an agent budget you confirm or set (`--budget <n>`), all lenses with `--all-lenses`, and with the findings of your scanners' SARIF files or reports imported (`--import <file>`). It fixes nothing. See [Review](review.md). |
| `/specstral:status [ID]` | Where the project is, what waits for you, and the next command. It also names each backlog row that is due, with the command that takes it. A row gets its due field directly before `(added …)`: `- B-###: <text> (due <YYYY-MM-DD or M-###>) (added <YYYY-MM-DD>)`. A row with `(due <YYYY-MM-DD>)` is due from that date on, a row with `(due M-###)` once that milestone is defined. When nothing waits (no open or unreleased unit, no unmerged branch), it also names the first Next row of the roadmap, with `/specstral:quick` for a `Quick:` row and `/specstral:plan` for an initiative row. Read-only. |
| `/specstral:handoff [focus]` | Move the work of this session into a new session, with nothing lost. |

## How commands work

- Every command ends in one of two ways. While it waits on your answer, it ends with the questions, and you reply in the same session. Else it ends with a summary that asks nothing, and its last line is the next command, to run in a new session. Reply only when something must change.
- One command is one session. When a session stops early (a `/clear`, a crash, your stop), run the same command again: it continues from its files. Add a focus text to start with one part of the work: `/specstral:define M-002 the error cases`.
- The commands are yours to run: the model cannot start them by itself.
- A question with long content (more than 5 lines of facts, list items, or rows, a table, or a code block) comes as markdown text in the chat, with numbered questions and lettered choices, and the rest of its batch with it. Reply in the same session: a letter per question (`1A 2B`) or free text for a question. In an interview, "use your recommendations for the rest" takes the recommended choice of each question you leave unanswered, in that batch and in the later ones, and ends the interview; gates and `setup` do not offer it. A short batch comes in the question tool.
- Without a way to ask (for example `claude -p`), a command writes its questions as text, commits nothing, and ends. Run it again with your answers.

## Setup

Setup writes `.specstral/`, a block in `AGENTS.md`, `CLAUDE.md`, and a `commit-msg` hook. It offers branch protection. It asks before it changes anything that you own. In an existing project, it finds the facts in your code and asks you only to confirm them, one fact per line; in a big repository (over about 100k tokens of tracked text), read-only explorer agents gather them, so your session keeps its context for the questions. In each run, it lists the lines of your `AGENTS.md` and `CLAUDE.md` files that repeat or contradict a Specstral rule, and offers to delete them or to move them into `.specstral/`, so each rule has one home. In an existing project, it finds your old release history (a changelog with any name or format, a changelog section of another doc, tag messages, GitHub release notes) and, after your yes, gives it one home in `CHANGELOG.md`: converted to the Keep a Changelog headings with your text unchanged, renamed, or kept with a link. Its last question lists what it does after its commit (the push, or the merge of its PR; branch protection), and it does only what you say yes to. When your sandbox makes `.git/hooks` read-only, setup records the hook as a manual action, with the command to run outside the sandbox.

To change a setting later, rerun setup with it in words, for example `/specstral:setup set default_rigor to strict`: setup changes only what you name, keeps the rest, and still repairs its files.
