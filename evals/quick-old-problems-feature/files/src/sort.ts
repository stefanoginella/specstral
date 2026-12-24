import type { Bookmark } from './store.ts';

// The bookmarks by title, or by URL for one without a title, from A to Z.
export function byTitle(bookmarks: Bookmark[]): Bookmark[] {
  const key = (b: Bookmark) => b.title ?? b.url;
  return [...bookmarks].sort((a, b) => (key(a) < key(b) ? -1 : 1));
}
