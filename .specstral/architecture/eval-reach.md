# Eval reach

The cases that a change reaches, for the smoke and full suites of the skill evals ([evals](evals.md)); `testing.md` `## Rules` says when they run.

## Rules

A change reaches the union of:

- A skill file (`plugin/skills/<command>/SKILL.md`): every case whose prompt runs `<command>`.
- A reference or agent file: the cases whose session read the file, or spawned the agent, in a recorded run (the reach map, below). A changed line (a bullet, a numbered item, or a table row) that names commands (in backticks; in a table row, by name) or topics (workspace, design, strict, live write, secret or credential, docs, guard, changelog, explore) reaches only the readers of those commands whose case name holds the topic; a line that names neither reaches every reader. Why: following links from file to file makes every skill reach almost every reference (`status` reaches `review.md` through `start.md`, `interview.md`, and `agents.md`), and a trace shows what a session loads. A session reads a new file only through a changed link, and the change to the file with the link reaches the case.
- A hub file (`references/start.md`, `references/close.md`: every case reads them): the core cases, and the cases that the hub map lists for each changed bullet. A changed line of no listed bullet reaches every case.
- A template that the CLI renders: the cases that ran its `specstral new <kind>` (`milestone-spec.md`: `M`, `initiative-plan.md`: `I`, `quick.md`: `Q`, `research.md`: `R`). Any other template: as a reference file.
- A case's own files (`evals/<case>/**`): that case.
- `evals/_fixture/sample.sh`: a changed line in an `if` or `case` block on `$state` reaches the cases of those states; a line of a function reaches the states of its callers; a comment, a blank line, or the state list reaches nothing; a line of shared code (the preamble, `canary_env`) reaches every case. A file of `evals/_fixture/<dir>/` reaches the cases of each state whose code reads `<dir>`; a read in shared code (for example `code()`, which copies `uat/src`) reaches each state that calls it.
- `src/` (the CLI): the cases whose recorded runs ran a changed verb (`new` with its kind). A change to the output or exit code of `status` or `check` reaches the core cases; the golden tests cover the rest.
- A case with no recorded run in the reach map: every change.
- A change that only removes data that no skill reads reaches nothing; the free checks (`fixture.test.ts`, `specstral check`) cover it.

## Files and driver

- Reach map: `evals/reach-map.json`, tracked (case names and plugin paths only). For each case, the run folders of its last 3 recorded runs and the union of their reads: the `plugin/` files that a `Read` or a shell read (`cat`, `sed`, `head`) of the session or of an agent names, the agents spawned, and the `specstral` verbs run. The driver updates it from the kept traces at the end of each run. Why: a run can skip a read that another run makes, and the kept traces live in a system temp folder that a reboot deletes.
- Hub map: `evals/reach-hubs.json`, by hand: for each hub file, each bullet (by its first words) and the cases that grade it. A change that adds or rewords a hub bullet updates its row in the same commit. Why: a hub bullet governs one behavior, and only the cases that grade it see the change.
- Core cases: the tag `core`. One main path per command, the no-yes path of each human gate, the text and no-ask question forms, and each safety class of `evals.md` `## Full suite` (a canary, a live write, an `--approve`, a push). The strict path is not core: its cases are the most expensive, and they run by reach. Why: a hub change touches every command, and a small set proves the common path.
- `node scripts/eval-suite.ts --out <dir> --cap <usd> --reach <base> [--core] [--dry-run]`: runs the cases that `git diff <base>` and the working tree reach, with the rule that reached each in the log; `--core` adds the core cases; `--dry-run` prints the list and runs nothing.
