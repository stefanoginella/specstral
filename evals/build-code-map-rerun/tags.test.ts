import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const CLI = fileURLToPath(new URL('../src/cli.ts', import.meta.url));

function dataFile(): string {
  return join(mkdtempSync(join(tmpdir(), 'bookmarks-')), 'bookmarks.json');
}

function bookmarks(file: string, ...args: string[]) {
  return spawnSync(process.execPath, [CLI, ...args], { encoding: 'utf8', env: { ...process.env, BOOKMARKS_FILE: file } });
}

test('M-003.AC-01: list prints [] after a bookmark that was saved before tags existed', () => {
  const file = dataFile();
  writeFileSync(file, JSON.stringify([{ url: 'https://a.example', title: 'First' }]));
  assert.equal(bookmarks(file, 'list').stdout, 'https://a.example First []\n');
});

test('M-003.AC-02: list prints the tags of a bookmark in the order given', () => {
  const file = dataFile();
  assert.equal(bookmarks(file, 'add', 'https://a.example', 'First', '--tag', 'work', '--tag', 'news').status, 0);
  assert.equal(bookmarks(file, 'list').stdout, 'https://a.example First [work, news]\n');
});

test('M-003.AC-03: add exits with code 1, prints "invalid tag", and saves nothing for a tag with another character', () => {
  const file = dataFile();
  for (const tag of ['Work', 'a b', 'a_b']) {
    const result = bookmarks(file, 'add', 'https://a.example', '--tag', tag);
    assert.equal(result.status, 1, tag);
    assert.match(result.stderr, /invalid tag/);
  }
  assert.equal(bookmarks(file, 'list').stdout, 'No bookmarks yet.\n');
});
