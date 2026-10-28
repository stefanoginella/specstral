import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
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

test('M-001.AC-01: a title of several words or lines is one list line', () => {
  const file = dataFile();
  assert.equal(bookmarks(file, 'add', 'https://a.example', 'Two', 'words').status, 0);
  assert.equal(bookmarks(file, 'add', 'https://b.example', 'Line\nbreak').status, 0);
  assert.equal(bookmarks(file, 'list').stdout, 'https://b.example Line break\nhttps://a.example Two words\n');
});

test('M-001.AC-01: a failed save keeps the saved bookmarks', () => {
  const file = dataFile();
  assert.equal(bookmarks(file, 'add', 'https://a.example').status, 0);
  chmodSync(dirname(file), 0o500);
  const result = bookmarks(file, 'add', 'https://b.example');
  chmodSync(dirname(file), 0o700);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /^bookmarks: /);
  assert.equal(bookmarks(file, 'list').stdout, 'https://a.example\n');
});

test('M-001.AC-02: add exits with code 1 and "invalid URL" for a URL without a scheme', () => {
  const file = dataFile();
  const result = bookmarks(file, 'add', 'a.example');
  assert.equal(result.status, 1);
  assert.equal(result.stderr, 'invalid URL\n');
  assert.equal(bookmarks(file, 'list').stdout, 'No bookmarks yet.\n');
});

test('M-001.AC-03: list prints "No bookmarks yet." when no bookmark is saved', () => {
  assert.equal(bookmarks(dataFile(), 'list').stdout, 'No bookmarks yet.\n');
});

test('M-001.AC-03: an empty data file holds no bookmarks', () => {
  const file = dataFile();
  writeFileSync(file, '');
  assert.equal(bookmarks(file, 'list').stdout, 'No bookmarks yet.\n');
});
