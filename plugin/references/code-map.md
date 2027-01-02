# Code map

How a session of `build` and `quick` gets the code explored before its first brief, and which files it then does not open ("you": that session), on top of `build-rules.md`, whose steps it names. `<ID>` is the unit ID, and `<plugin root>` the folder that holds this `references/` folder.

## Goal

The user answers every open major HOW choice before the first test, each agent that writes starts at the right files, and the code stays out of your context. Failure modes to avoid: a code file opened to make a brief better; a question that a project file answers; choices asked one after the other; a reviewer that starts from the map.

## Invariants

- What you do not open, in a unit that gets a code map, also in a rerun: `constitution.md`, `testing.md`, the initiative `plan.md`, `architecture.md`, an area file, `glossary.md`, and each code or test file. This holds until the code of the unit is committed (the last `implementer` run of step 6), also for a `cat` of several files, `git show`, and `git diff`. These files go only as paths in the briefs; a listing (`ls`, `git log`, `--stat`) is fine. Only two cases open one: a point of the explorer that is not clear, and a question of the user. Why: the explorer reads them, and only the agents need their text.
- Which units: one `explorer` for a `feature`, `guard`, or `docs` milestone, and for a quick with 4 or more ACs. None for a quick with 1 to 3 ACs, a `design` or `spike` milestone, and a project with no code yet: `git ls-files` shows no source and no test file (a `package.json` or another config file is no code). In workspace mode, the client repo decides, by the listing of the `- Workspace:` line. Why: in a small quick, the session has read the code for the route; in a `design` or `spike`, it does the work itself; with no code, there is nothing to explore.
- The start, in a unit with no saved map: after `specstral set <ID> building`, and before the first brief of another agent. One `explorer`, by `agents.md`, at the role of the unit in `config.yaml` (`lean` or `strict`), in the step `explore-1` (`<step>` below). Why: each later brief and the questions of step 2 build on its map.
- A rerun, also one that starts from `defined`: use the newest saved code map, also when its line says `later commit: yes`, and start no explorer. `specstral result list <ID> next` is refused and names the used steps. Why: each agent still reads the code around its change.
  - A new define since the map: `git diff <commit> HEAD -- <spec file>` changes the goal, the scope, an AC, or a decision of the spec (a quick: its `## Spec`), and no amendment line explains that change. `<commit>` is the first hash of the line `agent: explorer at <commit>` (a commit of the root repo). Then one new explorer runs in the next step (`explore-2`), and its map counts. A change of only the frontmatter, the record sections, or amendments with their AC lines is no new define. Why: a new WHAT needs other files.
  - No map, but the AC tests or code of the unit are committed: no explorer, work as with no code map. Why: an older version started the unit, and its work has begun.
- The brief: file paths, each kind in its own tags.
  - `<spec>`, `<plan>` (`strict` milestones), `<initiative>` (a milestone: the initiative `plan.md`), `<constitution>`, `<testing>`, and when they exist `<glossary>` and `<record>` (a milestone: `report.md`, whose `## Decisions` hold answers of the user).
  - `<architecture>`: `architecture.md`, and the folder `.specstral/architecture/` when it exists. The explorer picks the area files.
  - `<context>`: the absolute project folder, and in workspace mode the workspace path, with "read the client repo only in the forms of your `- Workspace:` line, run `specstral result add` in the project folder, and start each client path with the workspace path".
  - Last, `<code_map_request>`: the code map of `<ID>`, the command line `specstral result add <ID> <step> explorer`, and the absolute path of `<plugin root>/references/result-add.md`, with "save your result by this file, and return only the line that the command prints".
- The list (a contract): run `specstral result list <ID> <step>` when the explorer ends, before a question, a change of the record, or the next agent. The list counts, not the message. An explorer that the list does not name has no result: with its full text, the `- Hand-in:` line of `review-resume.md`, else `- No result`. Why: each later step works from the list.
- No result: one more explorer, in the same step. After a second one with no result, work as with no code map (`## Read first` of your skill says what to read), and write no `- Agent:` blocker. Write `explorer skipped: no result twice` in the text of the `verify` item when you make the checklist, and name it in the last summary. A rerun that finds this note starts no explorer. Why: nothing is lost, so the work goes on without the user.
- What a line asks for:
  - `major HOW choice:`: a gate-3 question of `build-rules.md`, with the options of the line. Ask all of them in one batch, before the AC tests. Open no project file to check them. Why: the explorer has compared them with these files, and one stop costs the user less than several.
  - `unknown:`: a question in the same batch only when a wrong guess would change what an AC promises. Else take the option of the line, or a sensible assumption, and name it in each brief that it touches; it gets a row in the record's `## Decisions` only when it had a real alternative. Why: the work goes on without the user.
  - `file:` and `new file:`: in the request of each brief whose work they belong to.
  - `sensitive path: ` at the start of such a text: in a `lean` quick, the gate-3 question of `routing.md` on its rigor, in the same batch. In a `lean` milestone, nothing: the review adds the `security` lens.
  - `doc:`: an area file goes in `<architecture>` of the briefs, a user doc in the request of the `implementer` that changes its behavior.
  - `full text:`: the path for `<code_map>` (next item). You do not open it, unless a line is not enough. `tests:` is only a number. `rotate:`: as in `review-results.md`.
- Who gets the map: each brief of a `test-writer` and of an `implementer` that you start for the unit, also in the fix loop, has the tag `<code_map>` with the path of the `full text:` line. Why: each one starts with a fresh context, and the map saves it the search.
- Who does not: no brief of a `review-lead`, `reviewer`, `merger`, `verifier`, or `checker` names the code map or its file. Why: a reviewer that starts from the map looks only where the map looks.
- After that commit, open each of these files only at the step that needs it:
  - Before the review of a `lean` quick: `constitution.md`. Compare the changed files with its sensitive paths; one of them that no answer covers is the same gate-3 question. Why: the work can touch a file that the map does not name.
  - Verify in `lean`: `testing.md` and `constitution.md`. In `strict`, the `checker` reads them, and you only `testing.md`, for a check that only you can run (an MCP).
  - The project docs (`- Update the user docs` of `build-rules.md`): the ones with a fact that the unit changed.
  - The draft PR of a milestone: only the `## Summary` of the initiative `plan.md`.

## Done when

- The unit has a code map in the list, is one that gets none, or its `verify` item says `explorer skipped: no result twice`.
- Each `major HOW choice:` has an answer or a `- Gate 3:` blocker, and each `unknown:` its question or its assumption, before the first test.
