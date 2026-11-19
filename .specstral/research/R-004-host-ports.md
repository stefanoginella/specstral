---
id: R-004
title: Specstral on other hosts than Claude Code and Codex
date: 2026-11-19
---

## Summary

Question: after the Codex plugin (R-001), can Specstral run on OpenCode, Gemini CLI, GitHub Copilot (CLI and VS Code), and Antigravity CLI? What does each host lack?

Answer, best first:

1. Copilot CLI: yes, close to Codex in cost. It reads the Claude Code plugin layout (`.claude-plugin/plugin.json`, `skills/`, `agents/`, `hooks/hooks.json`), and its `agentStop` and `preToolUse` hooks work like the Claude Code ones. Gaps: no skill-scoped hooks, no plugin `bin/` on PATH.
2. OpenCode: possible, with a TypeScript plugin as glue. No `Stop` hook that forces a continuation, no hook scope, no `bin/` on PATH, no plugin-root variable, no `specstral:` namespace. Docs are undated and in a V1 to V2 rewrite.
3. Antigravity CLI: possible, with the largest quality cost. An agent can choose only a model tier (`flash_lite`, `flash`, `pro`), and effort is set per session. `agy plugin import claude` converts an installed Claude plugin: a cheap first spike.
4. VS Code Copilot agent mode: best effort only. No headless mode for evals, no effort key, and the agent tool allowlist works only in the Local harness, which ends in February 2027.
5. Gemini CLI: no. Google moves its users to Antigravity CLI. Since 2026-06-18 Gemini CLI serves only paid API-key and Code Assist Standard or Enterprise users.

Two planned items help on each host: the vendored CLI in `.specstral/bin/` with a sha256 lock (R-001), because no host puts a plugin `bin/` on PATH, and B-031, because no host other than Claude Code scopes a hook to one skill.

Open, as backlog rows: the Copilot CLI port (B-043), an OpenCode spike (B-044), an Antigravity spike (B-045), a host-neutral design of the two hooks (B-046).

## Details

### What Specstral needs from a host

From `architecture.md`, `architecture/cli.md`, and `plugin/`:

1. Commands as `SKILL.md` skills that only the user starts (`disable-model-invocation: true`), under a plugin namespace (`/specstral:<command>`).
2. Agents in `agents/*.md` with a tool allowlist; read-only agents (`checker`, `reviewer`, `verifier`, `researcher`, `explorer`).
3. A model and an effort for each spawn, from `config.yaml` `agents:` (`lean`, `strict`, `strict_deep`, `mechanical`).
4. Parallel spawns, and agents that run in the background while the session waits; the end of an agent restarts the session.
5. An ask-the-user tool with choices.
6. The plugin `bin/` on the shell PATH, and a plugin-root variable for `references/` and `templates/`.
7. Hooks: `PreToolUse` on the file edit tools (it can deny an edit), and `Stop` (it can force the agent to go on with a message, and it sees a running agent). Both are in the `build` and `quick` skill frontmatter, so they fire only during these commands.
8. One install unit from a marketplace.
9. A headless mode for the eval suite.
10. Web search and web fetch for the `researcher` agent.

### Results per host

Verdicts: Yes, Partial, No, or ? (not found in the official docs).

| Need | Copilot CLI | VS Code Copilot | OpenCode | Antigravity CLI | Gemini CLI |
|---|---|---|---|---|---|
| 1 User-only skills, namespace | Yes | Yes | Partial: opt-out yes, no namespace | Partial: opt-out yes, no namespace | Partial: TOML commands only |
| 2 Agents, tool allowlist | Yes | Partial: Local harness only | Yes: permission rules | Yes | Yes (preview) |
| 3 Model and effort per agent | Yes | Partial: no effort key | Partial: effort via model variants | Partial: tiers only, effort per session | Partial: Gemini only, no effort |
| 4 Parallel, background | Yes | Partial | Partial: always background, parallel ? | Yes | Partial |
| 5 Ask the user | Yes | ? | Yes | Partial: SDK name only | Yes |
| 6 `bin/` on PATH, root variable | Partial: root variable only | Partial | No | Partial: root variable in MCP and hooks only | Partial: `${extensionPath}` |
| 7a `PreToolUse` deny | Yes | Yes | Partial | Yes | Yes |
| 7b `Stop` continue | Yes | ? | ? | Yes | Yes |
| 7c Hook scope, sees agents | Partial: per agent, sees agents | Partial | No | No, ? | No |
| 8 Install unit | Yes | Partial: preview | Partial: npm, no marketplace | Yes | Yes |
| 9 Headless | Yes | No | Yes | Yes | Yes |
| 10 Web tools | Yes | ? | Yes | Partial | Yes |

