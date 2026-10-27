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

// Oldest first, in the order they were added. A missing or empty file holds no bookmarks.
export function readBookmarks(): Bookmark[] {
  const file = dataFile();
  const text = existsSync(file) ? readFileSync(file, 'utf8') : '';
  return text.trim() === '' ? [] : (JSON.parse(text) as Bookmark[]);
}

// Writes a temp file and renames it, so a crash keeps the old file.
export function addBookmark(bookmark: Bookmark): void {
  const file = dataFile();
  writeFileSync(`${file}.tmp`, JSON.stringify([...readBookmarks(), bookmark], null, 2));
  renameSync(`${file}.tmp`, file);
}
