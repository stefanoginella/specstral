import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const CLI = fileURLToPath(new URL('../src/cli.ts', import.meta.url));

test('Q-001.AC-01: search prints a bookmark whose URL holds the word', () => {
  const file = join(mkdtempSync(join(tmpdir(), 'bookmarks-')), 'bookmarks.json');
  const bookmarks = (...args: string[]) => spawnSync(process.execPath, [CLI, ...args], { encoding: 'utf8', env: { ...process.env, BOOKMARKS_FILE: file } });
  assert.equal(bookmarks('add', 'https://a.example/docs', 'Manual').status, 0);
  assert.equal(bookmarks('add', 'https://b.example/', 'News').status, 0);
  assert.equal(bookmarks('search', 'docs').stdout, 'https://a.example/docs Manual\n');
});
