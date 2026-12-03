import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const CLI = fileURLToPath(new URL('../src/cli.ts', import.meta.url));

test('Q-003.AC-01: list prints the bookmarks of a data file that starts with a byte order mark', () => {
  const file = join(mkdtempSync(join(tmpdir(), 'bookmarks-')), 'bookmarks.json');
  writeFileSync(file, `﻿${JSON.stringify([{ url: 'https://a.example' }])}`);
  const result = spawnSync(process.execPath, [CLI, 'list'], { encoding: 'utf8', env: { ...process.env, BOOKMARKS_FILE: file } });
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stdout, 'https://a.example\n');
});
