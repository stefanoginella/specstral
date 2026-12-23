import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

export interface Bookmark {
  url: string;
  title?: string;
}

function dataFile(): string {
  return process.env.BOOKMARKS_FILE ?? join(homedir(), '.bookmarks.json');
}

// Oldest first, in the order they were added.
export function readBookmarks(): Bookmark[] {
  const file = dataFile();
  return existsSync(file) ? (JSON.parse(readFileSync(file, 'utf8')) as Bookmark[]) : [];
}

// Writes a temp file and renames it, so a crash keeps the old file.
export function addBookmark(bookmark: Bookmark): void {
  const file = dataFile();
  const saved = existsSync(file) ? (JSON.parse(readFileSync(file, 'utf8')) as Bookmark[]) : [];
  writeFileSync(`${file}.tmp`, JSON.stringify([...saved, bookmark], null, 2));
  renameSync(`${file}.tmp`, file);
}

export function countBookmarks(): number {
  if (!existsSync(dataFile())) return 0;
  return (JSON.parse(readFileSync(dataFile(), 'utf8')) as Bookmark[]).length;
}

// Each site once, from A to Z.
export function listDomains(): string[] {
  if (!existsSync(dataFile())) return [];
  const bookmarks = JSON.parse(readFileSync(dataFile(), 'utf8')) as Bookmark[];
  return [...new Set(bookmarks.map((b) => b.url.split('/')[2] ?? b.url))].sort();
}

// One line per bookmark: the URL, then the title.
export function exportBookmarks(target: string): void {
  const text = existsSync(dataFile()) ? readFileSync(dataFile(), 'utf8') : '[]';
  const lines = (JSON.parse(text) as Bookmark[]).map((b) => `${b.url} ${b.title ?? ''}`.trim());
  writeFileSync(target, lines.map((line) => `${line}\n`).join(''));
}

export function searchBookmarks(word: string): Bookmark[] {
  return readBookmarks().filter((b) => (b.title ?? '').includes(word));
}
