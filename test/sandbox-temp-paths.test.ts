import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, sh } from './helpers.ts';

// The temporary paths of the plugin prompts work in the Bash sandbox of Claude Code
// (.specstral/architecture/principles.md ## Safety). The sandbox blocks `git worktree add` with an absolute
// path, and on macOS a plain `mktemp -d`, which ignores TMPDIR.

const TEMP = 'mktemp -d "${TMPDIR:-/tmp}/specstral.XXXXXX"';
const WORKTREE = 'git worktree add --detach .specstral/.local/tmp/<unique name>';
const read = (file: string) => readFileSync(join(ROOT, file), 'utf8');
const prompts = sh(ROOT, 'ls-files', 'plugin/*.md', 'plugin/**/*.md').trim().split('\n');
const line = (file: string, prefix: string) => read(file).split('\n').find((l) => l.startsWith(prefix)) ?? '';

// Each use of a text in the prompts, with what follows it, without the allowed form.
function others(files: string[], use: RegExp, allowed: string): string[] {
  return files.flatMap((file) => [...read(file).matchAll(use)].map(([found]) => found).filter((found) => !found.startsWith(allowed)).map((found) => `${file}: ${found}`));
}

test('each command that makes a temporary folder gives mktemp a template in TMPDIR', () => {
  assert.ok(prompts.length > 50, `${prompts.length} prompts`);
  // `mktemp -d` with no template is left only as the name of a folder in prose ("the clone's `mktemp -d` folder").
  const prose = /mktemp -d(?!` folder\b)[^\n]{0,40}/g;
  assert.deepEqual(others([...prompts, 'AGENTS.md'], prose, TEMP), []);
});

test('each worktree of the project goes in the gitignored folder by a relative path, in a plain git command', () => {
  assert.deepEqual(others([...prompts, 'AGENTS.md'], /git worktree add[^\n]{0,60}/g, 'git worktree add --detach .specstral/.local/tmp/'), []);
  assert.equal(sh(ROOT, 'check-ignore', '.specstral/.local/tmp/x').trim(), '.specstral/.local/tmp/x');
});

test('the agents that run changed code get the project form, the temporary folder of another repo, and the ignore rule', () => {
  for (const name of ['checker', 'implementer', 'reviewer', 'test-writer', 'verifier']) {
    const variants = line(`plugin/agents/${name}.md`, '- Variants:');
    for (const part of [`${WORKTREE} HEAD`, TEMP, 'git worktree remove --force', 'leaves out `.specstral/.local/`']) assert.ok(variants.includes(part), `${name}: ${part}`);
  }
});

test('the read-only agents may change only their own worktrees', () => {
  for (const name of ['checker', 'reviewer', 'verifier']) assert.match(line(`plugin/agents/${name}.md`, '- Read-only:'), /worktrees?\b[^.]*`- Variants:`/, name);
});
