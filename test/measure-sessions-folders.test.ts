import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { symlinkSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, literal, tempDir, write } from './helpers.ts';
import type { RunResult } from './helpers.ts';

// Where the session measure looks for the saved sessions, and what it says about the ones it cannot read. The
// unreadable files and folders are links that lead nowhere: these fail also for a root user, who can read a file
// with no permissions.

const SESSION = [
  { type: 'user', message: { role: 'user', content: '<command-name>/specstral:build</command-name>\n<command-args>M-001</command-args>' } },
  {
    type: 'assistant',
    message: { id: 'msg_1', model: 'claude-opus-5-6', role: 'assistant', content: [{ type: 'tool_use', id: 'toolu_1', name: 'Agent', input: { prompt: 'Review the cart.' } }], usage: { input_tokens: 500 } },
  },
]
  .map((line) => JSON.stringify(line))
  .join('\n');

// HOME is always a temp folder, so the script can never reach the real sessions.
function measure(home: string, config: string | undefined): RunResult {
  const env: NodeJS.ProcessEnv = { ...process.env, HOME: home, CLAUDE_CONFIG_DIR: config };
  if (config === undefined) delete env.CLAUDE_CONFIG_DIR;
  const { status, stdout, stderr } = spawnSync(process.execPath, [join(ROOT, 'scripts/measure-sessions.ts')], { encoding: 'utf8', env });
  return { status, stdout, stderr };
}

// A link to itself.
const loop = (path: string) => symlinkSync(path, path);

function keepsPrivate({ stdout, stderr }: RunResult, config: string): void {
  assert.doesNotMatch(stdout + stderr, new RegExp(`casey|${literal(config)}|node:|\\bE[A-Z]{4,}\\b`));
}

// One unreadable project folder, one unreadable session file, and entries that are neither.
function partlyUnreadable(): string {
  const config = tempDir();
  write(config, 'projects/notes.txt', 'No project folder.\n');
  write(config, 'projects/-home-casey-shop/notes.txt', 'No session.\n');
  loop(join(config, 'projects/-home-casey-blog'));
  loop(join(config, 'projects/-home-casey-shop/broken.jsonl'));
  return config;
}

test('without CLAUDE_CONFIG_DIR, the sessions come from .claude in the home folder (M-047 F-03)', () => {
  const home = tempDir();
  write(home, '.claude/projects/-home-casey-shop/session.jsonl', SESSION);
  const result = measure(home, undefined);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /^build: 1 session, median largest context 500 tokens/m);
});

test('the report shows the number of files and folders that it could not read (M-047 F-02)', () => {
  const config = partlyUnreadable();
  write(config, 'projects/-home-casey-shop/session.jsonl', SESSION);
  const result = measure(config, config);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /^build: 1 session,/m);
  assert.match(result.stdout, /^Skipped lines: 0\nUnreadable files and folders: 2$/m);
  keepsPrivate(result, config);
});

test('the report shows 0 unreadable files and folders when it could read all (M-047 F-02)', () => {
  const config = tempDir();
  write(config, 'projects/notes.txt', 'No project folder.\n');
  write(config, 'projects/-home-casey-shop/session.jsonl', SESSION);
  assert.match(measure(config, config).stdout, /^Skipped lines: 0\nUnreadable files and folders: 0$/m);
});

test('with no session to count, the error gives the number of unreadable files and folders (M-047 F-02)', () => {
  const config = partlyUnreadable();
  const result = measure(config, config);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /\bno session\b.*\bUnreadable files and folders: 2\b/);
  keepsPrivate(result, config);
});

test('a sessions folder that cannot be read gives an error of its own, and a missing one gives no session found (M-047 F-02)', () => {
  const config = tempDir();
  const missing = measure(config, config);
  assert.equal(missing.status, 1);
  assert.match(missing.stderr, /\bno session\b/);
  loop(join(config, 'projects'));
  const unreadable = measure(config, config);
  assert.equal(unreadable.status, 1);
  assert.equal(unreadable.stdout, '');
  assert.match(unreadable.stderr, /\bcannot be read\b/);
  assert.doesNotMatch(unreadable.stderr, /\bno session\b/);
  keepsPrivate(unreadable, config);
});
