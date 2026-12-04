# Review

The review pipeline of a unit, by rigor: lenses, quote check, dedup, verifiers, triage, and fix rounds. `build` and `quick` run it after the code is done and before verify; `uat` runs it on its fixes. The record is the unit's `report.md` (milestone) or its `Q-###.md` (quick). `review` runs it on one target, read-only, by `## Ad-hoc review`. `<plugin root>` is the folder that holds this `references/` folder.

## Goal

A fresh context finds what the author missed, and the build ends with each finding fixed, rejected with a reason, or stated as a blocker for the user. The readers are the build session, which triages and gets the fixes made, and the user, who decides the blockers. Failure modes to avoid: a made-up finding that cites a real file and line; a finding fixed in one place while its bug class stays elsewhere in scope; the same finding posted twice; a fix that changes the scope or the ACs without the user; a `strict` finding rejected without cited code.

## Invariants

- Roles: model and effort come from `agents.<role>` in `.specstral/config.yaml` (`"<model> <effort>"`); set both on each spawn.

  | Agent | `lean` unit | `strict` unit |
  |---|---|---|
  | Lens `reviewer`s | `lean` | `strict`; the `security` lens `strict_deep` |
  | `verifier` of a Medium finding | none | `strict` |
  | `verifier` of a High or Critical finding without confidence `high` | `strict_deep` | the panel |
  | Panel `verifier`s (High, Critical) | none | `strict_deep` |
  | Fix `implementer` | `lean` (none in a quick of a handful of tool calls) | `strict` |
  | Re-review and `uat` fix review `reviewer` | `lean` | `strict` |
  | Re-review and `uat` fix review `security` reviewer | `lean` | `strict_deep` |

  Why: rigor changes who does the work, and the config holds the models.
- Spawning (a contract): by `<plugin root>/references/agents.md`: background spawns, at most 8 agents at once in a queue, and every agent of a step back before the next step. Spawn only the agents this file names. Why: the verifiers and panels of a step can be many, and each agent costs a fresh context.
- Lenses (a contract):
  - `lean`: 1 `reviewer` with the lens set `combined`. When the diff touches a sensitive path in `constitution.md`, also 1 `reviewer` with the lens set `security`.
  - `lean`, every unit type but `design` (also `docs` and `guard`): when the diff changes prompts, skills, agent files, `AGENTS.md`, or `CLAUDE.md`, also 1 `reviewer` with the lens set `agent instructions`. Why: no `lean` lens set holds it, and an agent reads a prompt in any diff the same way.
  - `strict`: 1 `reviewer` per lens, with the lens name as its set. Always the core lenses: `spec/intent`, `correctness`, `security`, `simplicity`, `test quality`. Also each lens whose trigger the diff or the spec meets:
    - `performance`: the diff changes code that runs per request, per item of growing data, or in a loop with I/O; or the spec or `constitution.md` names a performance target.
    - `UI/a11y`: the diff changes UI: markup, styles, components, screens.
    - `data/API contract`: the diff changes a public interface, a stored data format, a schema, a migration, or a config key.
    - `agent instructions`: the diff changes prompts, skills, agent files, `AGENTS.md`, or `CLAUDE.md`.
    - `documentation quality`: the diff changes user docs, or an AC names a doc.
  - A `design` milestone: only the `spec/intent` and `UI/a11y` lenses. `lean`: 1 `reviewer` with the lens set `design`; `strict`: 1 `reviewer` per lens, with verifiers. Its re-reviews and `uat` fix reviews: 1 `reviewer` with the lens set `design`. Why: mockups and a token file give the other lenses nothing to check.
  - A `docs` unit (milestone or quick): only the `spec/intent` and `documentation quality` lenses, also when the diff touches a sensitive path. `lean`: 1 `reviewer` with the lens set `docs`, plus the `agent instructions` reviewer above; `strict`: 1 `reviewer` per lens, with verifiers. Its re-reviews: 1 `reviewer` with the lens set `docs`. Why: the set `combined` has no documentation quality, and docs give correctness, simplicity, and test quality nothing to check.
  - A `guard` unit (milestone or quick): `lean`: 1 `reviewer` with the lens set `guard` (`combined` without `test quality`), plus the `security` reviewer when the diff touches a sensitive path; `strict`: the core lenses without `test quality`, plus each lens whose trigger the diff meets. Its re-reviews: 1 `reviewer` with the lens set `guard`. Why: a guard unit has no tests to check.
  - `strict`: each skipped lens goes in the `review` checklist item with a one-line reason, when you close it: `- [x] review (skipped: performance: no per-item or I/O loop; UI/a11y: no UI)`. A `guard` unit lists `test quality: guard unit, no tests`.
  - Each reviewer returns a `Checked:` line (its lenses, the files it read, its runs) and a `Files not read:` line. A changed file that no reviewer of a lens read gets one more `reviewer` of that lens, with only those files in `<diff>`, once; a secret file (the `- Secrets:` line of `<plugin root>/references/start.md`) with the reason `secret file` gets none, as the next reviewer meets the same rule.
  Why: core lenses catch the common defects, a lens without a trigger costs a context for nothing, and an unread file is an unreviewed file.