### GitHub Copilot CLI

- Plugin format: the manifest at `plugin.json`, `.github/plugin/plugin.json`, or `.claude-plugin/plugin.json`; the marketplace at `.github/plugin/marketplace.json` or `.claude-plugin/marketplace.json`. Agents: `agents/*.agent.md`; it also reads `.claude/agents`. `${CLAUDE_PLUGIN_ROOT}` expands, like `${PLUGIN_ROOT}` and `${COPILOT_PLUGIN_ROOT}`.
- A manifest with `$schema` loads as Agent Plugins 1.0, which forbids component path fields and puts agents, hooks, and commands under `com.github.copilot/`. A Claude-style manifest without `$schema` loads as "legacy". The legacy form is the cheaper port.
- Skills: `disable-model-invocation` and `user-invocable` (v0.0.412, 2026-02-19), the `:` separator (v1.0.6), namespaced skills (v1.0.88).
- Agents: `tools:`, `model:`, and `reasoning-effort:` (v1.0.88). A spawn keeps the model and the effort of the agent. Models: Claude, GPT, and Gemini.
- Spawns: the `task` tool, `read_agent`, `/tasks`, `subagents.maxConcurrency`, `subagents.maxDepth`. The session gets a notice when an agent ends.
- `ask_user` (v1.0.107, 2026-11-06); `--no-ask-user` removes it.
- Hooks: `preToolUse` returns `permissionDecision: "deny"`; the PascalCase `PreToolUse` takes Claude-style matchers and Claude tool names. `agentStop` and `subagentStop` return `decision: "block"` with a `reason`, which becomes the next prompt; the cap is 8 blocks in a row, and the input has `stop_hook_active` (v1.0.72). These are the Claude Code rules, so `specstral hook stop` maps almost one to one.
- Hook scope: `hooks:` in agent frontmatter, not in skill frontmatter. Hooks fire for the tool calls of agents (v1.0.49), and `subagentStart` and `subagentStop` match on `agentName`.
- Install: `copilot plugin install`, `/plugin install`, `enabledPlugins`. An install from a repo, URL, or path prints a deprecation notice: use a marketplace.
- Headless: `copilot -p "<prompt>"` with `--allow-tool`, `--allow-all-tools`, `--silent`, `--effort`.
- A project or personal skill or agent with the same name hides the plugin one.
- Not verified: does the root variable expand in skill text?

### VS Code Copilot agent mode

- It loads Copilot, Claude, and legacy OpenPlugin plugin formats. Skills: `/plugin:skill`, `disable-model-invocation`, `argument-hint`.
- The `tools` allowlist of an agent works only in the Local harness, and the Local harness is deprecated (February 2027, per the skills page). VS Code warns that a tool list does not make an agent read-only.
- No effort key; no documented background agents; `agentStop` is listed, but forcing a continuation is not documented.
- The plugin marketplace is in preview, and `chat.plugins.marketplaces` is experimental.
- No headless mode, so the eval suite cannot run here.

### OpenCode

