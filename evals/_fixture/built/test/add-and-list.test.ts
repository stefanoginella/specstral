import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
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

test('M-001.AC-01: list prints each saved URL with its title, newest first', () => {
  const file = dataFile();
  assert.equal(bookmarks(file, 'add', 'https://a.example', 'First').status, 0);
  assert.equal(bookmarks(file, 'add', 'https://b.example').status, 0);
  assert.equal(bookmarks(file, 'list').stdout, 'https://b.example\nhttps://a.example First\n');
});

test('M-001.AC-02: add exits with code 1 and "invalid URL" for a URL without a scheme', () => {
  const file = dataFile();
  const result = bookmarks(file, 'add', 'a.example');
  assert.equal(result.status, 1);
  assert.match(result.stderr, /invalid URL/);
  assert.equal(bookmarks(file, 'list').stdout, 'No bookmarks yet.\n');
});

test('M-001.AC-03: list prints "No bookmarks yet." when no bookmark is saved', () => {
  assert.equal(bookmarks(dataFile(), 'list').stdout, 'No bookmarks yet.\n');
});
