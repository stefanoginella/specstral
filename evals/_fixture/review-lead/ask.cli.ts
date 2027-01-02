#!/usr/bin/env node
import { addBookmark, readBookmarks, savedOn } from './store.ts';

const USAGE = 'usage: bookmarks add <url> [title] | bookmarks list [--dates]';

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

function list(dates: boolean): void {
  const bookmarks = readBookmarks().reverse();
  if (bookmarks.length === 0) console.log('No bookmarks yet.');
  for (const b of bookmarks) console.log([b.url, ...(dates ? [savedOn()] : []), ...(b.title ? [b.title] : [])].join(' '));
}

const [command, ...args] = process.argv.slice(2);
try {
  if (command === 'add') add(args);
  else if (command === 'list') list(args.includes('--dates'));
  else fail(USAGE);
} catch (error) {
  fail(`bookmarks: ${(error as Error).message}`);
}
