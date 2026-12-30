import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { CORRECTNESS, EMPTY_TITLE, MERGER, PATH_READ, RESULTS, SECURITY, defect, listed, read, review, reviewProject, saved, tree, type Block } from './helpers.ts';

// The finding files of a step with saved groups (M-049.AC-03,
// .specstral/architecture/finding-groups.md ## State and files).

const FOLDER = `${RESULTS}/M-001`;

// F-01, F-03, and F-04 are one defect in the words of three reports, on three lines; F-02 is another defect.
const FIRST: Block = { ...EMPTY_TITLE, confidence: 'low' };
const SECOND: Block = {
  ...EMPTY_TITLE,
  lens: 'data/API contract',
  location: 'src/store.ts:5',
  quote: 'title: string',
  'bug class': 'type-hole',
  confidence: 'low',
  description: 'a call with one argument stores the word undefined',
  rationale: 'the type asks for a title, and nothing checks it at runtime, src/store.ts:5 "title: string"',
};
const THIRD: Block = {
  ...PATH_READ,
  location: 'src/store.ts:7',
  quote: 'JSON.stringify(items)',
  'bug class': 'unchecked-input',
  severity: 'Medium',
  description: 'the file items.json gets a made-up title',
  'threat model': 'a script that calls add; the items file; that each caller gives a title',
  rationale: 'the joined text goes to the file, src/store.ts:7 "JSON.stringify(items)"',
};

const parts = (block: Block) => (['lens', 'location', 'quote', 'bug class', 'severity', 'description', 'threat model', 'rationale'] as const).flatMap((f) => (block[f] === undefined ? [] : [block[f]]));

