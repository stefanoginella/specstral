---
id: Q-027
title: CI run links and the idle next command
type: feature
rigor: lean
status: released
spec_hash: 5133f07411f9cc35af62152f8f369400a20a030d70b193f2bdea3dd85fe19fde
ac_test_commits:
  - eb519429645ac81a495ad10dffcb93bb3d00e664 5133f07411f9
changelog:
  - "Changed: `/specstral:release` shows the link of each CI run it waits for, and `specstral status` with nothing open suggests `/specstral:quick` next to `/specstral:plan`."
---

## Spec

Two small asks from Q-026 (D-01), on what the user sees next. `/specstral:release` waits for CI after its pushes and after `gh pr ready`, but the chat shows no link to those runs, so the user cannot open a run while the release waits or after it stops on red CI or a time limit: each CI wait shows the link of each run it waits for in the chat, and the release summary names them. And when nothing is open, `specstral status` always prints `Next: /specstral:plan`, although a small change to released work fits `/specstral:quick` better: that line names `/specstral:quick` too. On an explore branch the line stays `/specstral:plan` alone, since the explored idea goes to `plan`. Source: B-169.

### Acceptance criteria

- AC-01: The chat shows the link of each CI run that a CI wait waits for, before that wait ends, when `/specstral:release` with a GitHub remote waits for CI after a push or after `gh pr ready`, in a single or a combined release.
- AC-02: The release summary names the link of each CI run that the release waited for, when the release ends, also when it stops on red CI or a wait's time limit.
- AC-03: `specstral status` prints `Next: /specstral:plan, or /specstral:quick for a small change to released work`, when no other row of the next-command table matches and the current branch is no unmerged branch; on an unmerged explore branch it still prints `Next: /specstral:plan`.

## Route

quick

## Checklist

- [x] AC-01: each CI wait shows the link of each run it waits for
- [x] AC-02: the release summary names the CI run links
- [x] AC-03: the idle `Next:` line names `/specstral:quick` too
- [x] review: combined and agent instructions lenses, 5 findings merged to 4: F-01, F-02 fixed in fix round 1 (fa498c1, df6f6e6), F-03 rejected, F-04 Low listed; re-review closed both, no new Medium+ finding
- [x] verify: `npm test` 907 pass; typecheck, bundle, `claude plugin validate . --strict`, budget (~1000 of 1000 tok), prompt lint (0 errors, the 2 older review and setup cap warnings), check-evals pass; `claude plugin validate ./plugin --strict` fails, also on `main` (B-148); `specstral check Q-027` 0 errors. Evals, $25.88 of the $35 cap: q027-smoke, 46 of 50 reached cases, 1 run each (the 4 workspace combined conflict, declined, mixed, and resume cases have no smoke tag): `release-ready-ci` and `release-ready-ci-red` 1.00 (the AC-01 and AC-02 link graders, also the red stop); `release-quick` 0.17 twice (gate 2 as text, no reply tool, B-067; no remote, so no CI wait); the rest ≥ 0.92. manual check skipped: the eval cases ran `release` and `status` on fresh sample projects; CI green on PR #32 (run 47771273922)

## AC tests

- eb51942: node --test test/status-next-quick.test.ts test/release-ci-links.test.ts test/release-ci-links-graders.test.ts → 7 failing: no release text shows the CI run links in the chat or names them in the summary (single and combined); `status` still prints `Next: /specstral:plan` on the default branch with nothing open

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | Medium | high | no | agent instructions | plugin/references/release-order.md:28 | prompt-ambiguity: the run-link rule lists the head's runs with a broader `gh run list` than the wait's own (no `--workflow`, no newer-than-event filter), so after `gh pr ready` it shows and names the finished draft runs of the step-3 push; the runs of a plain push wait are not defined (both reviewers; confidence high: trigger traced to line 26) | fixed in fa498c1 |
| F-02 | Medium | high | no | agent instructions | plugin/skills/handoff/SKILL.md:23 | prompt-ambiguity: handoff takes line 1's command from the `Next:` line, and the idle line now names two commands joined by prose, so line 1 is no typeable command (confidence high: trigger traced to src/commands/status.ts:132) | fixed in df6f6e6 |
| F-03 | Medium | low | no | test quality | evals/release-ready-ci-red/case.yaml:33 | missing-ac-test: no eval plays a time-limit stop, a push wait, or a combined release with the link graders | rejected: no trigger cited; test/release-ci-links.test.ts checks the push-wait, combined, and time-limit rules in each release text, and the eval `gh` stub creates runs only for `gh pr ready` |
| F-04 | Low | low | no | spec/intent | test/fixture.test.ts:433 | ac-not-met: an initiative draft branch with no commit of its own counts as merged, so it gets the line with `/specstral:quick` too | listed: AC-03 met word for word; a branch with no commit is not unmerged |