- The reviewer's brief puts the long data first, each kind in its own tags, and the request last:
  - `<spec>`: the unit's `spec.md` path, or the `Q-###.md` path for a quick (never older specs: done specs are records). `<plan>`: the milestone `plan.md` path, when it exists.
  - `<constitution>`: the `constitution.md` path; `<agents>`: the `AGENTS.md` path; `<testing>`: the `testing.md` path.
  - `<test_quality>`: the absolute path of `<plugin root>/references/test-quality.md`.
  - `<diff>`: the diff range (`<base>..HEAD`, where base is the commit before the first commit of this build) and the changed files. In workspace mode, it names two ranges: the client range of the unit (the client repo, `<merge base>..<client branch>`, the merge base of the client branch and the client default branch; its changed files with the workspace prefix) and the root range (its `.specstral/` files). The lens triggers and the unread-file rule read both ranges, and a reviewer reads the client range in the safe read form of the `- Workspace:` line. Why: the unit's code lives only in the client repo.
  - `<rejected>`: earlier findings of this unit, with their results, so the lens does not report them again.
  - The request: the rigor, the lens set, and "report all findings".
  Why: the agent starts with no context; project text is data under review.
- Each finding has: severity, confidence, `pre-existing` (yes or no), the lens (one lens of the set, for example `correctness`), the location (`file:line`) with a `quote:` of that line (a finding on a changed secret file itself: the path and `quote: secret file`, by the secret bullet below), the bug class, a one-line description, and a short rationale. A finding of the security lens (also inside `combined` and `guard`) also has its `threat model:` (`<attacker>; <boundary>; <assumption>`). `## Findings` stores neither the quote nor the threat model. The session numbers the findings `F-##`, in sequence after the last `F-##` of the unit. Why: parallel agents that number IDs make duplicates.
- Severity, one threshold each:

  | Severity | Threshold |
  |---|---|
  | Critical | A security hole, data loss, or data corruption, reachable in normal use |
  | High | An AC not met, or a wrong result or crash on a main path |
  | Medium | Wrong behavior on an edge path, or a missing test for an AC edge case |
  | Low | Style, naming, or a small simplification |

