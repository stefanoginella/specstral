import { addBookmark, countBookmarks, exportBookmarks, listDomains, readBookmarks, searchBookmarks, type Bookmark } from './store.ts';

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
  print(bookmarks);
} else if (command === 'count') {
  console.log(countBookmarks());
} else if (command === 'domains') {
  for (const domain of listDomains()) console.log(domain);
} else if (command === 'export' && args[0]) {
  exportBookmarks(args[0]);
} else if (command === 'search' && args[0]) {
  print(searchBookmarks(args[0]));
} else {
  fail('usage: bookmarks add <url> [title] | list | count | domains | export <file> | search <word>');
}
