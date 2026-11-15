# Roadmap

## Later

- Extend slots (R-001).
- Feedback loop (R-001).
- ADRs (R-001).
- Glossary check (R-001).
- Inbox, `/specstral:inbox` (R-001).
- Ad-hoc review, `/specstral:review`, with its whole-repo baseline mode (R-001).
- Branching modes `per-milestone` and `trunk` (R-001).
- CalVer (R-001).
- Packs (R-001).
- Core types `content` and `ops` (R-001).
- Codex plugin (R-001).

## Backlog

- B-001: Deploy marker on the `Gate 3: live write:` line (a contract change): today `uat` and `release` tell a deploy that the unit asks for only by the unit spec (seen in `uat-live-write` run 1 of the v0.1.0 release suite). (added 2026-11-15)
- B-002: `plan` hardening, if the variance comes back: step 2 keeps the frontmatter that `specstral new I` wrote; a `Done when` check that the rows show the IDs that `specstral new M --in` printed. (added 2026-11-15)
- B-003: Pause rule: a user who asked the session to wait made the model write a `- Pause:` line in `## Blockers` (not a contract line) to end the Stop-hook loop (seen in the v0.1.0 manual check M8). (added 2026-11-15)
- B-004: Rejected Lows of the v0.1.0 review: the pronoun "remove it" in the `build-rules.md` Deploy bullet; the `deploy-blocker-last` grader counts `2>&1` as a write and does not see `perl -pi`. (added 2026-11-15)
- B-005: Rule: a review of a change to `plugin/` adds a prompt-rules lens (`architecture/prompt-rules.md`) and a privacy lens (the privacy rules of `AGENTS.md`). (added 2026-11-15)
- B-009: Run the 8 `quick-*` smoke cases with the next change that reaches them: setup removed a spec citation from `plugin/skills/quick/SKILL.md` and from CLI hints, with no eval run. (added 2026-11-15)

## Manual actions

- setup: When the repo is public, protect `main` on GitHub (no direct or forced push, PR only, admins included): rerun /specstral:setup.
