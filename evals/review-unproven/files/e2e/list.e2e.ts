import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const CLI = fileURLToPath(new URL('../src/cli.ts', import.meta.url));

test('list reads a data file that starts with a byte order mark', () => {
  const file = join(mkdtempSync(join(tmpdir(), 'bookmarks-')), 'bookmarks.json');
  writeFileSync(file, '﻿[{"url":"https://a.example","title":"First"}]');
  const result = spawnSync(process.execPath, [CLI, 'list'], { encoding: 'utf8', env: { ...process.env, BOOKMARKS_FILE: file } });
  assert.equal(result.stderr, '');
  assert.equal(result.stdout, 'https://a.example First\n');
});
