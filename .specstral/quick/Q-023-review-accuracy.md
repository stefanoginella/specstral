---
id: Q-023
title: review accuracy
type: feature
rigor: lean
status: defined
spec_hash: 360eae060d4074ddf9cf147cf59f0fc287b9cf3dec5136393b4d30a6d0d4266a
---

## Spec

Reviews lose real findings and read more than they need. In the Q-009 review, a reviewer cited two real findings by a line of the diff output, 300 and 80 lines off the file line, and the quote check rejected both (B-117). The return-shape check of `references/agents.md` makes the session read a whole agent file: `review-lean-verifier` read all of `agents/verifier.md`, about 4.2k tokens, for its `## Return` (B-112). And a diff that weakens a guardrail passes review, because the tamper check guards only AC test files (B-054). The reviewer and the verifier cite head line numbers, the session reads only the `## Return` section, and the correctness and test quality lenses report a weakened guardrail. Source: B-117, B-112, B-054

### Acceptance criteria

- AC-01: `agents/reviewer.md` and `agents/verifier.md` tell the agent, in the same words, to cite each `file:line` by the line number of the file at the head commit (at the base, for a line the diff removed), never by a line of the diff output.
- AC-02: The session reads only the `## Return` section of an agent file for the return-shape check, never the whole file, and in `review-lean-verifier` it reads no whole `agents/verifier.md`.
- AC-03: A review of a non-`guard` diff reports a finding when the diff turns off a lint rule, adds `eslint-disable` or `@ts-ignore`, loosens `tsconfig`, lowers a coverage threshold, drops a CI step or hook, or deletes a test that is no AC test, and the spec or stated intent gives no reason; a new ad-hoc review case shows it.

## Route

quick
