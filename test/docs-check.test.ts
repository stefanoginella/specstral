import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as lintModule from '../scripts/lint-prompts.ts';
import { formatIssue, type LintIssue } from '../scripts/lint-prompts.ts';
import { ROOT, tempDir, write } from './helpers.ts';

// Q-028 (.specstral/quick/Q-028-docs-current.md): two free checks of this repo's user docs, run by
// `npm run check` through the prompt lint (`node scripts/lint-prompts.ts` of `check:static`, D-04):
// a link and anchor check of README.md and docs/ (AC-02), and a check that the row of each command in
// docs/commands.md names each argument and flag of that skill's `Usage:` line (AC-03, D-02).
// Each check takes the repo root (README.md, docs/, plugin/skills/) and returns lint issues, which
// the lint prints with formatIssue: `<level> <file>:<line> <rule>: <message>`.

type Check = (root: string) => LintIssue[];

function check(name: string): Check {
  const fn = (lintModule as Record<string, unknown>)[name];
  assert.equal(typeof fn, 'function', `scripts/lint-prompts.ts exports no ${name}(root)`);
  return fn as Check;
}

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// A link or a token as a whole, not as a part of a longer path, anchor, or flag.
const whole = (s: string) => new RegExp(`(?<![\\w./#-])${escape(s)}(?![\\w#-])`);

// --- AC-02: a relative link to a missing file or a missing anchor fails, with file, line, and link ---

function linkRepo(): string {
  const root = tempDir('specstral-doclinks-');
  write(root, 'README.md', [
    '# Demo',
    '',
    'See [the commands](docs/commands.md) and [setup](docs/commands.md#setup).',
    'Jump to [safety](#safety), [who](#who-its-for), or [nowhere](#no-such-heading).',
    'Web: [site](https://example.com/missing.md) and [mail](mailto:someone@example.com).',
    'Old: [gone](docs/gone.md), and the [folder](docs/).',
    '',
    '## Safety',
    '',
    "## Who it's for",
    '',
    '## What it does (in short)',
    '',
  ].join('\n'));
  write(root, 'docs/commands.md', [
    '# Commands',
    '',
    'Back to [the README](../README.md#safety) and [what](../README.md#what-it-does-in-short).',
    'A [bad anchor](../README.md#install) and a [wrong folder](README.md).',
    'See [the guide](guide.md#first-steps).',
    'Also [last](guide.md#last-steps).',
    '',
    '## Setup',
    '',
  ].join('\n'));
  write(root, 'docs/guide.md', ['# Guide', '', '## First steps', '', 'Read [setup](#setup) here.', ''].join('\n'));
  return root;
}

test('Q-028.AC-02: the doc link check fails on each relative link of README.md and docs/ to a missing file or a missing heading anchor, and names the file, the line, and the link', () => {
  const issues = check('lintDocLinks')(linkRepo());
  const printed = issues.map(formatIssue);
  const expected: Array<[string, number, string]> = [
    ['README.md', 4, '#no-such-heading'],
    ['README.md', 6, 'docs/gone.md'],
    ['docs/commands.md', 4, '../README.md#install'],
    ['docs/commands.md', 4, 'README.md'],
    ['docs/commands.md', 6, 'guide.md#last-steps'],
    ['docs/guide.md', 5, '#setup'],
  ];
  for (const [file, line, link] of expected) {
    const hits = printed.filter((p) => p.startsWith(`error ${file}:${line} `) && whole(link).test(p));
    assert.equal(hits.length, 1, `no single error names ${file}:${line} and the link ${link}:\n${printed.join('\n')}`);
  }
  assert.equal(issues.length, expected.length, `an issue for a good link, or for an http(s) or mailto link:\n${printed.join('\n')}`);
});

test('Q-028.AC-02: the doc link check passes when every relative link and anchor of README.md and docs/ has its target, by GitHub heading slugs, and skips http(s) and mailto links', () => {
  const root = linkRepo();
  write(root, 'README.md', [
    '# Demo',
    '',
    'See [the commands](docs/commands.md) and [setup](docs/commands.md#setup).',
    'Jump to [safety](#safety) or [who](#who-its-for).',
    'Web: [site](https://example.com/missing.md) and [mail](mailto:someone@example.com).',
    'The [folder](docs/).',
    '',
    '## Safety',
    '',
    "## Who it's for",
    '',
    '## What it does (in short)',
    '',
  ].join('\n'));
  write(root, 'docs/commands.md', ['# Commands', '', 'Back to [the README](../README.md#safety) and [what](../README.md#what-it-does-in-short).', 'See [the guide](guide.md#first-steps).', '', '## Setup', ''].join('\n'));
  write(root, 'docs/guide.md', ['# Guide', '', '## First steps', '', 'Read [setup](commands.md#setup) there.', ''].join('\n'));
  assert.deepEqual(check('lintDocLinks')(root).map(formatIssue), []);
});

