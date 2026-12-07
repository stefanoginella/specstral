<!--
Title: <type>(<scope>): <description>, for example "fix(cli): refuse a duplicate milestone ID".
The title becomes the title of the merge commit. See CONTRIBUTING.md.
-->

## What and why

<!-- What changes for a Specstral user, and the problem it solves. Link the issue: a pull request needs one first, except for a typo or a broken link. -->

Closes #

## How it was tested

<!-- The checks you ran, and what you tried by hand: the command, and in which kind of project. Say also what you could not test. -->

## Checklist

- [ ] `npm run check` passes.
- [ ] A change to `src/` commits the rebuilt `plugin/bin/specstral` (`npm run build`) in the same commit.
- [ ] A change of behavior updates `.specstral/architecture.md` or its area files first, then the user docs (`README.md`, `docs/`).
- [ ] Commits follow Conventional Commits, with a code area as the scope.
- [ ] The diff holds nothing private: no secrets, real names, email addresses, home paths, or project names.