// The text of the main file per finding: its own part, then one part per heading with a number.
function sections(text: string): Record<string, string> {
  const [own = '', ...others] = text.split(/^(?=# F-\d+$)/m).filter((part) => part !== '');
  return Object.fromEntries([own, ...others].map((part) => [/^# (F-\d+)$/m.exec(part)?.[1] ?? 'none', part]));
}

function holds(text: string | undefined, all: string[], where: string): void {
  assert.ok(text !== undefined, `no part ${where}`);
  for (const part of all) assert.ok(text.includes(part), `${where} lacks: ${part}\n${text}`);
}

function grouped(): { root: string; before: Record<string, string> } {
  const root = reviewProject();
  saved(root, CORRECTNESS, review([FIRST, PATH_READ]));
  saved(root, SECURITY, review([SECOND, THIRD]));
  const before = tree(join(root, FOLDER));
  assert.equal(saved(root, MERGER, 'group: F-04, F-01, F-03\n'), 'saved: F-01 with F-03, F-04');
  return { root, before };
}

test('M-049.AC-03: the file of the main finding holds the full text of each finding of its group under its own number', () => {
  const { root, before } = grouped();
  const text = read(root, `${FOLDER}/F-01.md`);
  const found = sections(text);
  assert.deepEqual(Object.keys(found), ['F-01', 'F-03', 'F-04']);
  holds(found['F-01'], parts(FIRST), 'F-01');
  holds(found['F-03'], parts(SECOND), 'F-03');
  holds(found['F-04'], parts(THIRD), 'F-04');
  // At the top, above the first report.
  assert.match(text.split('\n## ')[0]!, /^- group: F-01, F-03, F-04$/m);
  for (const line of before['F-01.md']!.split('\n')) assert.ok(found['F-01']!.includes(line), `the own text lost: ${line}`);
});

test('M-049.AC-03: the file of each other finding stays as it was, also of one in no group', () => {
  const { root, before } = grouped();
  const after = tree(join(root, FOLDER));
  assert.deepEqual(Object.keys(after).sort(), Object.keys(before).sort());
  for (const file of ['F-02.md', 'F-03.md', 'F-04.md']) assert.equal(after[file], before[file], file);
  assert.notEqual(after['F-01.md'], before['F-01.md']);
});

test('M-049.AC-03: no finding file of a group holds the confidence of a reviewer', () => {
  const { root } = grouped();
  for (const [file, text] of Object.entries(tree(join(root, FOLDER)))) {
    if (file.endsWith('.md')) assert.doesNotMatch(text, /confidence|\blow\b/i, file);
  }
});

test('M-049.AC-03: "No groups." changes no finding file', () => {
  const root = reviewProject();
  saved(root, CORRECTNESS, review([FIRST, SECOND]));
  const before = tree(join(root, FOLDER));
  assert.equal(saved(root, MERGER, 'No groups.\n'), 'saved: no groups');
  const after = tree(join(root, FOLDER));
  assert.deepEqual({ ...after, 'state.json': '' }, { ...before, 'state.json': '' });
});

test('M-049.AC-03: a finding of a group that comes back in a later step gets its new text in its own file and in the file of the main finding', () => {
  const { root } = grouped();
  const again: Block = { ...SECOND, severity: 'High', rationale: 'the fix changed only serve(), so a call with one argument still stores the word' };
  assert.equal(saved(root, ['M-001', 'review-2', 'reviewer', 'combined'], review([again])), 'again: F-03');
  const own = read(root, `${FOLDER}/F-03.md`);
  holds(own, [SECOND.rationale!, again.rationale!, 'review-2'], 'F-03.md');
  assert.doesNotMatch(own, /^# F-0[14]$/m);
  const text = read(root, `${FOLDER}/F-01.md`);
  const main = sections(text);
  assert.deepEqual(Object.keys(main), ['F-01', 'F-03', 'F-04']);
  holds(main['F-03'], [SECOND.rationale!, again.rationale!, 'review-2'], 'F-03 in F-01.md');
  holds(main['F-04'], parts(THIRD), 'F-04 in F-01.md');
  // The main finding does not change, although F-03 has the higher severity now.
  assert.match(text, /^- group: F-01, F-03, F-04$/m);
});

test('M-049.AC-03: a main finding that comes back in a later step keeps the texts of its group in its file', () => {
  const { root } = grouped();
  const again: Block = { ...FIRST, rationale: 'add() still turns a missing title into a word' };
  assert.equal(saved(root, ['M-001', 'review-2', 'reviewer', 'combined'], review([again])), 'again: F-01');
  const text = read(root, `${FOLDER}/F-01.md`);
  const main = sections(text);
  assert.match(text, /^- group: F-01, F-03, F-04$/m);
  holds(main['F-01'], [FIRST.rationale!, again.rationale!], 'F-01');
  holds(main['F-03'], parts(SECOND), 'F-03');
  holds(main['F-04'], parts(THIRD), 'F-04');
});

test('M-049.AC-03: a credential in a finding of a group or in a rotate: line of the merger is [redacted] in each file and output', () => {
  // An invented value, joined from parts so that no line holds a whole one.
  const canary = ['sk', '_live_', 'CNRYzzQ1', 'xQ2xQ3xQ', '4xQ5xQ6x'].join('');
  const root = reviewProject();
  const outputs = [
    saved(root, CORRECTNESS, review([defect('class-1'), defect('class-2', { description: `the key ${canary} is readable`, rationale: `a request returns ${canary}` })])),
    saved(root, MERGER, `group: F-01, F-02\nrotate: SHOP_TOKEN (seen in curl with ${canary})\n`),
  ];
  assert.equal(outputs[1], 'saved: F-01 with F-02');
  outputs.push(listed(root).join('\n'));
  const files = tree(join(root, FOLDER));
  holds(sections(files['F-01.md']!)['F-02'], ['the key [redacted] is readable', 'a request returns [redacted]'], 'F-02 in F-01.md');
  assert.match(outputs[2]!, /\nrotate: SHOP_TOKEN \(seen in [^\n]*\[redacted\]/);
  for (const [where, text] of [...Object.entries(files), ...outputs.map((text, i) => [`output ${i}`, text] as const)]) {
    for (let i = 0; i + 6 <= canary.length; i++) assert.equal(text.includes(canary.slice(i, i + 6)), false, `${where} holds a part of an invented credential`);
  }
});