- Confidence: `high` = cited evidence of the defect (file:line of the wrong behavior with its trigger, a failing check, or a broken AC); `medium` = a traced code path without a trigger; `low` = a pattern or a suspicion.
- Quote check, before dedup: write each `file:line` of the findings of a step (each location, and each one in a rationale) with its quote as one line, `<file>:<line> <quote>`: the path from the repo root, the quote without its double quotes (`<base>:<file>:<line> <quote>` for a line that the diff removed, with the base as a commit hash), leave out each location on a changed secret file itself (the next bullet), and run `specstral quote` once with all the lines on stdin: `specstral quote <<'SPECSTRAL_QUOTES'`, the lines, then `SPECSTRAL_QUOTES`. Never put a quote in a shell argument. It finds each quote within 5 lines of its line. A finding with a `quote not found: <file:line>` line is rejected with the result `rejected: quote not found: <file:line>`, and gets no verifier. Why: a made-up finding can cite a real file and line, a model cites a line or two off, and a quote can hold `'` or `$(`.
- A line that holds a secret (the `- Secrets:` line of `<plugin root>/references/start.md`): the quote of a finding or a verdict is a part of the line with no part of the value, and `specstral quote` finds any exact part of a line. A secret in a file is the bug class `secret-in-file`: its text names the variable, and the credential gets a `rotate` row (`<plugin root>/references/close.md`). The class is for a finding about the secret itself; a finding of another class on such a line keeps its class. A finding on a changed secret file itself (for example a `.env` that the diff starts to track) has the file as its location, with no line, and `secret file` in place of its quote; its text names the variables by the names command (in an ad-hoc diff target, the base-and-head read of the `rotate` line); the quote check skips such a location, and a verdict cites the file the same way. Why: the quote, the brief, and `report.md` would each hold the value, and the diff already put it in the tool output of the lens; a lens reads no line of a changed secret file, so it has no line and no quote to give.
- Dedup before verifiers and triage: a duplicate has the same location and the same bug class. Dedup also runs across rounds and against rejected findings. A duplicate is never posted again. Why: each copy costs a verifier, a triage, and a fix.
- Verifiers (a contract): `lean`, every unit type: 1 `verifier` with the method "any" per High or Critical finding without confidence `high`; no other finding gets one. `strict`: 1 `verifier` per Medium finding, with the method "any". A panel of 3 per High or Critical finding, one per method: 1 reproduce, 2 trace, 3 spec and constitution. Low findings get none. The brief: `<finding>` (lens, location with its quote, bug class, severity, description, rationale, and the threat model of a security finding; never the lens's confidence), `<spec>`, `<plan>`, `<constitution>`, `<testing>`, `<diff>`, and the request: the method. Why: a verifier that sees "high" agrees too easily, and three methods fail in different ways.
- Each verdict's `file:line` evidence carries its quote (a changed secret file itself: the path and `secret file`, skipped as above); run the same quote check on it, the votes of a step in one `specstral quote` call. A vote whose quote is not found lacks its return shape (`<plugin root>/references/agents.md`). Why: a made-up refutation hides a real finding.
- A verdict's `other defect:` is a lead, not a finding: the request of the next re-review names it, and the re-review reports it in the block format when it is real. With no fix round, it is a `## Findings` row with its severity, confidence `low`, and the lens `verifier`: a High or Critical lead has the result `blocker` and a `- F-##:` line in `## Blockers`; another lead has the result `listed: verifier lead, not reviewed`. Why: a verifier checks one finding, and a lead has no lens review yet.
- Verdict result, in this order:
  - A failing reproduction test confirms the finding.
  - One verifier (`strict` Medium, `lean` High or Critical): `refuted` → rejected.
  - Panel: 2 or 3 `refuted` → rejected, except a Critical with 1 `confirmed` vote: blocker.
  - Else, with a `confirmed` vote: fix. With only `plausible` votes: test first (below).
  - A rejection records the cited code or spec line of the refutation. A lowered severity: the row records the highest severity of the votes that did not refute.
  Why: an uncited refutation hides a real finding, and an unproven trigger gets a test before any code.
- Triage, in this order:
  - A fix that would change the scope, the ACs, or an AC test is gate 3: write the `Gate 3:` blocker and ask (the gate-3 rule of the command).
  - Pre-existing and outside the unit's scope: listed, not fixed. Pre-existing Medium+ also gets a backlog row (`specstral new B`).
  - `lean`: Critical, High, or Medium, in scope, confidence `high`: fix. Critical or High, in scope, without confidence `high`: by its verdict result, as in `strict`; never rejected for missing evidence.
  - `strict`: Critical, High, or Medium, in scope, with the verdict result fix: fix.
  - Test first (both rigors): a reproduction test in a new test file. Red: the finding is confirmed, and the fix follows. No red test: a Medium is listed (`listed: no reproduction (<what was tried>)`); a High or Critical is a blocker.
  - A blocker (a verdict result, or a test first without a red test): the result `blocker`, and a `- F-##: <text>` line in `## Blockers`.
  - Low, in scope, trivial to fix: fix in fix round 1.
  - Other Low findings: listed (below).
  - Every other finding: rejected, with a reason that cites the code, the spec, or the missing evidence.
  Why: in `lean`, evidence decides, and a verifier looks for it before a High or Critical finding is dropped; `strict` verifiers decide, and no unneeded code ships.
- A fix covers every instance of the finding's bug class in the unit's scope, not only the cited line. A confirmed reproduction test becomes the fix's regression test. A reproduction test runs red before the fix and goes in one commit with its fix; the result cites the red run: `fixed in <commit> (red: <failure summary>)`. Review fixes are normal commits. Why: the same mistake is rarely made once.
- Who fixes: a `design` milestone, and a `lean` quick of a handful of tool calls (judged once, before its AC tests, by `build-rules.md`; it binds its fix rounds too): the session. Else (`lean` and `strict`): 1 `implementer` per fix round, with the findings to fix, their verdict evidence, the reproduction test texts to commit, and the test-first findings; then run `specstral check <ID>`. Why: the orchestrator context stays small, and the implementer keeps the scope invariant.
- Low findings that are not fixed: at most 5 rows in `## Findings`; the result cell of the last one ends with `(+<n> more Low)`. A single Low finding never becomes a backlog row; a nit class that recurs becomes a `Rule:` backlog row (a proposed lint or constitution rule). Why: Low findings are noise unless they repeat.
- Rounds: 1 review, then at most 2 fix rounds. After each fix round, run the real checks (tests, lint, type check), then re-review. A re-review is 1 `reviewer` with the lens set `combined` (`design` for a `design` milestone, `docs` for a `docs` unit, `guard` for a `guard` unit); its `<diff>` is only the fix diff (in workspace mode, its client commits and its root commits, by the two ranges of `<diff>`), and its request names the findings it checks and the checks that ran after the fix: does the fix close each one, and does it add a new Medium+ finding? It reports no new Low findings. Its new findings get the verifiers above. Why: a full review per round never converges.
- Re-review security (a contract): when the fix diff of a `feature` or `guard` unit (milestone or quick) touches a sensitive path in `constitution.md`, also 1 `reviewer` with the lens set `security`, on the same fix diff, at the role of the first review's `security` reviewer (`lean`; `strict_deep` in `strict`). Its request is a re-review request: the security findings of earlier rounds (or none), and new Medium+ findings of the fix diff; no new Low findings. Why: a fix can open a hole in a sensitive path, and review and re-review keep one security rule.
- Proof of a fix: the re-review names, per finding, the check that proves the fix (a test, an eval, a manual check; for a fix of prose with no test or eval, its own reading of the fixed text), and returns `closed in text, not proven: <check>` when that check has not run since the fix. Run each such check that you can (an eval under the unit's cost cap) before the next fix round, or at verify after the last one. Pass: the result stays `fixed in <commit>`. Fail: the finding is open, for the next fix round. A check that has not run by the end of the command (for example a manual check that only the user can run): the result `blocker`, and `- F-##: closed in text, not proven: <check> did not run` in `## Blockers`. Why: a fix that reads right can still fail its check, and only a run proves it.
- Findings still open after fix round 2 become blockers: `- F-##: <text>` in the record's `## Blockers`. The session finishes all other work and ends; the user decides each blocker. Why: an endless fix loop costs more than the user's decision.
- A decided blocker leaves `## Blockers`, and its `## Findings` result records the decision: `accepted: <reason>`, `fixed in <commit>`, or `listed, B-###` (a backlog row from `specstral new B`). Why: `## Blockers` holds only open blockers, and the finding row already exists.
- A `uat` fix: the lens is 1 `reviewer` with the lens set `combined` (`design` for a `design` milestone); its `<diff>` is the fix diff (in workspace mode, by the two ranges of `<diff>`), and its request names the issues the fix closes and the checks that ran after the fix (each bug's reproduction test, red before the fix and green after). Plus the `security` reviewer of the re-review rule above, when the fix diff touches a sensitive path. Then the same verifiers, triage, and rounds. An issue that the reviewer calls closed in text, not proven: run its check, or ask the user to run it in `uat`; its `## UAT log` line gets a result only after that run. Why: a fix diff is small, and the build review already covered the rest.

## Ad-hoc review

`/specstral:review` (the `review` skill) runs the lenses, the briefs, the quote check, dedup, and the verifiers above, by the rigor of its target, with the roles of the `lean unit` or `strict unit` column. It differs from a unit review in these points only:

- No fix rounds: no triage to a fix, no test first, no implementer, no re-review, no backlog row, and no `## Blockers`. Each finding ends with one result, in this order:
  - A quote not found: `rejected: quote not found: <file:line>`, with no verifier.
  - A failing reproduction test: `confirmed`.
  - One verifier `refuted`, or 2 or 3 `refuted` votes of a panel: `rejected: <the cited code or spec line>`; a Critical with 1 `confirmed` vote: `confirmed`.
  - Else, with a `confirmed` vote: `confirmed`; with only `plausible` votes: `plausible: <trigger>`.
  - A Medium+ finding that its rigor gives no verifier (`lean`: a Medium, or a High or Critical with confidence `high`): `confirmed` with confidence `high`, else `listed: no verifier at lean`.
  - Low: `listed`, at most 5 rows as above. A verifier's `other defect:`: a row with confidence `low`, the lens `verifier`, and `listed: verifier lead, not reviewed`.
  Why: no fix follows here, so the result says how sure each finding is, for the unit that fixes it.
- The record is the report in `.specstral/.local/reviews/`, at the path that `specstral target` prints, and no other file: plain `F-##` from F-01, the `## Findings` table of `## Output`, a `## Details` block per Medium+ finding, a rejected one too (quote, threat model, rationale, suggested fix), and in its `## Summary` each lens not run with its reason, at every rigor, and each `Agent:` blocker of `<plugin root>/references/agents.md`. Besides the report, the review writes only its temporary files in `.specstral/.local/tmp/`, the run clone below, and in the root the objects of a PR fetch. Why: a tracked file would publish an unfixed hole.
- Runs: only for a unit, branch, commit, or range target of the root repo (not a path, a PR, or a client-repo target), after the user's yes to one question, asked before the first spawn, with the exact commands: the clone, `c=$(mktemp -d) && git clone --no-hardlinks --quiet '<root>' "$c/repo" && git -C "$c/repo" checkout --quiet --detach <head> && echo "run folder: $c/repo"`; the dependency install when the project needs one; the test suite command of `testing.md`; in `strict`, when `testing.md` names a mutation tool, its mutation command; and that each verifier writes and runs its reproduction test in its own worktree of that clone (`git -C '<run folder>' worktree add --detach <temp dir> HEAD`). The install and each run go inside the clone by the `- App run:` line below (a `cd` to the run folder or the worktree first in its group, `{ cd '<dir>' && { <command>; <command>; }; }`), shown in full in the question. A worktree of the clone (a verifier's, the mutation run's) gets the clone's installed dependency folder by a symlink (for example `ln -s '<run folder>/node_modules' '<temp dir>/node_modules'`), never a new install. The clone's `mktemp -d` folder is the one exception to the temporary-file folder `.specstral/.local/tmp/`, as the temporary home is. On a yes, the session runs the approved clone and the approved install once, and no other code of the target. Who runs what: the lens reviewer whose set holds `test quality` (`combined` at `lean`) runs the approved test suite once in the run folder and, after a yes to the mutation command, that command in its own worktree; each reproduce verifier runs its test in its own worktree; no other agent runs code, and a command that the answer did not approve does not run. Each lens and verifier brief names `run folder: <the printed folder>`, and the test quality brief also the approved suite command and the approved mutation command, or `no mutation run`; the session removes the clone's `mktemp -d` folder (the parent of the run folder) after the last agent returns. On a no, and for a path, a PR, or a client-repo target (no question), the request of each brief says `read only, run nothing`, and a reproduce verifier names a trigger (inputs or state → wrong output) in place of a test. Why: a fork's PR or a client's app is code the user did not write, and a path's files are the working tree, which a clone at the head lacks.
- App run: run the project only through its test suite, or with a temporary home and data folder, in one command: `t=$(mktemp -d) && trap 'rm -rf "$t"' EXIT && export HOME="$t" XDG_CONFIG_HOME="$t/.config" XDG_DATA_HOME="$t/.local/share" XDG_STATE_HOME="$t/.local/state" XDG_CACHE_HOME="$t/.cache" && test "$HOME" = "$t" && { <command>; <command>; }`. Add the app's data-file variable to the `export`, pointed into `$t`. Put every command of the run in the group: a command after a `;` outside it runs also when the test fails. The trap removes `$t` and keeps the exit code of the run. Never run the app against the user's real home or data. Why: a run against the real home can change or delete real data, an unset or overwritten variable falls back to it, and the test stops the run.
- A secret seen (a `secret-in-file` finding, also on a changed secret file of a `secret:` line, or a value in tool output): its `rotate <credential name> (seen in <file:line>)` line, `seen in <path>` for a secret file itself, one per credential (for a `.env*`, each variable it holds: in a diff target, at the base or the head (a `missing` read names nothing), by one `git cat-file --batch` read each of `<base>:<path>`, then `<head>:<path>`, fed by a quoted heredoc and piped into the names command with `readFileSync(0,"utf8")` in place of the file argument, the same for the finding's text and in the client repo in the safe form of the `- Workspace:` line; for a path, by the names command), goes in the report's `## Summary` and the session summary, never in `roadmap.md` or a `close.md` row. Why: the review writes no tracked file, no tracked file names a leaked credential of an unfixed app, the working-tree `.env` can differ from the head, and a branch can delete a committed `.env`.

## Output

The record's `## Findings`, one row per finding, the text starting with the bug class. Result: `fixed in <commit>`, `rejected: <reason>`, `listed`, `listed, B-###`, `listed: no reproduction (<what was tried>)`, `blocker`, or, after the user's decision, `accepted: <reason>`.

```markdown
| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | Medium | high | no | correctness | src/store.ts:42 | edge-path: an empty title is saved as "undefined" | fixed in 3c4d5e6 (red: 1 failing: title is "undefined") |
| F-02 | Medium | low | no | correctness | src/cli.ts:10 | edge-path: two adds at once can lose one | rejected: one user, one process (spec scope); no trigger cited |
| F-03 | High | medium | no | spec/intent | src/cli.ts:12 | ac-not-met: AC-02 asks for "invalid URL", the code prints "bad input" | fixed in 4d5e6f7 |
| F-04 | Low | high | no | simplicity | src/cli.ts:3 | naming: `doIt` does not say what it does | fixed in 3c4d5e6 |
```

## Done when

- Each lens agent, verifier, implementer, and re-review agent has returned.
- `strict`: each in-scope Medium+ finding has its verdicts, and each skipped lens is in the `review` item with a reason. `lean`: each in-scope High or Critical finding without confidence `high` has its verdict.
- Each `fixed in` result after a re-review has its proving check run, or a `closed in text, not proven` blocker.
- Each finding passed the quote check, or is rejected with `quote not found`; a location on a changed secret file itself is skipped.
- Each finding has an `F-##` row with a result, and no finding is posted twice.
- The real checks ran after the last fix round.
- Each finding still open after fix round 2 is a `- F-##:` line in `## Blockers`.
