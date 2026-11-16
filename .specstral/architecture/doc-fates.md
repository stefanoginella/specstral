# Doc fates

The brownfield doc fates of `setup` ([setup and plan](setup-and-plan.md) `## setup`): each old doc gets one owner or leaves.

After the facts are confirmed, setup lists each doc that it read, with a proposed fate, in one question. The docs: the Markdown and text docs and the design files of the repo, except the Specstral files, each `AGENTS.md` and `CLAUDE.md` (the line fixes of `setup-and-plan.md` `## setup` cover them), `CHANGELOG.md`, `LICENSE*`, and dependency folders. A doc that git does not track, or that has uncommitted changes, stays in this run and does not go into `kept_docs`; the question and the summary name it. Why: no commit holds its current text. Setup changes or deletes a doc only after the user's yes. Why: the docs belong to the user, and an old doc that disagrees with `.specstral/` is a contradiction (`principles.md` `## Artifacts and context`).

- User doc (README, guides): stays; build keeps it true (`define-build-uat.md` `## build`).
- Research with lasting value: becomes an `R-###` file, whose sources name the old doc (`git show <commit>:<path>`); the old doc is deleted.
- Facts that are still true: go into the `.specstral/` files (an area file for a long topic, `project-files.md` `## File jobs`); the old doc is deleted.
- Record (an old plan or log): stays with the top line `Record of <date>. Not current.` (the date of its last commit), or is deleted.
- Design files: stay as the input of the first design milestone (`milestone-types.md`); a backlog row names them.
- No fate keeps a second copy of a fact. An ID in an old doc that has the form of a Specstral ID (`M-###`) does not go into `.specstral/`. Why: `check` reads it as a reference.
- When each doc stays as it is (user docs, design files) and no agent-file line is listed, setup asks nothing; the summary lists the docs.
- The setup commit body lists each deleted doc with `git show <commit>:<path>` (the last commit that holds it). Links to a deleted doc in the other files (also `CLAUDE.md` and `AGENTS.md` outside the managed block) are removed or point to its `R-###` file, in the same commit; the fate question names each one. Why: a user doc must not link to a missing file.
- `kept_docs` in `config.yaml` lists each committed doc that stays. A rerun asks only about the docs that are not in it, and removes the paths that no longer exist. Why: a rerun repairs; it does not ask again about a doc the user kept.
