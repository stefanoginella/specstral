---
id: Q-019
title: test git env and cheaper eval runs
type: feature
rigor: lean
status: released
spec_hash: c6645ea816c85f0a0557a60f30aa39d6a18ee7882e53ae9620ab1cccb1691c62
ac_test_commits:
  - 1427331114c5c9cf6696031ef1855a78a1c5a0bf c6645ea816c8
changelog:
  - "Changed: Tests ignore your shell's git variables; eval runs use 5-minute prompt caching and 3 lanes by default, and refuse `--dry-run` without `--reach`."
---

## Spec

The maintainer's dev loop in this repo costs permission prompts and eval money. The test suite runs git with the caller's environment, so a user's `GIT_CONFIG_COUNT`, `GIT_CONFIG_KEY_<n>`, and `GIT_CONFIG_VALUE_<n>` (for example a push gate that rewrites push URLs) change test results, and agents strip them before each run, which hits an ask rule each time (B-095); the tests drop the inherited `GIT_*` variables in one shared test helper, while the CLI's `noFilters()` still adds its entries after the user's at run time. The eval sessions write their prompt cache at the 1-hour rate while no gap between two calls reaches 5 minutes (B-113), and two lanes make a run slow. `--dry-run` with case names and no `--reach` runs the cases (B-089). Source: `.specstral/roadmap.md` B-095, B-113, B-089.

### Acceptance criteria

- AC-01: The test suite's git helpers give the same results, when the caller's environment holds `GIT_CONFIG_COUNT`, `GIT_CONFIG_KEY_<n>`, `GIT_CONFIG_VALUE_<n>`, `GIT_CONFIG_PARAMETERS`, or another `GIT_*` variable (for example a `url.<x>.pushInsteadOf` rewrite).
- AC-02: Each eval session that `scripts/eval-suite.ts` starts writes its prompt cache only at the 5-minute TTL, and the driver runs 3 lanes, when `--lanes` is not given.
- AC-03: `scripts/eval-suite.ts --dry-run` exits with a usage error and starts no case, when `--reach` is not given, with or without case names.

## Route

quick

## Checklist

- [x] AC-01: the test git helpers drop the inherited GIT_* variables
- [x] AC-02: eval cases start with the 5-minute cache TTL, 3 default lanes; status-read-only, 1 run, $0.15: its trace holds 69,506 tokens of 5-minute cache writes and none at 1 hour (earlier kept traces: 1-hour writes in every case)
- [x] AC-03: --dry-run without --reach is a usage error
- [x] review: 1 combined reviewer; F-01 rejected, F-02 listed; no fix round
- [x] verify: npm run check (817 tests pass, static checks clean); specstral check Q-019 clean; --reach main --dry-run: 0 cases; no bundle rebuild (no src/ change); manual check skipped: no command changed

## AC tests

- 1427331: node --test test/git-env.test.ts test/eval-suite-run.test.ts → 4 failing: the push URL reads push-needs-approval://github.com/example/tally.git; 2 cases start at TTL 1h; --dry-run runs the cases (exit 0 and 3, not 2)

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | Medium | low | no | spec/intent | scripts/eval-suite.ts:217 | ac-not-met: the proof case starts no agents, so subagent calls are not proven to write 5-minute cache | rejected: the kept traces of review-verifier-variants, build-workspace, quick-workspace, and review-adhoc-workspace hold subagent cache writes only at 5 minutes (0 at 1 hour); every 1-hour write was the main conversation's, which the variable sets |
| F-02 | Low | low | no | test quality | test/eval-suite-run.test.ts:38 | flaky-timing: the 3-lane assertion needs 3 stub starts within the stub's 1-second sleep | listed: an AC test, whose change is a gate-3 question; no failure seen |

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | The default lane count of `scripts/eval-suite.ts` goes from 2 to 3. | The user's answer: the smallest step that speeds runs without squeezing the per-case share of a small cap or crowding the rate limit. | 4 or 6 lanes: a quarter or a sixth of the free cap per case. |
| D-02 | Each case starts `claude` with `CLAUDE_CODE_PROMPT_CACHE_TTL=5m`. | The docs list it with the values `5m` and `1h`, for the main conversation, from Claude Code v2.1.242 (local: 2.1.335); `usage.cache_creation` shows `ephemeral_5m_input_tokens` and `ephemeral_1h_input_tokens` (code.claude.com/docs/en/env-vars.md, prompt-caching.md, fetched 2026-12-04). `claude plugin eval` passes "most `CLAUDE_CODE_*`" variables (plugin-evals.md), so the one cheap case proves it reaches the session. | `FORCE_PROMPT_CACHING_5M=1`: no `CLAUDE_CODE_*` name, so the eval allowlist likely withholds it. |
| D-03 | B-075 leaves `roadmap.md` in the close commit as dropped, not taken: this quick does not do it. | The user dropped it on 2026-12-04, and adds it again if it comes back. | Keep the row in the backlog. |

## Learnings

- `claude plugin eval` passes `CLAUDE_CODE_PROMPT_CACHE_TTL` to its sessions: the proof run wrote no 1-hour cache.
- Subagent calls of an eval session already wrote at 5 minutes; every 1-hour write came from the main conversation.
- The test helpers drop the inherited `GIT_*` variables at import, so a test that needs one passes it in its own env.
