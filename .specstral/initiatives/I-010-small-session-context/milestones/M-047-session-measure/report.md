---
id: M-047
---

## Summary

- Built: `scripts/measure-sessions.ts`, a dev script that prints how large the saved sessions of `build`, `quick`, and `uat` get, what fills them, and their compactions. `--since <version>` limits it to later Specstral versions.
- First measurement, 2026-12-29: the median largest context is 405,872 tokens in `build`, 318,481 in `quick`, and 262,849 in `uat`. The numbers and aims of each rigor and model are in `## First measurement`.
- For the second measurement: run the script with `--since <the version that releases I-010>`, and compare the same rigor and model. It needs 10 `build` and 10 `quick` sessions (D-04).
- Read the group `build`, lean, Opus 5.6 with care: two of its 7 sessions are no normal work, and without them its median is 453,095, not 272,817.

## Checklist

- [x] AC-01: count, median largest context, and left-out sessions per command
- [x] AC-02: the same per rigor and model, with the group `unknown`
- [x] AC-03: median tokens of the five parts, estimates marked
- [x] AC-04: each return counts once, the work inside an agent never
- [x] AC-05: units with a compaction, as project number and unit ID
- [x] AC-06: a session counts for its first command, up to the next one
- [x] AC-07: only sessions of a given version or later
- [x] AC-08: no session text, path, or project name in the output
- [x] AC-09: a damaged line is skipped and counted
- [x] AC-10: no session to count ends with exit code 1
- [x] review: 1 review, 1 fix round, 1 re-review with no new finding
- [x] verify: `npm run check:static` passed; `npm test` 1662 of 1664 passed on this machine, where the sandbox blocks a sample env file and the commit signing key, and CI passed all tests on e76f782 (PR 77); the script ran on the real sessions and matched a second count; no eval run, because `plugin/`, `src/`, and `evals/` did not change

## AC tests

- 7ad5a067: node --test test/measure-sessions.test.ts → 21 failing of 21: `scripts/measure-sessions.ts` does not exist yet

## First measurement

Run on 2026-12-29 with `node scripts/measure-sessions.ts`: 127 sessions from 2026-11-29 to 2026-12-29, Specstral 0.6.0 to 0.31.0, no skipped line, no unreadable file. The aim is 25% less than the median largest context (D-05). All numbers are median tokens; `~` marks an estimate (D-07).

| Command | Rigor, model | Sessions | Largest context | Aim | Session start | Reading before the first agent | Agent returns | Briefs | Start and end messages |
|---|---|---|---|---|---|---|---|---|---|
| `build` | all | 50 | 405,872 | 304,404 | 49,947 | 84,162 | ~21,300 | ~10,737 | ~20,131 |
| `build` | lean, Opus 5.5 | 16 | 270,976 | 203,232 | 49,947 | 89,868 | ~8,692 | ~5,856 | ~7,033 |
| `build` | lean, Opus 5.6 | 7 | 272,817 | 204,613 | 52,450 | 136,748 | ~9,462 | ~7,272 | ~8,619 |
| `build` | strict, Opus 5.5 | 21 | 517,440 | 388,080 | 47,289 | 77,219 | ~57,679 | ~22,624 | ~48,911 |
| `build` | strict, Opus 5.6 | 5 | 541,995 | 406,496 | 51,242 | 81,060 | ~64,639 | ~22,186 | ~50,672 |
| `build` | unknown, Opus 5.5 | 1 | 126,174 | 94,631 | 49,102 | 29,021 | ~3,539 | ~1,905 | ~3,591 |
| `quick` | all | 68 | 318,481 | 238,861 | 52,816 | 115,433 | ~10,702 | ~6,129 | ~8,419 |
| `quick` | lean, Fable 5.2 | 1 | 338,753 | 254,065 | 49,968 | 107,491 | ~2,516 | ~1,720 | ~2,651 |
| `quick` | lean, Opus 5.5 | 24 | 254,816 | 191,112 | 50,471 | 91,179 | ~6,710 | ~3,908 | ~6,392 |
| `quick` | lean, Opus 5.6 | 15 | 350,936 | 263,202 | 54,511 | 150,625 | ~10,962 | ~6,150 | ~8,181 |
| `quick` | strict, Opus 5.5 | 7 | 337,434 | 253,076 | 52,233 | 86,655 | ~25,262 | ~12,324 | ~23,946 |
| `quick` | strict, Opus 5.6 | 21 | 480,467 | 360,350 | 52,858 | 146,149 | ~45,521 | ~14,742 | ~29,926 |
| `uat` | all | 9 | 262,849 | 197,137 | 48,851 | 95,707 | ~17,589 | ~10,363 | ~12,576 |
| `uat` | lean, Opus 5.6 | 1 | 84,769 | 63,577 | 27,565 | 47,089 | ~401 | ~738 | ~937 |
| `uat` | strict, Opus 5.5 | 8 | 268,031 | 201,023 | 48,871 | 97,079 | ~17,951 | ~10,501 | ~14,977 |

