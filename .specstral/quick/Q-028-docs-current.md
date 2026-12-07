---
id: Q-028
title: keep user docs current
type: feature
rigor: lean
status: building
spec_hash: 8f6152a362485004f6f8be4fc23efb9cc5e2b97250a7a78acf3ae8a2f0e7ff16
ac_test_commits:
  - b0fa16090c74e40a63e2104d5fe06629f2a9b2eb 8f6152a36248
---

## Spec

Keep the user docs current. Today a review runs the documentation quality lens only in `strict`, and only when the diff changes user docs or an AC names a doc, so a diff that changes a command, a flag, or an output without a doc update gets no `doc-missing` finding, and a `lean` unit never gets the lens. The review runs the documentation quality lens when a diff changes behavior that a user sees, at both rigors. This repo also gets two free checks that keep its own user docs true: a link and anchor check of `README.md` and `docs/`, and a check that `docs/commands.md` names each skill's arguments and flags.

### Acceptance criteria

- AC-01: The review of a `lean` or `strict` unit runs the documentation quality lens, which looks for user docs anywhere in the repo by the doc rule of setup, when its diff changes behavior that a user sees (a command, an option, an output, a default, or a config key), also when the diff changes no user doc.
- AC-02: `npm run check` fails and names the file, the line, and the link, when a relative link in `README.md` or in a file of `docs/` points to a missing file, or to an anchor that no heading of its target file has.
- AC-03: `npm run check` fails and names the command and the missing argument or flag, when the row of a command in `docs/commands.md` lacks an argument or a flag of that skill's `Usage:` line.

## Route

quick

## Checklist

- [x] AC-01: the documentation quality lens runs on a user-visible change, also in `lean` (dda8fd0, eval case `review-adhoc-docs` 1919bd0)
- [x] AC-02: the link and anchor check of `README.md` and `docs/` (6a83461, rule `doc-links`)
- [x] AC-03: the check that `docs/commands.md` names each skill's arguments and flags (6a83461, rule `commands-doc`)
- [ ] review
- [ ] verify

## AC tests

- b0fa160: node --test test/docs-check.test.ts test/review-docs-lens.test.ts → 9 failing: no `lintDocLinks` or `lintCommandsDoc` export; the `documentation quality` trigger names only a doc change, no `lean` reviewer adds the lens, and the lens reads only the changed docs

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | A `lean` review runs one more `reviewer` with the lens set `documentation quality` when the trigger fires, like the agent instructions add-on | The user's pick (batch 1): the `combined` lens stays as is, and the cost is 1 agent only for a unit that meets the trigger | Documentation quality in the `combined` set; only the `doc-missing` class in it |
| D-02 | AC-03 reads a skill's arguments and flags from the `Usage:` line of its description; `review`'s line gets its baseline flags `--budget`, `--all-lenses`, and `--import` | The user's pick (batch 1): one line per skill, what the user sees in the command menu | Every `--flag` of the skill text, with an allow list for the CLI flags |
| D-03 | The lens finds the user docs by the doc rule of `setup-docs.md`: each Markdown or text doc of the repo, except the Specstral files, each `AGENTS.md` and `CLAUDE.md`, `CHANGELOG.md`, `LICENSE*`, and dependency folders | The user's pick (batch 2): it works in any doc layout, and the rule has one source | Only `README.md` and `kept_docs` (empty in a new project); a new `docs:` config key (a new interface, rigor `strict`) |
| D-04 | The AC-02 and AC-03 checks cover this repo's `README.md` and `docs/` only, in `scripts/`; a backlog row holds a generic link check in the CLI for user projects | The user's pick (batch 2): these are the docs a Specstral user reads, and a new CLI verb is a new interface that needs planning | Every tracked Markdown file of the repo; no backlog row |
| D-05 | The `lean` add-on runs for `feature` units (an ad-hoc target counts as one), not `guard`, `design`, or `docs` units | A `docs` unit already has the lens in its set, a `guard` unit changes checks, not what a user sees, and a `design` unit ships no code | Every unit type but `design`, like the agent instructions add-on |
| D-06 | The `review` description becomes "Review code into a local report.", and its Usage flags take bare values (`[--budget n]`) | The baseline flags of D-02 took the always-on budget to about 1,030 of 1,000 tokens; the cap stays | Raise the budget cap; leave the baseline flags out of the Usage line |
