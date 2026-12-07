# Contributing

Thanks for your interest. Specstral is a personal project, under heavy development, and it follows my own workflow. That shapes how contributions work.

Everyone who takes part follows the [Code of Conduct](CODE_OF_CONDUCT.md).

## Questions, bugs, and ideas

- **Questions** and how-to: [Discussions](https://github.com/stefanoginella/specstral/discussions).
- **Bugs**: an [issue](https://github.com/stefanoginella/specstral/issues/new/choose) with the bug report form. The more exact the steps, the faster the fix.
- **Ideas**: an issue that describes the problem first, then your idea. Not every idea will fit, even a good one: Specstral stays small on purpose.
- **Security problems**: never in an issue. See [SECURITY.md](SECURITY.md).

## Pull requests

Open an issue before a pull request, and wait for a yes on the approach. A fix for a typo or a broken link needs no issue.

This repo is built with Specstral, so a change follows its rules:

- [`AGENTS.md`](AGENTS.md): how a session works in this repo.
- [`.specstral/architecture.md`](.specstral/architecture.md) and its area files: what Specstral is, and the source of truth. A change of behavior changes them first.
- [`.specstral/constitution.md`](.specstral/constitution.md): the rules of the repo, privacy included, and the Definition of Done.
- [`.specstral/testing.md`](.specstral/testing.md): the checks.

## Development

Prerequisites: Node.js 24 or later, git 2.38 or later, and [Claude Code](https://code.claude.com/docs) (the checks validate the plugin with it).

```sh
npm ci
npm run check   # type check, bundle check, plugin validation, prompt lint, tests
```

- A change to `src/` commits the rebuilt CLI bundle (`npm run build`) in the same commit.
- Commits follow [Conventional Commits](https://www.conventionalcommits.org/): `<type>(<scope>): <description>`, with a code area as the scope (`cli`, `skills`, `agents`, `references`, `templates`, `hooks`, `evals`, `build`, `docs`), and lines of 72 characters at most.
- The eval suite (`evals/`) runs on the paid API. A pull request does not need it: I run the evals that a change reaches.
- No real names, URLs, secrets, or personal data in any file: fixtures and examples are invented.

By contributing, you agree that your contribution is licensed under the [MIT License](LICENSE).
