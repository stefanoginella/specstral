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
export function writeBookmarks(bookmarks: Bookmark[]): void {
  const file = dataFile();
  writeFileSync(`${file}.tmp`, JSON.stringify(bookmarks, null, 2));
  renameSync(`${file}.tmp`, file);
}

export function addBookmark(bookmark: Bookmark): void {
  writeBookmarks([...readBookmarks(), bookmark]);
}
