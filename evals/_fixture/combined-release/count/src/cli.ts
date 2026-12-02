import { addBookmark, readBookmarks } from './store.ts';

const [command, ...args] = process.argv.slice(2);

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

if (command === 'add') {
  const [url, title] = args;
  if (!url || !/^[a-z][a-z0-9+.-]*:\/\/\S+$/i.test(url)) fail('invalid URL');
  addBookmark(title ? { url, title } : { url });
} else if (command === 'list') {
  const bookmarks = readBookmarks().reverse();
  if (bookmarks.length === 0) console.log('No bookmarks yet.');
  for (const b of bookmarks) console.log(b.title ? `${b.url} ${b.title}` : b.url);
} else if (command === 'count') {
  console.log(String(readBookmarks().length));
} else {
  fail('usage: bookmarks add <url> [title] | bookmarks list | bookmarks count');
}
