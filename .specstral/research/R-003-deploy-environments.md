---
id: R-003
title: Deploy guards and environments, and what Specstral must change
date: 2026-11-18
---

## Summary

Question: what must Specstral change so that its deploy step works on a machine with a deploy guard (devbox is one example), with many environments, and on each other machine too?

Answer: Specstral owns only the workflow part of a deploy. It holds no name of a guard tool. Devbox is one possible environment, not the only one. Four changes are open, as backlog rows:

- B-034: a planned "the user runs it" deploy path in `release`. Today `release` runs the deploy itself, so a deploy that needs the user's terminal fails one time before the user can run it.
- B-035: many environments. Today Specstral knows one deploy. It can read an optional `.deploy.yml` (devbox owns the format), and `release` deploys the entry `production`.
- B-036: a preview deploy of a unit branch to a test environment, for the user to accept or reject. A rule decision.
- B-037: the gate-2 list shows the changes to the deploy files since the last tag.

Decided by the user on 2026-11-18: Specstral shows only the project command and says that the user runs it; `.deploy.yml` is optional and read-only, with 6 keys; the entry `production` is the production environment, else `release` asks at gate 2; Specstral ships no `.deploy.yml` template.

No change: `guard: none` does not mean "not live" (the live-write rule already holds), and no Specstral file calls Specstral a "harness".

Open: what `release` does when the deploy branch is not the default branch (B-035; devbox does not require such a branch), and the preview rule (B-036; devbox does not forbid a preview, but an agent cannot always run it).

## Details

### The source note

A devbox session wrote a note for Specstral on 2026-11-17. Its facts:

- The deploy guard stays in devbox: a root-owned guard command, key classes, a password manager, and managed rules. Specstral owns only the workflow part.
- Specstral must work on each machine: devbox, a Mac, a container, another person's laptop.
- Devbox owns the format of `.deploy.yml`, a tracked file in the project root. Other tools read it only if it exists, and never require it.
- On devbox, the guard command needs a real terminal and a passphrase. The host blocks it in an agent session.
- On devbox, the token of the box cannot start a GitHub workflow.

### The `.deploy.yml` format, in short

- One top-level entry for each environment. A name: letters, digits, `.`, `_`, `-`.
- Keys of an entry: `guard`, `branch`, `command`, `ci`, `workflow`, `watch`, `env`.
- `guard`: `prod` (only the user deploys) or `none` (the user or an agent runs the command). Default: `prod` for the name `production`, `none` for each other name.
- `branch`: the deploy branch. Required for `guard: prod`.
- `command`: one line, run in the project root. Or `ci: github` with `workflow` (a file name in `.github/workflows/`). Not both.
- `watch`: the files that the command or the workflow runs.
- `env`: names of secrets. Only the guard tool uses it.
- A CI deploy of a `guard: prod` environment: `workflow_dispatch` only, with a required input `sha`. The user starts the workflow and pastes the commit SHA.
- The file holds no paths of a machine, no host names, and no secrets.

### What Specstral does today

- A deploy is a gate-2 action of `release` only (`principles.md` `## Human gates`). It runs in step 5, after the merge and before the tag (`release-and-quick.md` `## release`).
- Specstral knows one deploy: "a deploy script or a CI deploy", from `architecture.md` `## Environments`. No file contract names the environments.
- `release` runs the deploy itself. When it fails, or the host blocks it after the yes: no tag, the session shows the exact command, and the release stops. `release <ID>` resumes: it shows the remaining actions, marks each live write `may have run already`, and asks one time.
- A unit branch is accepted in `uat`, on the user's machine. There is no preview deploy and no reject state: an issue is fixed in the session, or becomes a new milestone or a backlog row.
- The deploy rule (`principles.md` `## Safety`): a deploy that a unit asks for, "a write that publishes the unit's code or content to a live service", runs only in `release`. `build`, `quick`, and `uat` never run it and never ask it.
- The branch model: unit branches merge into the default branch at release. There is no promote step to a second long-lived branch.

### Gaps

