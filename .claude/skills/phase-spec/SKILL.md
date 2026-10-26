---
name: phase-spec
description: Prepare one phase of the implementation plan (spikes, decisions, phase brief) for /phase-build.
disable-model-invocation: true
argument-hint: <phase, for example 1a>
---

# Phase spec: Phase $ARGUMENTS

## Goal

Make Phase $ARGUMENTS of `docs/dev/implementation-plan.md` ready to build. The output is a phase brief. Its reader is the `/phase-build` session: it starts in a fresh context, with only the brief, the plan, the spec, and the code. A good brief lets that session build with no new exploration and no new decisions. Failure modes: a brief that copies the spec, a slice too vague to commit ("implement the CLI"), a "Done when" item that no slice or check proves.

## Read first

1. The phase section in `docs/dev/implementation-plan.md`, and the Notes lines of the phases before it.
2. The `docs/dev/spec.md` sections that the phase names. Read other sections only when you need them.
3. `docs/dev/tests.md`.
4. The code that the phase changes. Explore it before you plan changes to it.

## Invariants

- Product code stays as it is: write only the brief, `implementation-plan.md`, and `spec.md`. Why: the build session writes the code, from the brief.
- Spikes run in this session, in the scratchpad or a temp directory outside the repo. Spike code is throwaway. Why: a spike result can change the plan, so it comes before the brief.
- The brief points to spec sections (`spec §4.7`) and does not copy their text. Why: copies drift from the spec.
- A decision in the brief has a real alternative and a reason. A decision that changes the product goes into `spec.md`, after the user decides.
- Each reminder of the phase gets a result: a decision in the brief, or a product rule in `spec.md`.
- Slices are in build order. Each slice is one commit, with the tests that prove it. Why: the build session follows this order.

## Output

The branch `phase-<n>-<slug>`, from `main`, with one commit (`docs: plan phase <n>`) that holds:

- `docs/dev/phases/phase-<n>.md`, the brief, ≤10,000 chars, only sections with content.
- `implementation-plan.md`: the phase status `in progress`; spike results in the phase Notes line.
- The `spec.md` changes that the user decided.

Brief format:

```markdown
# Phase <n> brief

## Spike results
- <spike>: <result> → <effect on the plan>

## Decisions
| Decision | Why | Rejected alternative |
|---|---|---|

## Slices
1. `<commit header>`: <what>. Files: <paths>. Proven by: <tests or check>.

## Test plan
- Unit tests: <behaviors, with spec refs>
- Smoke eval cases: <case> → <graders>
- Manual check: <command, and what to look at>

## Done-when map
- <phase "Done when" item> → <slice or check that proves it>

## Risks
- <risk> → <what the build session does when it happens>
```

## Done when

- [ ] Each spike ran. Its result is in the brief and in the Notes line.
- [ ] Each reminder has a result.
- [ ] Each "Done when" item of the phase maps to a slice or a check.
- [ ] `spec.md` is true for every decision in the brief.
- [ ] The commit is on the phase branch.
- [ ] The user approves the brief. Changes after their reply are new commits. Then tell the user the next command: `/clear`, then `/phase-build <n>`.

## Stop and ask when

- A spike fails, or its result changes the layout or the plan.
- The spec is wrong, unclear, or contradicts itself.
- The phase does not fit one build session. Propose a split at a usable boundary.
- The phase needs something from another phase's scope.
