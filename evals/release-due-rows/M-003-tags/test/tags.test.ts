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

test('M-003.AC-01: list prints the tags of a bookmark in brackets, in the order given', () => {
  const file = dataFile();
  assert.equal(bookmarks(file, 'add', 'https://a.example', 'First', '--tag', 'work', '--tag', 'news').status, 0);
  assert.equal(bookmarks(file, 'list').stdout, 'https://a.example First [work, news]\n');
});

test('M-003.AC-02: list prints a bookmark without tags as before', () => {
  const file = dataFile();
  writeFileSync(file, JSON.stringify([{ url: 'https://a.example', title: 'First' }]));
  assert.equal(bookmarks(file, 'add', 'https://b.example').status, 0);
  assert.equal(bookmarks(file, 'list').stdout, 'https://b.example\nhttps://a.example First\n');
});
