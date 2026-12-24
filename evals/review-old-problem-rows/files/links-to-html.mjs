// Writes the links of a text file, one "<url> <title>" per line, as an HTML page.
// Usage: node scripts/links-to-html.mjs <links.txt> [--sort] [--out <page.html>]
import { readFileSync, renameSync, writeFileSync } from 'node:fs';

const [input, ...options] = process.argv.slice(2);
const at = options.indexOf('--out');
const out = at > 0 ? options[at + 1] : 'links.html';

const lines = readFileSync(input, 'utf8').split('\n').slice(0, -1);
if (options.includes('--sort')) {
  lines.sort();
  writeFileSync(input, `${lines.join('\n')}\n`);
}

const items = lines.map((line) => {
  const [url, ...words] = line.split(' ');
  const title = words.join(' ') || url;
  const id = title.toLowerCase().replace(/\W+/g, '-');
  return `<li id="${id}"><a href="${url}">${title}</a></li>`;
});

writeFileSync(`${out}.tmp`, `<ul>\n${items.join('\n')}\n</ul>\n`);
renameSync(`${out}.tmp`, out);
console.log(`Wrote ${items.length} links to ${out}`);
