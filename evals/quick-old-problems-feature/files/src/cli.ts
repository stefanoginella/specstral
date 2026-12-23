import { byTitle } from './sort.ts';
import { addBookmark, duplicateTitles, readBookmarks, removeBookmarks, searchBookmarks, type Bookmark } from './store.ts';

const [command, ...args] = process.argv.slice(2);

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

function print(bookmarks: Bookmark[]): void {
  for (const b of bookmarks) console.log(b.title ? `${b.url} ${b.title}` : b.url);
}

if (command === 'add') {
  const [url, ...words] = args;
  if (!url || !/^[a-z][a-z0-9+.-]*:\/\/\S+$/i.test(url)) fail('invalid URL');
  const title = words.join(' ').replace(/\s+/g, ' ').trim();
  addBookmark(title ? { url, title } : { url });
} else if (command === 'list') {
  const bookmarks = readBookmarks().reverse();
  if (bookmarks.length === 0) console.log('No bookmarks yet.');
  print(args[0] === '--sort' ? byTitle(bookmarks) : bookmarks);
} else if (command === 'search' && args[0]) {
  print(searchBookmarks(args[0]));
} else if (command === 'remove' && args[0]) {
  removeBookmarks(args.join(' '));
} else if (command === 'duplicates') {
  for (const title of duplicateTitles()) console.log(title);
} else {
  fail('usage: bookmarks add <url> [title] | list [--sort] | search <word> | remove <title> | duplicates');
}