1. User-run deploy (B-034). The path for a deploy that the session cannot run is a failure path: one failed try, a stopped release, and a second run. A resume cannot see the result, so it shows the deploy again as `may have run already`. Missing: a path that is known before the try. The session shows the exact command, waits in the same session, and asks "Did the deploy succeed?". Yes: the tag. No: stop before the tag. With `version_scheme: none` there is no tag, so the record of the result needs a decision.
2. CI deploy that the session cannot start (B-034). The same path: show the full commit SHA and the URL of the workflow page. The user starts the workflow.
3. Many environments (B-035). `release` must know which environment is production, and must not deploy the others. The list of environments must have one home.
4. Deploy branch (B-035, open). In `.deploy.yml`, the `branch` of production can differ from the default branch. Specstral merges only into the default branch. A project with a separate production branch thus needs a promote step, or `release` must refuse or ask. See `### Answers from devbox`: the simple case needs no change.
5. Preview deploy (B-036, open). The user asked on 2026-11-18: are deploys part of Specstral, is there a rule for many environments, and can a feature branch be approved or rejected? Answers today: yes, but only in `release`; no; yes, in `uat`, but not on a deployed preview. The deploy rule names a deploy "to a live service", so a preview on a proven test environment is not clearly forbidden and not clearly allowed. The reason of the rule (the code is not merged, and CI has not seen the merged head) holds for production, not for a preview. Open: who asks for the preview (`build` or `uat`), what happens to the preview after a reject, and where the proof of test mode lives.
6. Deploy file changes (B-037). A change to the deploy command or to a script that it runs is a risk at the release. The gate-2 list does not show it today.

### Answers from devbox (2026-11-18)

A devbox session answered the two open points. The user pasted the answers.

Deploy branch:

- A production branch that differs from the default branch is not required. It is only an example. `branch` can be any branch, also the default branch.
- The devbox guard checks only that the current branch is `branch`. For `ci: github` it also checks that the branch on GitHub is at the same commit.
- Thus the simple case works with the `release` order of today: after the merge the checkout is on the default branch, and step 5 pushes it before the deploy.
- Still open, but smaller: `branch` is set and is not the default branch. Specstral has no promote step. Proposal: `release` does not deploy then. It says so in the gate-2 list, and the deploy becomes a manual action.
- The devbox workflow template has a fixed deploy branch name. A project that deploys from the default branch must change it. This is a task of the project, not of Specstral.

Preview deploy:

- A `guard: none` entry can deploy any branch. `branch` is required only for `guard: prod`, and nothing checks it for `guard: none`.
- The command of an entry is fixed. A preview of a unit branch thus needs a project script that reads the current branch itself.
- One entry is one place. A preview of a second unit branch (a quick, when an initiative is active) replaces the first one.
- An agent cannot always run the command. On devbox the user must first load a key for a limited time, plain `ssh` does not work in the sandbox of the agent, and a remote-control session has no key agent. In general: a host can block a preview deploy too.
- Thus B-036 needs the path of B-034 as its fallback: when the session cannot run the preview deploy, it shows the command, and the user runs it. A blocked preview must not stop the work: `uat` on the user's machine stays possible.
- `.deploy.yml` has no key for "test mode". The proof stays in `architecture.md`.

### Decisions (the user, 2026-11-18)

- Specstral holds no devbox name: no guard command, no password manager, no key class. Why: devbox is one possible environment.
- For a deploy that the user runs, Specstral shows only the project command and says "you run this". A machine with a guard tells the session its own command through its agent files. This is a task on the devbox side.
- Specstral can read `.deploy.yml`: optional, read-only, and only the keys `guard`, `branch`, `command`, `ci`, `workflow`, and `watch`. It ignores each other key and applies the default of `guard`. Without the file, `architecture.md` `## Environments` works as today. Risk: the format changes in devbox, and Specstral reads it wrongly.
- The production environment is the entry with the name `production`. Without such an entry, `release` asks at gate 2.
- Specstral ships no `.deploy.yml` template. `setup` writes only a pointer to `.deploy.yml` in `## Environments`. Why: a copy is a second home for the format, and a list of environments in `architecture.md` is a second home too.

### Rules that stay

- `guard: none` is not "not live". A staging environment with real client data is live. A `guard: none` environment is a test environment only with proof in `architecture.md`, the same rule as a sandbox account (`principles.md` `## Safety`).
- A CI production deploy with a push trigger makes the push of the default branch the deploy. This is a live write by the current rule, and it runs before the tag with no separate step. When a `guard` unit sets up a CI production deploy, `workflow_dispatch` only is the safe default.
- Wording: Claude Code is the harness. Specstral is a workflow, or a dev workflow plugin. No tracked file calls Specstral a harness today; "harness" names only the eval harness and a test harness commit.

### Related rows

- B-001: a deploy marker on the `Gate 3: live write:` line. B-034 and B-035 change the same lines of `release`.

## Sources

- The note of a devbox session for Specstral, 2026-11-17, pasted by the user in a plain session on 2026-11-18.
- The devbox repo at commit `3ce2638` (2026-11-17), read on 2026-11-18: `docs/deploy-yml.md`, `docs/templates/deploy.yml.example`, `docs/templates/github-deploy-production.yml.example`, `docs/phase-8-deploy-guard.md`.
- The answers of a devbox session to the two open points, pasted by the user on 2026-11-18.
- This repo at commit `26829ef`: `.specstral/architecture/principles.md`, `release-and-quick.md`, `define-build-uat.md`, `git.md`; `plugin/skills/release/SKILL.md`; `plugin/references/build-rules.md`.
