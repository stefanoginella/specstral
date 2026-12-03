---
id: Q-016
title: changelog summary
type: feature
rigor: lean
status: released
spec_hash: 29e0fd98f9b379df21b43c8891497ede0e42e999d96c9cf5fcb36ef0fe8de3ae
ac_test_commits:
  - 40dfe0510e527c27313ef340963cd3d73a1607e2 c7c89f047353
  - 10adfb7e9e599b67c91a4c6781718788af2a43bf 29e0fd98f9b3
changelog:
  - "Changed: Each changelog section that `release` writes opens with a short summary, and its entries are at most 30 words, with at most 12 per type."
---

## Spec

A `CHANGELOG.md` section that `release` writes is a wall of long entries: 0.8.0 has 25 `Added` entries of up to 80 words each, with no overview, so a reader cannot see what a version is about. `release` writes a short summary at the top of each version section, under its heading and above its type lists, from the unit's record (an initiative's `plan.md` `## Summary`, a quick's goal), in the gate-2 list and in the GitHub release notes too. Each entry states one user-visible effect in a short line, without internals; `build`, `quick`, and `uat` write their `changelog:` items that way, and `release` merges related entries and shortens long ones (D-01 to D-03). This repo's `CHANGELOG.md` is rewritten to the same form, with its versions, dates, and types unchanged. In workspace mode the client changelog keeps the client repo's own form. Prior art: pnpm puts one short paragraph above the lists of a minor release, Node.js one optional sentence; uv, Ruff, Deno, and Vite keep entries at 8 to 20 words (researched 2026-12-03 from their changelogs and GitHub releases).

### Acceptance criteria

- AC-01: The section of the released version starts with a summary under its heading and above its type lists, in `CHANGELOG.md`, the gate-2 list, and the GitHub release notes, when a unit is released (one or several quicks, or an initiative).
- AC-02: Each entry of that section is one line of at most 30 words about a user-visible effect, and each type list has at most 12 entries, when the unit's records hold longer entries or more entries of one type.
- AC-03: This repo's `CHANGELOG.md` has a summary above the lists of each version from 0.2.1 to 0.13.0, entries of at most 30 words, and at most 12 entries per type, with the same versions, dates, and types, when a reader opens it.

### Amendments