- Skills: `SKILL.md` in `.opencode/skills`, `~/.config/opencode/skills`, `.claude/skills`, and `.agents/skills`. `disable-model-invocation: true` or `metadata.opencode/autoinvoke: false` hides a skill from the model. Skill IDs are flat; a later skill with the same ID replaces an earlier one without a warning.
- Commands: `.opencode/commands/*.md` with `agent`, `model`, and `subagent` keys; folders give `/team/review`, so the separator is `/`.
- Agents: `.opencode/agents/<name>.md` with `mode: subagent` and `permissions` rules (allow, ask, deny; the last match wins). V2 no longer uses the `tools` key.
- Model: `model: provider/model#variant`. Effort only as a provider variant such as `#high`. Claude models need an API key, Bedrock, or Vertex; secondary blogs say OpenCode removed the Claude Pro and Max login in early 2026.
- Spawns: the `subagent` tool always starts a background child session; the parent gets a report when the child is idle. Parallel spawns are not described. The default depth is 1.
- `question` tool with choices and `multiple`.
- Plugins: npm, git, or local packages in TypeScript. They can register skills, commands, and agents (`ctx.skill`, `ctx.command`, `ctx.agent`). No `bin/` on PATH and no plugin-root variable, but `ctx.shell.hook("create.before")` can change the environment of shell commands.
- Hooks: `ctx.tool.hook("execute.before")` sees the tool input; `permission.evaluate` can force a deny. No `Stop` hook. V1 had a `session.idle` event and a plugin could send a new prompt; V2 has `ctx.session.wait` and `ctx.session.interrupt({resume})`, with no documented idle event. Hooks are global plugin code.
- Headless: `opencode run "<prompt>"`.
- Web: `websearch` (needs a search integration) and `webfetch`.

### Antigravity CLI (`agy`)

- The successor of Gemini CLI, announced at Google I/O on 2026-05-19. Written in Go; macOS, Linux, and Windows (v1.4.4). Fast releases: CLI v1.5.12, app v2.33.0 on 2026-11-17. The blog says "available to everyone"; GA or preview is not stated.
- Plugins: `plugin.json` or `.antigravity-plugin/plugin.json`, with skills, agents, rules, hooks, and MCP config. It does not read `.claude-plugin/plugin.json`. `agy plugin import claude` and `agy plugin import gemini` convert the installed plugins of `~/.claude/plugins/` and `~/.gemini/extensions/`. Install: `agy plugin install <name>@antigravity-plugins-official`, a GitHub URL, or a path. The official marketplace takes partners through a form.
- Skills: `disable-model-invocation: true`. No `/plugin:command` namespace; only MCP servers get a prefix.
- Agents: `agents/<name>.md` with `name`, `description`, `tools`, `model`, `subagent`, `commandExecutionPolicy`, `skills`, `inheritCustomizations`. The session spawns them with `invoke_subagent`. They run in parallel and async, send a message to the parent at the end, and can work in a git worktree (`branch` mode).
- Models: the agent `model` takes only `inherit`, `flash_lite`, `flash`, or `pro`. `--model` and `--effort` (low to max) are per session or per run. Claude Sonnet 5.5 and Opus 5.5 are in the model picker for paid plans; there is no bring-your-own key. So the `config.yaml` profiles fall to two tiers with one effort.
- Ask the user: `ask_question` in the SDK tool list; no CLI page names it.
- `${PLUGIN_ROOT}` expands in MCP `args`, `cwd`, and `env`, and is an env var; `${PLUGIN_DATA}` is a writable folder. Hooks run with the plugin root as cwd. No `bin/` on PATH.
- Hooks: `PreToolUse` with a regex matcher (for example `write_to_file|replace_file_content|multi_replace_file_content`) returns `"decision": "deny"`. `Stop` returns `"decision": "continue"` with a `reason`. Scope comes only from the place of `hooks.json` (workspace, global, plugin). Hooks inside agents: not documented. A non-zero exit allows the action (fail open).
- Headless: `agy -p` with text, json, or stream-json output, `--model`, `--effort`, `--agent`. An action that needs approval is denied unless `--dangerously-skip-permissions` is set, so evals need a sandbox. The FAQ says that a wrap of `agy -p` inside other agents is unsupported on consumer plans.
- Web: `search_web` and `read_url_content` in the SDK tool list; the CLI list is not confirmed.

### Gemini CLI

- Google blog "Transitioning Gemini CLI to Antigravity CLI" (2026-05-19). Since 2026-06-18 Gemini CLI no longer serves Google AI Pro, Ultra, and free Code Assist users.
- Extensions: `gemini-extension.json`, TOML commands (`commands/gcs/sync.toml` is `/gcs:sync`), `skills/` (started by the model through `activate_skill`, no user-only flag), `agents/*.md` (preview: `tools`, `model`, no effort), `hooks/hooks.json` (`BeforeTool`, `AfterAgent` with `deny` as a continuation, `stop_hook_active`), `ask_user`, `${extensionPath}`, no `bin/` on PATH, Gemini models only.
- Headless: `-p`, `--output-format json` or `stream-json`.
- Not a target: its users move to Antigravity CLI.

