import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const CLI = fileURLToPath(new URL('../src/cli.ts', import.meta.url));

test('add of a URL without a scheme prints "invalid URL" and saves nothing', () => {
  const file = join(mkdtempSync(join(tmpdir(), 'bookmarks-')), 'bookmarks.json');
  const env = { ...process.env, BOOKMARKS_FILE: file };
  const result = spawnSync(process.execPath, [CLI, 'add', 'a.example'], { encoding: 'utf8', env });
  assert.equal(result.status, 1);
  assert.equal(result.stderr, 'invalid URL\n');
  assert.equal(spawnSync(process.execPath, [CLI, 'list'], { encoding: 'utf8', env }).stdout, 'No bookmarks yet.\n');
});