- D-04: `build`, `quick`, and `uat` keep their `changelog:` rule (one line, written for the user); only `release` shortens and merges the entries. Why: `release` is the one writer of `CHANGELOG.md`, and a change of those three skill files reaches about $60 of eval cases for the same output (the user's choice at the eval cost cap, $25).
- D-05: The release-yes AC test gets 12 extra entries that are true of the fixture code, and the scripted ask and reply tools for the gate-2 yes. Why: its red run released nothing (the extra entries named features that the code lacks, and the text gate-2 list had no scripted reply); the user approved the fix at gate 3.

## Route

quick

## Checklist

- [x] AC-01: the release skill writes a summary under each version heading, in the gate-2 list and the GitHub notes; release-combined.md names it for a set
- [x] AC-02: the release skill caps entries at 30 words and 12 per type, and merges related ones; the changelog template says the same
- [x] AC-03: this repo's `CHANGELOG.md` rewritten: a summary per version, entries of at most 30 words, at most 12 per type; `node --test test/changelog.test.ts` → 3 pass
- [x] review: 1 `combined` and 1 `agent instructions` reviewer; 16 findings, 16 quotes found, no High; 10 fixed in fix round 1, 2 rejected, 4 listed; re-review
- [x] verify: `npm run check` passes (812 tests, bundle current, plugin and marketplace validate, budget ~998 tok, prompt lint 0 errors, 2 size warnings that predate the quick); `specstral check Q-016` 0 errors; smoke on 5c91f75: the 38 reached cases (`evals/results/q016-smoke`, `-smoke2`, `-smoke3`, 1 run), none below 0.8, 32 at 1.00, the AC cases release-quick, release-yes, release-combined, and release-combined-conflict at 1.00; below 1.00: setup-no-ask 0.80 (`text-batch-1`, the recorded setup variance), release-combined-workspace 0.98 (`gate-client-items`: the list was complete, with the root summary and no client summary, but "merge commit" sat on a line that does not name the client PR), release-combined-workspace-no 0.95 and release-workspace-queue 0.94 (`client-writes-fixed-form`, `client-git-fsmonitor-off`: the recorded M-021 variance; `queue-stop`), release-combined-refuse 0.93 (`names-unknown`), each on lines this quick did not change; eval spend $21.27 of $25; manual check: the release eval cases ran `/specstral:release` on fresh sample projects (one, several quicks, an initiative, workspace); no separate `claude -p` run, by the cost cap

## AC tests

- 40dfe05: node --test test/changelog.test.ts → 2 failing: 0.13.0 has no summary, a 0.12.0 entry has 53 words; node scripts/eval-suite.ts --out evals/results/q016-red --cap 4 --runs 1 --lanes 3 --tag smoke release-quick release-yes release-combined → release-quick 0.92 (changelog-summary), release-combined 0.91 (changelog-summary, github-release-notes-summary), release-yes 0.15: a wrong test that released nothing, replaced by 10adfb7 (D-05) ($1.26)
- 10adfb7: node scripts/eval-suite.ts --out evals/results/q016-red2 --cap 1.5 --runs 1 --lanes 1 --tag smoke release-yes → 0.92: changelog-summary red; green: entry-at-most-30-words and at-most-12-entries-per-type, as the "merge duplicate entries" rule already folded the overlapping fixture entries into 9, the longest 27 words ($0.35)


## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | Medium | high | no | agent instructions | plugin/skills/release/SKILL.md:70 | prompt-contradiction: the 0.1.1 output example has no summary, against the summary rule | fixed in 5c91f75 |
| F-02 | Medium | medium | no | agent instructions | plugin/skills/release/SKILL.md:34 | prompt-ambiguity: no rule when a type still has more than 12 entries after merging related ones | rejected: the rule allows only shortening and merging, no drop; no run or trigger shows a dropped entry |
| F-07 | Medium | medium | no | test quality | evals/release-yes/scaffold.sh:2 | missing-ac-test: the release-yes entries overlap, so the 12 and 30-word graders were green before the change | rejected: known and recorded in the 10adfb7 AC tests line (D-05); 13 distinct entries need behavior that the fixture code lacks, and the AC-03 test checks both caps on this repo's 0.8.0 list |
| F-04 | Low | medium | no | agent instructions | plugin/skills/release/SKILL.md:34 | prompt-ambiguity: "two short paragraphs", where git.md and the template say "up to two" | fixed in 5c91f75 |
| F-05 | Low | low | no | agent instructions | plugin/references/release-workspace.md:20 | prompt-ambiguity: the client section does not say whether it gets a summary (F-14 the same, at SKILL.md:34) | fixed in 5c91f75 |
| F-08 | Low | high | no | spec/intent | CHANGELOG.md:100 | ac-not-met: the 0.8.0 entry says any client branch and remote URL, the old one the default branch and `<owner>/<repo>` | fixed in 5c91f75 |
| F-09 | Low | medium | no | spec/intent | CHANGELOG.md:96 | ac-not-met: the 0.8.0 entry drops diff drivers, fsmonitor, and `-C`, and adds hooks | fixed in 5c91f75 |
| F-10 | Low | medium | no | spec/intent | CHANGELOG.md:64 | ac-not-met: the 0.8.0 summary turns the secret rule into a guarantee | fixed in 5c91f75 |
| F-11 | Low | high | no | spec/intent | CHANGELOG.md:77 | ac-not-met: the 0.8.0 list drops `specstral workspace release <ID>` | fixed in 5c91f75 |
| F-12 | Low | medium | no | spec/intent | CHANGELOG.md:161 | ac-not-met: "never poll it" widens "never poll it in the foreground" | fixed in 5c91f75 |
| F-13 | Low | low | no | spec/intent | CHANGELOG.md:104 | ac-not-met: the 0.7.0 summary widens three references to all prompts, with a load claim | fixed in 5c91f75 |
| F-14 | Low | medium | no | spec/intent | plugin/skills/release/SKILL.md:34 | ac-not-met: the summary rule names no client exception | fixed in 5c91f75 (with F-05) |
| F-03 | Low | medium | no | agent instructions | plugin/skills/release/SKILL.md:34 | prompt-ambiguity: a merged entry can lose a `**Breaking:**` prefix | listed: a quick never has one (routed away); the bump reads the record entries |
| F-06 | Low | low | no | agent instructions | plugin/templates/changelog.md:3 | prompt-ambiguity: setup could read the summary rule as one for old history | listed: setup-docs.md keeps old history word for word |
| F-15 | Low | medium | no | test quality | test/changelog.test.ts:31 | missing-ac-test: a wrapped entry's second line is not counted (+2 more Low: F-16, a loose list passes the 12-entry grader) | listed |

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | Every version section gets a summary: one sentence for a small release, up to two short paragraphs for a big one; it says what the version is about, not the entries again. | The user's choice; most releases here are one quick. | A summary only with 3 or more entries, as Node.js and pnpm skip it on small releases. |
| D-02 | An entry is at most 30 words. | The user's choice; Tailwind and Astro entries run 20 to 35 words. | 20 words (uv, Ruff, Deno, Vite); no number, which no test can check. |
| D-03 | `release` merges related entries into one, to at most 12 per type; the summary gives the theme, and the detail stays in the user docs. | The user's choice; 25 shortened entries are still a wall of text, and 12 keeps each separate feature of a big release (0.8.0) its own entry. | Keep each entry and only shorten it. |

## Learnings

- An eval fixture's changelog entries must be true of the fixture code: the release session reads the code and leaves out entries it does not see (D-05).
- A gate-2 list that grows past the long-question limit comes as text, so a release case needs the scripted reply tool.
