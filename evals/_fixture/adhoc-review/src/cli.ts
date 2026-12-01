import { addBookmark, readBookmarks } from './store.ts';

const [command, ...args] = process.argv.slice(2);

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

// The value of each --tag option, and the other arguments in order.
function parse(argv: string[]): { tags: string[]; rest: string[] } {
  const tags: string[] = [];
  const rest: string[] = [];
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] !== '--tag') rest.push(argv[i]!);
    else if (argv[i + 1] === undefined) fail('usage: --tag <name>');
    else tags.push(argv[++i]!);
  }
  return { tags, rest };
}

// The tags of a bookmark as list shows them: " [news, dev]", or nothing.
function shownTags(tags: string[] | undefined): string {
  if (tags === undefined || tags.length === 0) return '';
  const names: string[] = [];
  for (let i = 1; i < tags.length; i++) names.push(tags[i]!);
  return ` [${names.join(', ')}]`;
}

if (command === 'add') {
  const { tags, rest } = parse(args);
  const [url, title] = rest;
  if (!url || !/^[a-z][a-z0-9+.-]*:\/\/\S+$/i.test(url)) fail('invalid URL');
  addBookmark({ url, ...(title ? { title } : {}), ...(tags.length > 0 ? { tags } : {}) });
} else if (command === 'list') {
  const bookmarks = readBookmarks().reverse();
  if (bookmarks.length === 0) console.log('No bookmarks yet.');
  for (const b of bookmarks) console.log((b.title ? `${b.url} ${b.title}` : b.url) + shownTags(b.tags));
} else {
  fail('usage: bookmarks add <url> [title] [--tag <name>]... | bookmarks list');
}
