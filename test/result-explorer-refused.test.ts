import { test } from 'node:test';
import assert from 'node:assert/strict';
import { symlinkSync } from 'node:fs';
import { basename, join } from 'node:path';
import { MAP, clientRepo, ignore, mapResult, refusedForm, saved, seededResults, tempDir, workspaceKey, write } from './helpers.ts';

// `specstral result add <ID> <step> explorer` refuses a code map with a wrong form or a wrong path, names each
// problem, and saves nothing (M-052.AC-03, .specstral/architecture/code-map.md ## Form).

const FIELDS = ['files', 'new files', 'tests', 'docs', 'major HOW choices', 'map', 'unknown'];
const PATHS = ['files', 'tests', 'docs'];
const lineOf = (text: string, start: string): number => text.split('\n').findIndex((l) => l.startsWith(start)) + 1;

test('M-052.AC-03: a code map without one of its fields, or with a field that has no value, is refused, and the line names the field', () => {
  const root = seededResults();
  for (const field of FIELDS) for (const value of [undefined, '']) refusedForm(root, MAP, mapResult({ [field]: value }), [`${field}: missing`]);
});

test('M-052.AC-03: a field that is given twice by its name is refused, with an entry or none in each of the two places', () => {
  const root = seededResults();
  for (const field of FIELDS) {
    const entry = [...PATHS, 'new files'].includes(field) ? 'src/store.ts: save writes the file' : 'who writes the data file';
    const below = `\n  - ${entry}`;
    for (const [first, second] of [[entry, ` ${entry}`], ['none', ` ${entry}`], [entry, ' none'], [below, below]] as const) refusedForm(root, MAP, `${mapResult({ [field]: first })}${field}:${second}\n`, [`${field}: given twice`]);
  }
});

test('M-052.AC-03: a map: below the text of the first one is given twice too', () => {
  const root = seededResults();
  refusedForm(root, MAP, mapResult({ map: 'the store holds the items\n  map: the server reads files' }), ['map: given twice']);
});

test('M-052.AC-03: "none" beside an entry is refused with the number of entries', () => {
  const root = seededResults();
  refusedForm(root, MAP, mapResult({ files: ['src/store.ts: a', 'none', 'src/serve.ts: b'] }), ['files: none beside 2 entries']);
  refusedForm(root, MAP, mapResult({ unknown: ['none', 'whether the file can be on a network drive'] }), ['unknown: none beside 1 entry']);
});

test('M-052.AC-03: "none" with more text is refused in each field but map', () => {
  const root = seededResults();
  for (const field of FIELDS.filter((f) => f !== 'map')) refusedForm(root, MAP, mapResult({ [field]: 'none, all of it is new' }), [`${field}, entry 1: starts with "none": write only none, or the item`]);
  saved(root, MAP, mapResult({ map: 'none, all of it is new' }));
});

test('M-052.AC-03: a line that belongs to no field is refused with its line number in stdin', () => {
  const root = seededResults();
  refusedForm(root, MAP, `Here is the code map.\n${mapResult()}`, ['line 1: belongs to no field']);
  const late = 'The store is small.';
  const middle = mapResult().replace('unknown:', `${late}\nunknown:`);
  refusedForm(root, MAP, middle, [`line ${lineOf(middle, late)}: belongs to no field`]);
  const fenced = `\`\`\`\n${mapResult()}${late}\n\`\`\`\n`;
  refusedForm(root, MAP, fenced, [`line ${lineOf(fenced, late)}: belongs to no field`]);
});

test('M-052.AC-03: an entry with no path or no text is refused with the number of its entry', () => {
  const root = seededResults();
  for (const field of [...PATHS, 'new files']) {
    refusedForm(root, MAP, mapResult({ [field]: 'src/store.ts' }), [`${field}, entry 1: is not "<path>: <text>"`]);
    refusedForm(root, MAP, mapResult({ [field]: ['src/store.ts: save', 'src/store.ts:'] }), [`${field}, entry 2: is not "<path>: <text>"`]);
  }
});

test('M-052.AC-03: a path in files, tests, or docs that is no file of the project is refused with its entry and the path', () => {
  const root = seededResults();
  for (const field of PATHS) refusedForm(root, MAP, mapResult({ [field]: ['src/store.ts: save', 'src/sotre.ts: save'] }), [`${field}, entry 2: src/sotre.ts is no file of the project`]);
});

test('M-052.AC-03: a folder, an absolute path, a path with a line number, and a path that leads out of the project, also through a link, are no file of the project', () => {
  const root = seededResults();
  const outside = tempDir();
  write(outside, 'store.ts', '// outside\n');
  symlinkSync(join(outside, 'store.ts'), join(root, 'src/linked.ts'));
  symlinkSync(outside, join(root, 'linked'));
  for (const path of ['src', 'src/', join(root, 'src/store.ts'), 'src/store.ts:6', `../${basename(outside)}/store.ts`, 'src/linked.ts', 'linked/store.ts']) refusedForm(root, MAP, mapResult({ files: `${path}: save` }), [`files, entry 1: ${path} is no file of the project`]);
});

test('M-052.AC-03: all problems of a code map are named in one refusal, the wrong paths too', () => {
  const text = `Done.\n${mapResult({ files: ['src/sotre.ts: save', 'src/serve.ts'], docs: undefined, tests: 'test/store.test.ts: its temp folder' })}map: again\n`;
  refusedForm(seededResults(), MAP, text, [
    'line 1: belongs to no field',
    'files, entry 1: src/sotre.ts is no file of the project',
    'files, entry 2: is not "<path>: <text>"',
    'tests, entry 1: test/store.test.ts is no file of the project',
    'docs: missing',
    'map: given twice',
  ]);
});

test('M-052.AC-03, M-052.AC-12: in workspace mode, a file of the client repo needs the workspace prefix, and the line says so', () => {
  const root = seededResults();
  workspaceKey(root, 'workspace/');
  ignore(root, '/workspace/');
  clientRepo(join(root, 'workspace'));
  refusedForm(root, MAP, mapResult({ files: ['workspace/src/app.ts: the total', 'src/app.ts: the total'], tests: 'workspace/test/app.test.ts: its helper' }), [
    'files, entry 2: src/app.ts is no file of the project or of the client repo, whose files start with workspace/',
    'tests, entry 1: workspace/test/app.test.ts is no file of the project or of the client repo, whose files start with workspace/',
  ]);
});
