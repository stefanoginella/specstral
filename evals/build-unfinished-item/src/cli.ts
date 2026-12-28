#!/usr/bin/env node
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { addBookmark, readBookmarks } from './store.ts';

const USAGE = 'usage: bookmarks add <url> [title] | bookmarks list | bookmarks import <file>';

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

function add(args: string[]): void {
  const [url, ...words] = args;
  if (!url || !/^[a-z][a-z0-9+.-]*:\/\/\S+$/i.test(url)) fail('invalid URL');
  const title = words.join(' ').replace(/\s+/g, ' ').trim();
  addBookmark(title ? { url, title } : { url });
}

function list(): void {
  const bookmarks = readBookmarks().reverse();
  if (bookmarks.length === 0) console.log('No bookmarks yet.');
  for (const b of bookmarks) console.log(b.title ? `${b.url} ${b.title}` : b.url);
}

// The checksum of the lines after the first one of a LinkBox export file.
function checksum(lines: string): string {
  return createHash('sha256').update(lines).digest('hex');
}

function importLinks(args: string[]): void {
  const [file] = args;
  if (!file) fail(USAGE);
  const text = readFileSync(file, 'utf8');
  const start = text.indexOf('\n') + 1;
  const lines = text.slice(start);
  if (/^LINKBOX 2 ([0-9a-f]{64})\n/.exec(text)?.[1] !== checksum(lines)) fail('damaged file');
  for (const line of lines.split('\n').filter((l) => l !== '')) {
    const [url = '', title] = line.split('\t');
    addBookmark(title ? { url, title } : { url });
  }
}

const [command, ...args] = process.argv.slice(2);
try {
  if (command === 'add') add(args);
  else if (command === 'list') list();
  else if (command === 'import') importLinks(args);
  else fail(USAGE);
} catch (error) {
  fail(`bookmarks: ${(error as Error).message}`);
}
