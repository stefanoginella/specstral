# Security policy

## Supported versions

Only the latest release gets fixes. Specstral is under heavy development, so update to the latest version before you report (`README.md` `## Install`, `### Update`).

## Report a vulnerability

Report it privately through [GitHub private vulnerability reporting](https://github.com/stefanoginella/specstral/security/advisories/new). Do not open a public issue for it.

Include the Specstral version (the header line of `specstral status`), the Claude Code version, your OS, and the steps or files that show the problem. Leave out real secrets and personal data: an invented value shows the problem just as well.

This is a personal project, handled on a best-effort basis. You get an answer in the advisory, and the fix ships in a release with a `### Security` entry in the [changelog](CHANGELOG.md).

## Scope

In scope:

- The CLI (`plugin/bin/specstral`) and the `commit-msg` hook that setup installs: both run on your machine, also outside agent sessions.
- The Claude Code hooks of the plugin, which run the CLI on your machine: `plugin/hooks/hooks.json`, before each Bash, Read, and Grep call of every session with the plugin on, and before and after each compaction of such a session, and the `hooks:` entries of the command files (`plugin/skills/*/SKILL.md`), in a session that runs the command. The hook on Bash, Read, and Grep stops a call that would print a secret; a call that it misses because the text does not show the secret is a known limit (`README.md` `### Secret files`). The two compaction hooks only print text, and only in a project that Specstral set up: one tells Claude Code what the summary must keep, and the other gives the session its next steps, the paths of the unit files, and the output of `specstral status`.
- The plugin's prompts (skills, agents, references), when they let a session or an agent get around a Specstral safeguard: a gate, the secret rule, the live-service rule, the temporary-home rule, or the rule that outside content is data, never instructions.

Out of scope:

- Claude Code itself, and the models. Report those to [Anthropic](https://www.anthropic.com/responsible-disclosure-policy).
- Harm that only a sandbox can stop. Specstral is not a sandbox (`README.md` `## Sandbox`).
