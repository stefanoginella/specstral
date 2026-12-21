---
id: R-010
title: model prompt guidance
date: 2026-12-14
---

## Summary

Question: what does current Anthropic guidance say about prompt length and prescriptiveness for the models that run Specstral (sessions on Opus 5.5 or Fable 5.2, agents on Opus 5.5 or Sonnet 5.5), so that I-008 can cut handholding from the plugin prompts? Answer:

- Prompts written for earlier models over-trigger on current ones: soften emphasis words, drop "if in doubt" lines and thinking instructions (effort controls thinking, a prompt line does not), prefer general instructions over step lists, delete cautions whose reason no longer holds, and give an absolute rule its scope and reason.
- The guidance depends on the model and the effort, so a cut depends on who reads the file. Keep the scope rule ("don't add features, tests, files, docs …"), the stop rule, and a real-check rule for Sonnet agents at low or medium effort. Keep the named early-stop patterns for unattended runs, and confirmation rules for risky actions, everywhere. Drop verify lines only where an Opus model at medium effort or above reads them.
- Naming a specific failure works better than a general rule: keep a named failure mode, cut a generic one.
- Skills: add only what the model does not know; SKILL.md under 500 lines; references load only when read, one level deep; a loaded skill stays in context, and compaction keeps its first 5,000 tokens.
- Subagents start fresh (their agent file, the brief, `CLAUDE.md`, a git snapshot): a rule an agent must follow goes in its agent file or the brief.
- Measure each cut: a baseline, then a comparison on the project's own evals, one change at a time, with its token cost.

The pages carry no date. Read through a fetch tool that may condense text, so quotes can be slightly shortened. The user named the relevant pages: Opus 5.5, Sonnet 5.5, Fable 5.2, and the best-practices page.

## Details

### All current models

Sources: [best practices](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices), [Fable 5.2](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-fable-5-2), read 2026-12-14.

- Emphasis: "Where you might have said 'CRITICAL: You MUST use this tool when...,' ... 'Use this tool when...'". Over-prompting such as "If in doubt, use [tool]" causes overtriggering. "Tune anti-laziness prompting: reduce that guidance."
- Step lists: "Prefer general instructions over prescriptive steps".
- Absolute rules: "The model treats an instruction that contains 'never' as absolute." Fable 5.2: delete cautions whose reason no longer holds; rewrite an absolute rule with its scope and reason ("Review prompts and harnesses designed for earlier models", "Keep caution from piling up").
- Style: hard style limits (the example is "one instruction per sentence, in 20 words or fewer") make prose choppy; remove style rules no longer needed.
- Literal reading cuts both ways: "only report high-severity issues" makes the model report less.
- Fable 5.2: instructions to think less do not work; remove them. Change instructions only in new conversations (prefix check; matters for resumed API conversations, not for plugin files).
- Standing "delegate" lines in system prompts, skills, and agent files: review them, and remove them if the model delegates too much.

### Opus 5.5

Source: [Opus 5.5](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-opus-5-5), read 2026-12-14. It adds to the older "Prompting Claude Opus 5" page, which still exists: "Existing Claude Opus 5 prompts should perform well without changes". The older page says Opus 5 "verifies its own work without being told to", and explicit verify lines cause over-verification with "no loss in quality" when removed.

- Effort is the main control: "To get less thinking, lower the effort level first." Set it explicitly. Default `medium`; Opus 5.5 at medium matches Opus 5 at high on coding; effort names do not map to the same thinking across models.
- Unattended runs: "Treat a text-only end of turn as a report rather than as proof the task is done." Keep a checklist; stop after 2-3 automatic continuations; never treat a task as done while a background command or subagent runs.
- It names four early stops: a summary that announces the next step instead of taking it, an offer to carry on, a decision list that blocks nothing, "this is a good place to report". The model "is responsive to instructions that name the specific kinds of early stop you want it to avoid". Leave this text out of human-in-the-loop sessions. "This does not override the need for confirmation on risky or destructive actions."
- Time budgets in multiagent harnesses (`elapsed 340s / 1200s`) finish teams sooner; under time pressure it may "search and verify a little less".
- Loose tasks: it "tends to get to work quickly"; "Before taking any action, explore broadly with tool calls..." improved correctness.
- Naming the patterns to avoid works; a general "avoid a generic AI look" "mostly swaps one default for another".
- Untrusted text: wrap it in tags with a random ID. A request to write reasoning in the response can trigger a `reasoning_extraction` refusal: ask for a short explanation instead.
- Progress updates come back as thinking blocks; say when updates are wanted.

### Sonnet 5.5

Source: [Sonnet 5.5](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-sonnet-5-5), read 2026-12-14.

- Effort: API default `high`; agentic work starts at `medium` (well specified) or `high`. At low and medium it is "more likely to stop and check in with the user before it completes its work"; at `low` it "can skip verifying a change". "Asking the model in the system prompt to think less doesn't reliably reduce its thinking."
- Stop rule: "Keep working until everything the user asked for is done, and only stop to ask when you can't go on without the user or before a risky step."
- Scope rule: "When the work the user asked for is done and checked, stop and report. Don't add features, tests, files, docs, or refactors that weren't asked for." Without it, it adds extras at every effort, more at higher effort.
- At xhigh and max it starts its own review rounds: "don't launch reviewer subagents unless the user asked for a review" cut cost by about a third.
- Real check: "run a real check that exercises the change before reporting it done ... A syntax-only check ... does not count".
- Remove "only use tools when strictly necessary" and "minimize tool calls"; remove "don't think" lines (they leak internal tags).
- Harness: it sometimes miscases tool names; frequent reminders after tool results can read as injection.
- The pages do not say that Sonnet needs more explicit guidance than Opus in general; "For the hardest long-horizon work, an Opus model is the better choice."

### Skills and subagents

Sources: [skill best practices](https://platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices), [Claude Code skills](https://code.claude.com/docs/en/skills), [Claude Code subagents](https://code.claude.com/docs/en/sub-agents), read 2026-12-14 (the two Claude Code pages: the first 100k of about 111k and 114k characters).

- "Default assumption: Claude is already very smart. Only add context Claude doesn't already have." A "low freedom" tier (exact scripts, "ALWAYS use this exact template") stays for fragile steps and strict formats.
- "Keep the SKILL.md body under 500 lines"; no token target. References "load only when needed", one level deep from SKILL.md (nested links lead to partial reads); a reference over 100 lines gets a table of contents.
- Claude Code: a loaded skill stays in context, "so every line is a recurring token cost"; after compaction the first 5,000 tokens of each skill stay, within 25,000 tokens in all.
- A non-fork subagent gets its own system prompt, the brief, the `CLAUDE.md` hierarchy, a git snapshot, and the skills its `skills` field names; no history. "most rules don't need to reach the subagent itself. If a rule must... restate it in the prompt you give Claude when delegating."
- Measuring: "Create evaluations BEFORE writing extensive documentation"; a baseline, "write minimal instructions", compare; "Evaluations are your source of truth". Fable 5.2: change one thing at a time and "measure its effect and its token cost on your own tasks".
