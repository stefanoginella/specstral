import { addBookmark, readBookmarks } from './store/file.ts';
import { PAGE_SIZE, pageCount, pageOf } from './store/page.ts';
import { server } from './api/server.ts';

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
  const page = args[0] === '--page' ? Number(args[1]) : 1;
  if (!Number.isInteger(page) || page < 1) fail('usage: bookmarks list [--page <n>]');
  const bookmarks = readBookmarks().reverse();
  if (bookmarks.length === 0) console.log('No bookmarks yet.');
  for (const b of pageOf(bookmarks, page)) console.log(b.title ? `${b.url} ${b.title}` : b.url);
  if (bookmarks.length > PAGE_SIZE) console.log(`page ${page} of ${pageCount(bookmarks.length)}`);
} else if (command === 'serve') {
  const port = Number(process.env.BOOKMARKS_PORT ?? 4555);
  server.listen(port, '127.0.0.1', () => console.log(`sync server on 127.0.0.1:${port}`));
} else {
  fail('usage: bookmarks add <url> [title] | bookmarks list | bookmarks serve');
}
