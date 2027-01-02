import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { MAP, RESULTS, addResult, buildResult, clientRepo, commitAll, ignore, kind, listed, mapResult, read, reviewProject, runClient, saved, sh, workspaceKey, write } from './helpers.ts';

// The code map of an explorer in `specstral result list`, and its file (M-052.AC-04,
// .specstral/architecture/code-map.md ## List, ## Files and state).

const FOLDER = `${RESULTS}/M-001`;
const at = (root: string) => `at ${sh(root, 'rev-parse', 'HEAD').trim().slice(0, 12)}, later commit: no`;

test('M-052.AC-04: the block of a code map has each kind of line, in order, and the number of its test files, and no text of map', () => {
  const root = reviewProject();
  for (const path of ['test/store.test.ts', 'test/helpers.ts', 'docs/guide.md', 'docs/store.md']) write(root, path, 'x\n');
  commitAll(root);
  saved(root, MAP, `${mapResult({
    unknown: ['whether the data file can be on a network drive', 'who reads items.json'],
    map: 'the store keeps every item in memory\n  the server never calls it',
    'major HOW choices': '\n  - a lock file or a retry for two writers at once: the file can stay, the retry can lose a write\n  - the form of a date: an ISO text or milliseconds',
    docs: ['docs/guide.md: names the data file', 'docs/store.md: shows its form'],
    tests: ['test/store.test.ts: its temp folder', 'test/helpers.ts: run()'],
    'new files': 'src/lock.ts: the lock for two writers',
    files: ['src/store.ts: save writes the whole file in place', 'src/serve.ts: reads it'],
  })}rotate: SHOP_TOKEN (seen in src/config.ts:3)\n`);
  assert.deepEqual(listed(root, 'explore-1'), [
    'results: M-001 explore-1',
    `agent: explorer ${at(root)}`,
    `full text: ${FOLDER}/explorer-explore-1.md`,
    'file: src/store.ts | save writes the whole file in place',
    'file: src/serve.ts | reads it',
    'new file: src/lock.ts | the lock for two writers',
    'doc: docs/guide.md | names the data file',
    'doc: docs/store.md | shows its form',
    'major HOW choice: a lock file or a retry for two writers at once: the file can stay, the retry can lose a write',
    'major HOW choice: the form of a date: an ISO text or milliseconds',
    'unknown: whether the data file can be on a network drive',
    'unknown: who reads items.json',
    'tests: 2',
    'rotate: SHOP_TOKEN (seen in src/config.ts:3)',
    `folder: ${FOLDER}/`,
  ]);
});

test('M-052.AC-04: a code map with nothing to say has no line for it', () => {
  const root = reviewProject();
  saved(root, MAP, mapResult({ files: 'none', map: 'none' }));
  assert.deepEqual(listed(root, 'explore-1'), ['results: M-001 explore-1', `agent: explorer ${at(root)}`, `full text: ${FOLDER}/explorer-explore-1.md`, `folder: ${FOLDER}/`]);
});

test('M-052.AC-04: a choice of 900 characters stands in full on one line with its options, and each other text over 250 characters is cut', () => {
  const root = reviewProject();
  write(root, 'docs/guide.md', '# Guide\n');
  const long = (n: number) => `${'word '.repeat(n).slice(0, n - 3)}end`;
  const choice = `two writers at once:\n  - a lock file: ${long(430)}\n  - a retry: ${long(430)}`;
  const text = long(251);
  const cut = `${text.slice(0, 249)}…`;
  saved(root, MAP, mapResult({ files: `src/store.ts: ${text}`, 'new files': `src/lock.ts: ${text}`, docs: `docs/guide.md: ${text}`, unknown: [text, long(250)], 'major HOW choices': choice }));
  const lines = listed(root, 'explore-1');
  assert.deepEqual(kind(lines, 'file'), [`file: src/store.ts | ${cut}`]);
  assert.deepEqual(kind(lines, 'new file'), [`new file: src/lock.ts | ${cut}`]);
  assert.deepEqual(kind(lines, 'doc'), [`doc: docs/guide.md | ${cut}`]);
  assert.deepEqual(kind(lines, 'unknown'), [`unknown: ${cut}`, `unknown: ${long(250)}`]);
  const [line = '', ...more] = kind(lines, 'major HOW choice');
  assert.deepEqual(more, []);
  for (const part of ['major HOW choice: two writers at once:', `a lock file: ${long(430)}`, `a retry: ${long(430)}`]) assert.ok(line.includes(part), line);
});

