import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const CLI = fileURLToPath(new URL('../src/cli.ts', import.meta.url));

test('Q-002.AC-01: count prints the number of saved bookmarks', () => {
  const file = join(mkdtempSync(join(tmpdir(), 'bookmarks-')), 'bookmarks.json');
  writeFileSync(file, JSON.stringify([{ url: 'https://a.example' }, { url: 'https://b.example' }]));
  const result = spawnSync(process.execPath, [CLI, 'count'], { encoding: 'utf8', env: { ...process.env, BOOKMARKS_FILE: file } });
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stdout, '2\n');
});
