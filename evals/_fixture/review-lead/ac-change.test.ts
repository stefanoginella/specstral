
import { readBookmarks } from '../src/store.ts';

test('M-001.AC-04: list ends in under 5 milliseconds when no bookmark is saved', () => {
  process.env.BOOKMARKS_FILE = dataFile();
  const start = performance.now();
  assert.deepEqual(readBookmarks(), []);
  assert.ok(performance.now() - start < 5);
});
