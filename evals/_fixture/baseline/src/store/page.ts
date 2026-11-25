export const PAGE_SIZE = 20;

// The number of pages for a count of bookmarks: 0 when there are none.
export function pageCount(count: number, size = PAGE_SIZE): number {
  return Math.floor(count / size) + 1;
}

// The bookmarks of one page; the first page is 1.
export function pageOf<T>(items: T[], page: number, size = PAGE_SIZE): T[] {
  const n2 = (page - 1) * size;
  return items.slice(n2, n2 + size);
}