- Left out because they started no agent: 2 `build`, 27 `quick`, 1 `uat`.
- Compactions: 1 in Q-049 (project 1) and 1 in Q-023 (project 3), each with 1 session.
- Three counted sessions are no normal work: the build of this milestone, which was still running, and two sessions on small sample projects (1 `build`, 1 `uat`, both lean on Opus 5.6). Without them, the median of all `build` sessions is 422,819, and of all `uat` sessions 268,031.
- The largest context of each lean `build` on Opus 5.6, because Claude Code deletes these sessions: 127,789 (sample project), 163,806, 258,484 (this build, unfinished), 272,817, 453,095, 463,167, and 521,042. Without the two marked ones, the median is 453,095 (aim: 339,821).
- Check by hand: a second script, written apart from the first one, read the saved file of the `build` of M-046. Both gave a largest context of 753,414, a session start of 52,459, a reading of 172,650, returns of ~88,734, briefs of ~22,186, and start and end messages of ~64,112. The same comparison on all 127 sessions: 124 were equal, two differed by at most 11 estimated tokens, and one was the running session.
- What the numbers say about the aim: in a strict `build`, agent traffic (returns, briefs, and messages) is about 130,000 to 140,000 tokens, close to the facts of the I-010 plan. In a lean `build` it is about 22,000 to 25,000, and the aim there is about 68,000 less. So in lean sessions, less agent traffic alone cannot reach the aim: the reading before the first agent must shrink too.

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | Medium | high | no | correctness | scripts/measure-sessions.ts:309 | wrong-result: a `quick` whose text starts with an `M-###` ID gets that unit, so it loses its rigor, and its compaction is listed for the wrong unit | fixed in e76f782 (red: 2 failing: no `project 1, Q-004` line) |
| F-02 | Medium | high | no | correctness | scripts/measure-sessions.ts:344 | unhandled-error: files and folders that cannot be read are left out with no notice, so an incomplete report looks complete | fixed in e76f782 (red: 4 failing: no number of unreadable files) |
| F-03 | Medium | high | no | test quality | scripts/measure-sessions.ts:353 | missing-ac-test: no test covers the default folder `~/.claude/projects` | fixed in e76f782 (green from the start: the code was right; the test fails when the default path is changed) |
| F-04 | Medium | medium | no | correctness | scripts/measure-sessions.ts:292 | wrong-result: a message with the full results of two agents counts as one return of the first agent, and again later | rejected: the 127 counted sessions hold 2 messages with two agents, both a reminder with no result |
| F-05 | Low | medium | no | correctness | scripts/measure-sessions.ts:300 | edge-path: an old-form return counts twice when a copy with a new `uuid` comes after a later message to that agent | listed |
| F-06 | Low | low | no | correctness | scripts/measure-sessions.ts:356 | edge-path: a session file that repeats the lines of another file counts as a second session. No `uuid` is in two of the 127 files | listed |
| F-07 | Low | high | no | correctness | scripts/measure-sessions.ts:221 | edge-path: a session whose only agent call failed counts as a session with an agent. The 127 sessions hold no failed call | listed |
| F-08 | Low | low | no | correctness | scripts/measure-sessions.ts:217 | edge-path: only the tool name `Agent` counts, not `Task`. No session here uses `Task` | listed |
| F-09 | Medium | high | no | checker | scripts/measure-sessions.ts:37 | wrong-result: the status text "This agent has not reported yet" in a notification counts as an agent return, 188 times in the 127 sessions. Found by the check by hand | fixed in e76f782 (red: 1 failing: the status text counts as a return) |
| F-10 | High | high | no | checker | scripts/measure-sessions.ts:166 | wrong-result: an agent return in a line with `isMeta` did not count, so the returns of `build` were ~1,302 and not ~21,300. Found by the check by hand, before the review | fixed in a6ff5e8 (red: 3 failing: agent returns ~0) |

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-06 | The script is `scripts/measure-sessions.ts`. It reads `$CLAUDE_CONFIG_DIR/projects`, else `~/.claude/projects`, and takes one option, `--since <version>` | Claude Code uses the same variable, so a test can point the script to a temp folder, and no path is typed or printed | A path argument: a path in the command line can reach the output |
| D-07 | The session start and the reading before the first agent come from the token counts that Claude Code saved. The other three parts are the length of the text divided by 4, marked with `~` | The saved counts are per request, so they cannot be split by message. `scripts/check-budget.ts` estimates in the same way | The difference in context between two requests: it mixes a return with all other text of that step |
| D-08 | A session with several models counts for the model of most of its requests | Few sessions change the model, and a group for each mix would hold one session | A group `mixed` |

## Not added

- A test of the `Left out by version` line: no AC names this line.

## Learnings

- Tests on invented session files passed while the real result was wrong, because the invented files missed the field `isMeta`. The check against real files found it.
- The format of the saved sessions belongs to Claude Code and can change. Before the second measurement, compare the script with one saved file again.