test('Q-028.AC-02: every relative link and anchor of the real README.md and docs/ has its target', () => {
  assert.deepEqual(check('lintDocLinks')(ROOT).map(formatIssue), []);
});

// --- AC-03: a row of docs/commands.md that lacks an argument or a flag of the Usage line fails ---

function skill(name: string, usage: string): string {
  return `---\nname: ${name}\ndescription: The ${name} command. Usage: ${usage}\ndisable-model-invocation: true\n---\n\n# ${name}\n`;
}

const TABLE = ['# Commands', '', '## Reference', '', '| Command | What it does |', '|---|---|'];

function commandsRepo(rows: string[]): string {
  const root = tempDir('specstral-commandsdoc-');
  write(root, 'plugin/skills/setup/SKILL.md', skill('setup', '/specstral:setup'));
  write(root, 'plugin/skills/release/SKILL.md', skill('release', '/specstral:release [I-### | Q-### …]'));
  write(root, 'plugin/skills/quick/SKILL.md', skill('quick', '/specstral:quick <idea | #issue | URL | Q-### [focus]>'));
  write(root, 'plugin/skills/review/SKILL.md', skill('review', '/specstral:review [target] [--strict|--lean] | --baseline [path] [--all-lenses]'));
  write(root, 'plugin/skills/status/SKILL.md', skill('status', '/specstral:status [ID]'));
  write(root, 'docs/commands.md', [...TABLE, ...rows, ''].join('\n'));
  return root;
}

test('Q-028.AC-03: the commands doc check fails on a command row that lacks an argument or a flag of its skill\'s Usage line, and names the command and each missing argument or flag', () => {
  const root = commandsRepo([
    '| `/specstral:setup [settings]` | Set up the project. |',
    '| `/specstral:release [I-### \\| Q-### …]` | Version and tag. |',
    '| `/specstral:quick <idea \\| #issue \\| URL \\| Q-###>` | One small change. |',
    '| `/specstral:review [target] [--strict\\|--lean]` | Review one unit, read-only. |',
  ]);
  const issues = check('lintCommandsDoc')(root);
  const printed = issues.map(formatIssue);
  assert.ok(issues.length > 0, 'no issue for the rows that lack an argument or a flag');
  for (const issue of issues) assert.equal(issue.level, 'error', formatIssue(issue));
  const missing: Array<[string, string]> = [
    ['quick', 'focus'],
    ['review', '--baseline'],
    ['review', 'path'],
    ['review', '--all-lenses'],
  ];
  for (const [name, token] of missing) {
    assert.ok(
      issues.some((i) => whole(`/specstral:${name}`).test(i.message) && whole(token).test(i.message)),
      `no error names /specstral:${name} and its missing ${token}:\n${printed.join('\n')}`,
    );
  }
  for (const name of ['setup', 'release']) {
    assert.ok(!issues.some((i) => whole(`/specstral:${name}`).test(i.message)), `an error names /specstral:${name}, whose row has each argument:\n${printed.join('\n')}`);
  }
  assert.ok(
    issues.some((i) => whole('/specstral:status').test(i.message)),
    `no error names /specstral:status, which has no row:\n${printed.join('\n')}`,
  );
});

test('Q-028.AC-03: the commands doc check passes when each command row names every argument and flag of its Usage line', () => {
  const root = commandsRepo([
    '| `/specstral:setup [settings]` | Set up the project. |',
    '| `/specstral:release [I-### \\| Q-### …]` | Version and tag. |',
    '| `/specstral:quick <idea \\| #issue \\| URL \\| Q-### [focus]>` | One small change. |',
    '| `/specstral:review [target] [--strict\\|--lean] \\| --baseline [path] [--all-lenses]` | Review one unit, read-only. |',
    '| `/specstral:status [ID]` | Where the project is. |',
  ]);
  assert.deepEqual(check('lintCommandsDoc')(root).map(formatIssue), []);
});

test('Q-028.AC-03: the real docs/commands.md names every argument and flag of each skill\'s Usage line', () => {
  assert.deepEqual(check('lintCommandsDoc')(ROOT).map(formatIssue), []);
});
