import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { MAP, ROOT, addResult, kind, listed, mapResult, read, reviewProject, reviewQuick, saved, write } from './helpers.ts';

// `specstral result add <ID> <step> explorer` saves one code map and prints one line with its two numbers
// (M-052.AC-02, .specstral/architecture/code-map.md ## Verb, ## Form).

test('M-052.AC-02: the line counts the files to change and the points for the user, and no entry of another field', () => {
  const root = reviewProject();
  write(root, 'test/store.test.ts', '// the store\n');
  write(root, 'docs/guide.md', '# Guide\n');
  const map = mapResult({
    files: ['src/store.ts: save writes the whole file in place', 'src/serve.ts: reads the file of the store'],
    'new files': 'src/lock.ts: the lock for two writers',
    tests: 'test/store.test.ts: its temp folder',
    docs: 'docs/guide.md: names the data file',
    'major HOW choices': ['a lock file or a retry for two writers at once', 'the form of a saved date: an ISO text or milliseconds', 'a new dependency for the lock, or own code'],
    unknown: 'whether the data file can be on a network drive',
  });
  assert.equal(saved(root, MAP, map), 'saved: explorer explore-1, files: 2, to ask: 3');
});

test('M-052.AC-02: "none" is a value of each field and counts nothing, so both numbers stand there at 0', () => {
  assert.equal(saved(reviewProject(), MAP, mapResult({ files: 'none', map: 'none' })), 'saved: explorer explore-1, files: 0, to ask: 0');
});

test('M-052.AC-02: entries below a field name count one each, and the options below a choice that starts beside the name are parts of it', () => {
  const root = reviewProject();
  const map = mapResult({
    files: '\n  - src/store.ts: save writes the whole file\n    in place\n  - src/serve.ts: reads it',
    'major HOW choices': 'two writers at once:\n  - a lock file: it can stay after a crash\n  - a retry: it can lose a write',
  });
  assert.equal(saved(root, MAP, map), 'saved: explorer explore-1, files: 2, to ask: 1');
  assert.deepEqual(kind(listed(root, 'explore-1'), 'file'), ['file: src/store.ts | save writes the whole file in place', 'file: src/serve.ts | reads it']);
});

test('M-052.AC-02: the text of map takes indented lines, and can start with the word none', () => {
  const root = reviewProject();
  assert.equal(saved(root, MAP, mapResult({ map: 'none of the parts calls another one:\n  - the store holds the items\n  the server reads files' })), 'saved: explorer explore-1, files: 1, to ask: 0');
});

test('M-052.AC-02: a path ends at the first colon with a space after it, and can stand in backticks', () => {
  const root = reviewProject();
  write(root, 'src/a:b.ts', '// a colon in the name\n');
  const map = mapResult({ files: ['src/a:b.ts: the parser: it splits at a colon', '`src/store.ts`: save writes the file'] });
  assert.equal(saved(root, MAP, map), 'saved: explorer explore-1, files: 2, to ask: 0');
  assert.equal(kind(listed(root, 'explore-1'), 'file')[0], 'file: src/a:b.ts | the parser: it splits at a colon');
});

test('M-052.AC-02: a file that is not committed yet is an existing file, and a new file needs none', () => {
  const root = reviewProject();
  write(root, 'src/draft.ts', '// not committed\n');
  assert.equal(saved(root, MAP, mapResult({ files: 'src/draft.ts: goes on', 'new files': 'src/not-there-yet.ts: the lock' })), 'saved: explorer explore-1, files: 1, to ask: 0');
});

test('M-052.AC-02: the code map of a quick is saved under the ID of the quick', () => {
  const root = reviewProject();
  reviewQuick(root);
  assert.equal(saved(root, ['Q-001', 'explore-1', 'explorer'], mapResult()), 'saved: explorer explore-1, files: 1, to ask: 0');
  assert.deepEqual(kind(listed(root, 'explore-1', 'Q-001'), 'full text'), ['full text: .specstral/.local/results/Q-001/explorer-explore-1.md']);
});

test('M-052.AC-02: the example of the code map in ## Return of the explorer file is a code map that the command saves, with the numbers of its entries', () => {
  const section = read(ROOT, 'plugin/agents/explorer.md').split('\n## Return\n')[1]!.split('\n## ')[0]!;
  const example = [...section.matchAll(/\n```\n([\s\S]*?\n)```\n/g)].map((m) => m[1]!).find((text) => /^files:/m.test(text) && /^map:/m.test(text));
  assert.ok(example, 'explorer.md ## Return has no example of a code map');
  // The paths of the example exist in the sample project that it is about.
  const root = reviewProject();
  for (const [, path] of example.matchAll(/^(?:\s*- |files: |tests: |docs: )`?([\w./-]+\.\w+)`?: /gm)) if (!existsSync(join(root, path!))) write(root, path!, 'x\n');
  const out = saved(root, MAP, example);
  const lines = listed(root, 'explore-1');
  assert.ok(kind(lines, 'file').length > 0, example);
  assert.equal(out, `saved: explorer explore-1, files: ${kind(lines, 'file').length}, to ask: ${kind(lines, 'major HOW choice').length}`);
});

test('M-052.AC-02: an argument after the agent, and --checks, are usage errors, and save nothing', () => {
  const root = reviewProject();
  for (const extra of [['combined'], ['--checks', 'F-01']]) {
    const result = addResult(root, [...MAP, ...extra], mapResult());
    assert.equal(result.status, 2, result.stderr);
    assert.equal(result.stdout, '');
    assert.match(result.stderr, /^usage: /);
  }
  saved(root, MAP, mapResult());
  assert.equal(kind(listed(root, 'explore-1'), 'agent').length, 1);
});