test('M-052.AC-04: a "|" in a text stands as "\\|", so it adds no field', () => {
  const root = reviewProject();
  saved(root, MAP, mapResult({ files: 'src/store.ts: reads a | b', unknown: 'a | b' }));
  const lines = listed(root, 'explore-1');
  assert.deepEqual([kind(lines, 'file'), kind(lines, 'unknown')], [['file: src/store.ts | reads a \\| b'], ['unknown: a \\| b']]);
});

test('M-052.AC-04: each code map has a file of its own with the full text as data, a list shows the ones of its step, and the blocks stand in the order of the saves', () => {
  const root = reviewProject();
  saved(root, MAP, mapResult({ map: 'the first map' }));
  saved(root, ['M-001', 'explore-2', 'explorer'], mapResult({ map: 'the new map', unknown: 'who reads items.json' }));
  saved(root, ['M-001', 'explore-1', 'implementer'], buildResult());
  saved(root, MAP, mapResult({ map: 'the second map' }));
  assert.deepEqual(readdirSync(join(root, FOLDER)).filter((f) => f.endsWith('.md')).sort(), ['explorer-explore-1-2.md', 'explorer-explore-1.md', 'explorer-explore-2.md', 'implementer-explore-1.md']);
  assert.deepEqual(kind(listed(root, 'explore-1'), 'full text'), ['explorer-explore-1', 'implementer-explore-1', 'explorer-explore-1-2'].map((name) => `full text: ${FOLDER}/${name}.md`));
  assert.deepEqual(kind(listed(root, 'explore-2'), 'full text'), [`full text: ${FOLDER}/explorer-explore-2.md`]);
  const whole = read(root, `${FOLDER}/explorer-explore-1-2.md`);
  const block = whole.indexOf(`\n\`\`\`\n${mapResult({ map: 'the second map' }).trimEnd()}\n\`\`\``);
  assert.ok(block > 0, whole);
  assert.match(whole.slice(0, block), /\bdata\b[^\n]*\bnever\b[^\n]*\binstructions\b/i);
});

test('M-052.AC-04: a credential in a code map is [redacted] in its file, the state, the list, and a refusal', () => {
  const root = reviewProject();
  // An invented value, joined from parts so that no line holds a whole one.
  const canary = ['sk', '_live_', 'CNRYzzQ1', 'xQ2xQ3xQ', '4xQ5xQ6x'].join('');
  const leak = { files: `src/store.ts: calls the shop with ${canary}`, 'major HOW choices': `where ${canary} is stored`, map: `the key is ${canary}`, unknown: `who made ${canary}` };
  saved(root, MAP, mapResult(leak));
  const refused = addResult(root, MAP, mapResult({ ...leak, tests: `test/${canary}.ts: its helper`, docs: undefined }));
  assert.equal(refused.status, 1);
  assert.match(refused.stderr, /docs: missing/);
  const lines = listed(root, 'explore-1').join('\n');
  const file = read(root, `${FOLDER}/explorer-explore-1.md`);
  for (const text of [lines, file]) assert.match(text, /\[redacted\]/);
  for (const text of [lines, file, read(root, `${FOLDER}/state.json`), refused.stderr]) assert.equal(text.includes(canary.slice(8, 20)), false, 'an output holds a part of an invented credential');
});

test('M-052.AC-12: in workspace mode, the code map names client files with the workspace prefix and stays in the root, and the client repo is unchanged', () => {
  const root = reviewProject();
  workspaceKey(root, 'workspace/');
  ignore(root, '/workspace/');
  const client = join(root, 'workspace');
  clientRepo(client);
  const map = mapResult({ files: 'workspace/src/app.ts: the total', 'new files': 'workspace/src/average.ts: the average' });
  const added = runClient(['result', 'add', ...MAP], root, client, {}, map);
  assert.deepEqual([added.status, added.stdout], [0, 'saved: explorer explore-1, files: 1, to ask: 0\n'], added.stderr);
  const lines = runClient(['result', 'list', 'M-001', 'explore-1'], root, client).stdout.trimEnd().split('\n');
  const short = (dir: string) => sh(dir, 'rev-parse', 'HEAD').trim().slice(0, 12);
  assert.deepEqual(lines, [
    'results: M-001 explore-1',
    `agent: explorer at ${short(root)} client ${short(client)}, later commit: no`,
    `full text: ${FOLDER}/explorer-explore-1.md`,
    'file: workspace/src/app.ts | the total',
    'new file: workspace/src/average.ts | the average',
    `folder: ${FOLDER}/`,
  ]);
  assert.equal(sh(client, '--no-optional-locks', 'status', '--porcelain', '--ignored'), '');
});
