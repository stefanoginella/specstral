---
id: Q-016
title: changelog summary
type: feature
rigor: lean
status: building
spec_hash: 29e0fd98f9b379df21b43c8891497ede0e42e999d96c9cf5fcb36ef0fe8de3ae
ac_test_commits:
  - 40dfe0510e527c27313ef340963cd3d73a1607e2 c7c89f047353
  - 10adfb7e9e599b67c91a4c6781718788af2a43bf 29e0fd98f9b3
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
- [ ] review
- [ ] verify

## AC tests

- 40dfe05: node --test test/changelog.test.ts → 2 failing: 0.13.0 has no summary, a 0.12.0 entry has 53 words; node scripts/eval-suite.ts --out evals/results/q016-red --cap 4 --runs 1 --lanes 3 --tag smoke release-quick release-yes release-combined → release-quick 0.92 (changelog-summary), release-combined 0.91 (changelog-summary, github-release-notes-summary), release-yes 0.15: a wrong test that released nothing, replaced by 10adfb7 (D-05) ($1.26)
- 10adfb7: node scripts/eval-suite.ts --out evals/results/q016-red2 --cap 1.5 --runs 1 --lanes 1 --tag smoke release-yes → 0.92: changelog-summary red; green: entry-at-most-30-words and at-most-12-entries-per-type, as the "merge duplicate entries" rule already folded the overlapping fixture entries into 9, the longest 27 words ($0.35)


## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | Every version section gets a summary: one sentence for a small release, up to two short paragraphs for a big one; it says what the version is about, not the entries again. | The user's choice; most releases here are one quick. | A summary only with 3 or more entries, as Node.js and pnpm skip it on small releases. |
| D-02 | An entry is at most 30 words. | The user's choice; Tailwind and Astro entries run 20 to 35 words. | 20 words (uv, Ruff, Deno, Vite); no number, which no test can check. |
| D-03 | `release` merges related entries into one, to at most 12 per type; the summary gives the theme, and the detail stays in the user docs. | The user's choice; 25 shortened entries are still a wall of text, and 12 keeps each separate feature of a big release (0.8.0) its own entry. | Keep each entry and only shorten it. |
