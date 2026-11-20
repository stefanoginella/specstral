#!/usr/bin/env node
import { addBookmark, readBookmarks } from './store.ts';

const USAGE = 'usage: bookmarks add <url> [title] | bookmarks list';

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

function add(args: string[]): void {
  const [url, ...words] = args;
  if (!url) fail(USAGE);
  if (!/^[a-z][a-z0-9+.-]*:\/\/\S+$/i.test(url)) fail('invalid URL');
  const title = words.join(' ').replace(/\s+/g, ' ').trim();
  addBookmark(title ? { url, title } : { url });
}

function list(): void {
  const bookmarks = readBookmarks().reverse();
  if (bookmarks.length === 0) console.log('No bookmarks yet.');
  for (const b of bookmarks) console.log(b.title ? `${b.url} ${b.title}` : b.url);
}

const [command, ...args] = process.argv.slice(2);
try {
  if (command === 'add') add(args);
  else if (command === 'list') list();
  else fail(USAGE);
} catch (error) {
  fail(`bookmarks: ${(error as Error).message}`);
}
