# Code map

How a session of `build` and `quick` gets the code explored before its first brief, and which files it then does not open ("you": that session), on top of `build-rules.md`. `<ID>` is the unit ID, and `<plugin root>` the folder that holds this `references/` folder.

## Goal

The user answers every open major HOW choice before the first test, each agent that writes starts at the right files, and the code stays out of your context. Failure modes to avoid: a code file opened to make a brief better; a question that a project file answers; choices asked one after the other; a reviewer that starts from the map.

## Invariants

- Which units: one `explorer` for a `feature`, `guard`, or `docs` milestone, and for a quick with 4 or more ACs. None for a quick with 1 to 3 ACs, a `design` or `spike` milestone, and a project with no code yet: `git ls-files` shows no source and no test file (a `package.json` or another config file is no code). In workspace mode, the client repo decides, by the listing of the `- Workspace:` line. Why: in a small quick, the session has read the code for the route; in a `design` or `spike`, it does the work itself; with no code, there is nothing to explore.
- The start: after `specstral set <ID> building`, and before the first brief of another agent. One `explorer`, by `agents.md`, at the role of the unit in `config.yaml` (`lean` or `strict`), in the step `explore-1`. Why: each later brief and the questions of step 2 build on its map.
- The brief: file paths that you do not open for it, each kind in its own tags. Why: the explorer reads these files, so you do not have to.
  - `<spec>`, `<plan>` (`strict` milestones), `<initiative>` (a milestone: the initiative `plan.md`), `<constitution>`, `<testing>`, and `<glossary>` when it exists.
  - `<architecture>`: `architecture.md`, and the folder `.specstral/architecture/` when it exists. The explorer picks the area files.
  - `<context>`: the absolute project folder, and in workspace mode the workspace path.
  - Last, `<code_map_request>`: the code map of `<ID>`, the command line `specstral result add <ID> explore-1 explorer`, and the absolute path of `<plugin root>/references/result-add.md`, with "save your result by this file, and return only the line that the command prints".
- The list (a contract): run `specstral result list <ID> explore-1` when the explorer ends, before a question, a change of the record, or the next agent. The list counts, not the message. An explorer that the list does not name has no result: with its full text, the `- Hand-in:` line of `review-resume.md`, else `- Return shape` of `agents.md`. Why: each later step works from the list.
- What a line asks for:
  - `major HOW choice:`: a gate-3 question of `build-rules.md`, with the options of the line. Ask all of them in one batch, before the AC tests. Open no project file to check them. Why: the explorer has compared them with these files, and one stop costs the user less than several.
  - `unknown:`: when an AC depends on the answer, a question in the same batch. Else take the sensible assumption, and write it as one in the record's `## Decisions` and in the brief that it touches. Why: the work goes on without the user.
  - `file:` and `new file:`: in the request of each brief whose work they belong to.
  - `doc:`: an area file goes in `<architecture>` of the briefs, a user doc in the request of the `implementer` that changes its behavior.
  - `full text:`: the path for `<code_map>` (next item). You do not open it, unless a line is not enough. `tests:` is only a number. `rotate:`: as in `review-results.md`.
- Who gets the map: each brief of a `test-writer` and of an `implementer` that you start for the unit, also in the fix loop, has the tag `<code_map>` with the path of the `full text:` line. Why: each one starts with a fresh context, and the map saves it the search.
- Who does not: no brief of a `review-lead`, `reviewer`, `merger`, `verifier`, or `checker` names the code map or its file. Why: a reviewer that starts from the map looks only where the map looks.
- Before the code of the unit is committed (the last `implementer` run of step 6), open no code or test file, and not `constitution.md`, `architecture.md`, an area file, `testing.md`, `glossary.md`, or the initiative `plan.md`, also not through `cat`, `git show`, or `git diff`. A listing (`ls`, `git log`, `--stat`) is fine. Only two cases open one of these files: a point of the explorer that is not clear, and a question of the user. Why: they fill your context with text that only the agents need.
- After that, open each one only at the step that needs it:
  - Verify in `lean`: `testing.md` and `constitution.md`. In `strict`, the `checker` reads them.
  - The project docs (`- Update the user docs` of `build-rules.md`): the ones with a fact that the unit changed.
  - The draft PR of a milestone: only the `## Summary` of the initiative `plan.md`.

## Done when

- The unit has a code map in the list, or is one that gets none.
- Each `major HOW choice:` has an answer or a `- Gate 3:` blocker, and each `unknown:` its question or its row, before the first test.