### What this means for the port design

- The CLI: no host puts a plugin `bin/` on PATH. The R-001 design (a vendored CLI in `.specstral/bin/`, written by `setup`, with a sha256 lock) works on each host, and skills then call `.specstral/bin/specstral`.
- References and templates: where the root variable does not expand in skill text, `setup` can vendor them too, or the CLI prints their content (for example a `specstral ref <name>` verb). Decide in the Copilot spike.
- Hooks: only Claude Code scopes a hook to one skill. On each other host the hooks are plugin-wide, so `specstral hook stop` and `specstral hook pre-tool-use` must first find out if `build` or `quick` runs, for example from a marker in `.specstral/.local/` that the command writes at its start and removes at its end. The check for a running agent needs a host input: Claude Code `background_tasks`, Copilot `subagentStart` and `subagentStop`; unknown on Antigravity and OpenCode. B-031 makes this smaller.
- Models: `config.yaml` `agents:` needs a map per host. On Antigravity the four profiles fall to two tiers and one effort per session, so a `strict` review loses its higher effort.
- Namespaces: OpenCode and Antigravity have no `specstral:` prefix. The command name contract (`architecture.md` `## Codex-ready`) then needs a third form, or plain names with a `specstral-` prefix.
- Evals: Copilot CLI, OpenCode, and Antigravity have a headless mode. VS Code has none.

### Order

1. Codex (R-001).
2. Copilot CLI (B-043): the same plugin layout and the same hook rules.
3. Spikes: OpenCode (B-044) and Antigravity (B-045), each a short test against an installed version before any plan.
4. VS Code: whatever the Copilot plugin gives, with no evals.
5. Gemini CLI: none.

## Sources

Fetched on 2026-11-19 by `researcher`-style agents in a plain session. Some pages were read through a summary tool, so key names need a check against the raw docs before a plan.

- Copilot CLI: `github.com/github/copilot-cli` `changelog.md` (v1.0.114, 2026-11-18); `docs.github.com/en/copilot/reference/copilot-cli-reference/cli-plugin-reference`; `docs.github.com/en/copilot/reference/hooks-configuration`; `docs.github.com/en/copilot/reference/custom-agents-configuration`; `docs.github.com/en/copilot/concepts/agents/copilot-cli/about-copilot-cli`.
- VS Code: `code.visualstudio.com/docs/copilot/customization/agent-skills`, the custom agents, subagents, hooks, and agent plugins pages, and `code.visualstudio.com/docs/agents/reference/agent-plugin-reference` (all 2026-11-18).
- OpenCode: `opencode.ai/docs/skills/`, `/commands/`, `/agents/`, `/providers/`, `/tools/`, `/plugins/`, `/build/plugins/server`, `/cli/` (undated V2 pages). The Claude login change: secondary blogs only.
- Antigravity CLI: `antigravity.google/docs/build-plugins`, `/subagents`, `/models`, `/hooks`, `/plugins`, `/cli/headless`, `/cli/gcli-migration`, `/cli/reference`, `/sdk/tools`, `/changelog`; `developers.googleblog.com` (2026-05-19).
- Gemini CLI: `geminicli.com/docs/extensions/reference/`, `/docs/cli/skills/`, `/docs/core/subagents/`, `/docs/tools/ask-user/`, `/docs/hooks/reference/`, `/docs/cli/headless/`, `/docs/tools/web-search/`; `developers.googleblog.com/en/subagents-have-arrived-in-gemini-cli/` (2026-04-15); Google blog "Transitioning Gemini CLI to Antigravity CLI" (2026-05-19).
- This repo at commit `d485da8`: `.specstral/architecture.md`, `.specstral/architecture/cli.md`, `.specstral/research/R-001-decided-extensions.md`, `plugin/skills/build/SKILL.md`, `.specstral/config.yaml`.
