# Setup doc rules

The rules of `setup` for the old docs and the agent files of the project: the doc fates (brownfield), the line fixes (each run), and the batch-2 question that asks about both. `<plugin root>` is the folder that holds this `references/` folder.

## Goal

After setup, each fact and each rule has one home: each old doc has one owner or leaves, and no line of an agent file repeats or contradicts `.specstral/`. The readers are the user, who answers batch 2, and every later agent session, which reads the agent files and `.specstral/` together. Failure modes to avoid: a doc or a line changed or deleted before the yes; a moved fact that also stays in its old place; a question that names a line with no copy and no conflict, also to say that it stays; a change to a file whose current text no commit holds.

## Invariants

- Doc fates, brownfield only (a contract). Why: an old doc that disagrees with `.specstral/` is a contradiction, and the docs belong to the user.
  - The docs: each Markdown or text doc and each design file of the repo, except the Specstral files, each `AGENTS.md` and `CLAUDE.md` (the line fixes cover them), `CHANGELOG.md`, `LICENSE*`, and dependency folders. Read each one. On a rerun, only the docs not in `kept_docs`; remove the `kept_docs` paths that no longer exist. A doc that git does not track, or that has uncommitted changes, stays and does not go into `kept_docs`: name it in the question and the summary with that reason. Why: no commit holds its current text.
  - The fates. User doc (README, guides): stays; `build` keeps it true. Research with lasting value: an R file from `specstral new R <slug>`, with `date:` the date of the doc's last commit, and `git show <commit>:<path>` in its sources; the doc is deleted. Facts that are still true: into the `.specstral/` files (an area file for a long topic); the doc is deleted. Record (an old plan or log): stays with the top line `Record of <date>. Not current.` (the date of its last commit), or is deleted. Design files: stay; a `roadmap.md` backlog row names them as the input of the first design milestone.
  - No fate keeps a second copy of a fact; a claim that the code refutes goes nowhere. Copy no ID of the Specstral form (`M-012`) into `.specstral/`. Why: copies drift apart, and `check` reads such an ID as a reference.
- Line fixes, in each run: greenfield and brownfield, first run and rerun (a contract). Why: a rule that lives in an agent file and in `.specstral/` drifts, and an agent that reads two different rules picks one by chance.
  - The agent files: `AGENTS.md` outside the managed block, `CLAUDE.md`, `.claude/CLAUDE.md`, and each `AGENTS.md` or `CLAUDE.md` in a subfolder, not in dependency folders. Skip the `@AGENTS.md` line: it is Specstral's own. An agent file that git does not track, that git ignores, or that has uncommitted changes before setup writes any file is not checked or changed: name it in the summary with that reason. Why: no commit holds its current text.
  - Compare each line with the managed block and the current-state `.specstral/` files, as this run writes them: `config.yaml`, `constitution.md`, `architecture.md` and its area files, `testing.md`, `glossary.md`, `vision.md`, and `design.md`. Never with specs, plans, reports, or R files. Why: those are records, and a rule has its home in a current-state file.
  - A copy (the line says what a rule already says): the fix is delete; name the file that holds the rule.
  - A conflict (the line contradicts a rule): the choices are delete, move, and keep; propose one of them. Move: the line's text replaces the conflicting fact in its `.specstral/` file (in `config.yaml`, the line's value replaces the key's value), and the line is deleted. Offer move only into a file that setup writes (`<plugin root>/references/writers.md`), so a conflict with the managed block or with `design.md` offers only delete or keep. Why: setup rewrites the block on each run, and the design milestones own `design.md`.
  - List only the copies and the conflicts. A line with a rule that has no home in `.specstral/` is not listed, and the question says nothing about the other lines, also not that they stay. Why: session rules belong in the agent files, and a line that stays needs no answer.
  - A line that the user kept in an earlier run is listed again; no config key records it. Why: a kept conflict is still a contradiction, and a new key changes a stored format.
- Batch 2, after the batch-1 answers: one question. Why: "still true" and "copy" depend on the confirmed facts, and one question costs the least attention.
  - One line per doc, `<path>: <fate> — <why>`, and for each doc to delete, each link to it in the other files (also `CLAUDE.md` and `AGENTS.md` outside the block), with its fix: removed, or pointed to the R file. A folder of like docs can share one line.
  - One line per listed agent-file line: `<path>: "<line>" — <copy of | conflict with> <holder file>: <proposed fix>`; a conflict also names its other choices.
  - Options: "Apply the proposed fixes" (recommended) and "Keep every line as it is"; with only docs, "Keep every doc as it is"; with docs and lines, "Keep every doc and line as it is". The user changes a fate or a fix through "Other".
  - When nothing needs a fate or a fix (only user docs and design files, which stay as they are, and no listed line), ask nothing, and list the docs in the summary.
- Change or delete a doc or a line only after the yes, as the answer says. Why: the docs and the agent files belong to the user.
- The setup commit holds the fates and the line fixes: `git rm` of each deleted doc, the fixed links, each deleted or moved line, and one body line per deleted doc: `git show <commit>:<path>`, with the 7-character hash of the last commit that holds it, on its own line (the hook passes a long pointer line, never a wrapped one). `kept_docs` lists each other doc that stays. Why: git keeps the old text, and a rerun does not ask again about a kept doc.

## Done when

- Brownfield: each doc that setup read has its approved fate, is in `kept_docs`, or is named in the summary as uncommitted; each deleted doc is gone, its true facts live only in `.specstral/`, and no link points to it.
- Each listed line has its approved fix in the setup commit, or stays as the user kept it; a moved text lives only in its `.specstral/` file.
- Each agent file that setup did not check is named in the summary with its reason.
- No doc and no line outside the managed block changed without the yes.
