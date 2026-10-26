import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseYaml, formatScalar } from '../src/yaml.ts';
import { parseDoc, parseConfig, findSection, contentLines, parseTable } from '../src/markdown.ts';
import { validateFrontmatter } from '../src/schema.ts';
import { discoverUnits } from '../src/project.ts';

const values = (text: string, maps = false) => Object.fromEntries(parseYaml(text, { maps }).fields.map((f) => [f.key, f.value]));
const errors = (text: string, maps = false) => parseYaml(text, { maps }).errors.map((e) => e.line);

test('the YAML subset accepts scalars, quoted strings, inline and block lists', () => {
  const text = [
    'id: M-001',
    'title: "Checkout: guest flow"',
    "note: 'it''s fine'",
    'tags: [a, "b, c", \'d\']',
    'empty: []',
    '# a comment',
    'changelog:',
    '  - "Added: guest checkout"',
    '  - plain item',
  ].join('\n');
  assert.deepEqual(values(text), {
    id: 'M-001',
    title: 'Checkout: guest flow',
    note: "it's fine",
    tags: ['a', 'b, c', 'd'],
    empty: [],
    changelog: ['Added: guest checkout', 'plain item'],
  });
  assert.deepEqual(errors(text), []);
});

test('blank and comment lines inside a block list or map are skipped', () => {
  assert.deepEqual(values('changelog:\n  - "Added: a"\n\n  # note\n  - "Fixed: b"\nid: x'), { changelog: ['Added: a', 'Fixed: b'], id: 'x' });
  assert.deepEqual(values('agents:\n  lean: opus medium\n\n  strict: opus high', true), { agents: { lean: 'opus medium', strict: 'opus high' } });
});

test('a UTF-8 BOM does not hide the frontmatter', () => {
  assert.equal(parseDoc('x.md', '\uFEFF---\nid: I-001\n---\n').fields[0]?.value, 'I-001');
});

test('the YAML subset accepts one level of nested maps only where maps are allowed', () => {
  const text = 'agents:\n  lean: opus medium\n  mechanical: sonnet medium\nversion_files: [package.json]';
  assert.deepEqual(values(text, true), { agents: { lean: 'opus medium', mechanical: 'sonnet medium' }, version_files: ['package.json'] });
  assert.deepEqual(errors(text, false), [2]);
  assert.deepEqual(errors('agents:\n  lean:\n    deep: x', true), [2, 3]);
});

test('the YAML subset rejects what it does not define', () => {
  for (const [text, line] of [
    ['title: a: b', 1],
    ['title: x #comment', 1],
    ['title:', 1],
    ['a: 1\na: 2', 2],
    ['  indented: x', 1],
    ['map: {a: b}', 1],
    ['anchor: &x y', 1],
    ['block: |', 1],
    ['list: [[a]]', 1],
    ['bad: "unclosed', 1],
    ['\tid: x', 1],
    ['just text', 1],
  ] as const) {
    assert.deepEqual(errors(text), [line], text);
  }
});

test('formatScalar quotes only when a plain value would not parse back', () => {
  assert.equal(formatScalar('building'), 'building');
  assert.equal(formatScalar('Added: thing'), '"Added: thing"');
  assert.equal(formatScalar('say "hi" #1'), '"say \\"hi\\" #1"');
});

test('frontmatter line numbers count from the top of the file', () => {
  const doc = parseDoc('x.md', '---\nid: I-001\ntitle: x: y\n---\n\n# Body\n');
  assert.equal(doc.fields[0]?.line, 2);
  assert.deepEqual(doc.yamlErrors.map((e) => e.line), [3]);
  assert.equal(doc.bodyStart, 4);
  assert.deepEqual(parseDoc('x.md', '---\nid: x\n').yamlErrors.map((e) => e.message), ['frontmatter has no closing "---"']);
  assert.equal(parseConfig('c.yaml', 'a: b\nc: d: e\n').yamlErrors[0]?.line, 2);
});

test('sections skip blank lines, HTML comments, subsections, and fenced headings', () => {
  const doc = parseDoc('x.md', [
    '---', 'id: Q-001', '---',
    '## Spec',
    'Goal text.',
    '<!-- guiding',
    'comment -->',
    '```',
    '## Not a heading',
    '```',
    '### Acceptance criteria',
    '',
    '- AC-01: ok, when x. <!-- inline -->',
    '## Route',
    'quick',
  ].join('\n'));
  const spec = findSection(doc, 'Spec');
  assert.ok(spec);
  assert.deepEqual(contentLines(doc, spec).map((l) => l.text), ['Goal text.', '```', '## Not a heading', '```']);
  const acs = findSection(doc, 'Acceptance criteria', 3, spec);
  assert.ok(acs);
  assert.deepEqual(contentLines(doc, acs), [{ text: '- AC-01: ok, when x.', line: 13 }]);
  assert.equal(findSection(doc, 'Not a heading'), undefined);
  assert.equal(findSection(doc, 'Acceptance criteria', 3, findSection(doc, 'Route')), undefined);
});

test('tables split cells and keep escaped pipes', () => {
  const doc = parseDoc('x.md', '## Decisions\n\n| ID | Decision | Why | Rejected alternative |\n|---|---|---|---|\n| D-01 | a \\| b | c | d |\n');
  const section = findSection(doc, 'Decisions');
  assert.ok(section);
  const table = parseTable(contentLines(doc, section));
  assert.deepEqual(table?.header, ['ID', 'Decision', 'Why', 'Rejected alternative']);
  assert.deepEqual(table?.rows, [{ cells: ['D-01', 'a | b', 'c', 'd'], line: 5 }]);
  assert.equal(parseTable([{ text: 'not a table', line: 1 }]), undefined);
});

test('the schema rejects unknown fields, missing fields, wrong shapes, and bad values', () => {
  const check = (kind: Parameters<typeof validateFrontmatter>[0], fm: string) =>
    validateFrontmatter(kind, parseDoc('f.md', `---\n${fm}\n---\n`), 'f.md').map((i) => i.message);
  assert.deepEqual(check('milestone', 'id: M-001\ntitle: a\ntype: feature\nrigor: lean\nstatus: planned'), []);
  assert.deepEqual(check('milestone', 'id: M-001\ntitle: a\ntype: feature\nrigor: lean\nstatus: planned\nowner: me'), [
    'unknown field "owner".',
  ]);
  assert.deepEqual(check('milestone', 'id: M-001\ntitle: a\ntype: feature\nrigor: lean\nstatus: defined'), [
    'missing field "uat".',
    'missing field "spec_hash".',
  ]);
  assert.deepEqual(check('quick', 'id: Q-001\ntitle: [a]\ntype: design\nrigor: max\nstatus: planned'), [
    '"title" must be a scalar.',
    'type: "design" is not one of feature, docs, guard.',
    'rigor: "max" is not one of lean, strict.',
  ]);
  assert.deepEqual(check('report', 'id: M-001\nchangelog:\n  - "Added: x"\n  - "New: y"'), [
    'changelog: "New: y" is not "<Type>: <one line>" with Type one of Added, Changed, Deprecated, Removed, Fixed, Security.',
  ]);
  assert.deepEqual(check('research', 'id: R-001\ntitle: a\ndate: 2026-02-30'), ['date: "2026-02-30" is not a YYYY-MM-DD date.']);
  assert.deepEqual(check('milestone', 'id: M-001\ntitle: a\ntype: feature\nrigor: lean\nstatus: building\nuat: no\nspec_hash: ' + 'a'.repeat(64) + '\nac_test_commits: [abc]'), [
    'ac_test_commits: "abc" is not "<commit> <hash12>".',
  ]);
  assert.deepEqual(validateFrontmatter('initiative', parseDoc('f.md', '# no frontmatter\n'), 'f.md').map((i) => i.message), ['no frontmatter.']);
});

test('the config schema checks keys, values, and agent roles', () => {
  const check = (text: string) => validateFrontmatter('config', parseConfig('config.yaml', text), 'config.yaml').map((i) => i.message);
  assert.deepEqual(check('default_branch: main\ndefault_rigor: lean\nversion_scheme: semver\nversion_files: [package.json]\nsandbox: none\nagents:\n  lean: opus medium\n  strict_deep: claude-opus-5-5 xhigh'), []);
  assert.deepEqual(check('colour: blue\nagents:\n  boss: opus high\n  lean: opus turbo'), [
    'unknown field "colour".',
    'agents.boss: unknown role; roles are lean, strict, strict_deep, mechanical.',
    'agents.lean: "opus turbo" is not "<model> <effort>" with effort one of low, medium, high, xhigh, max.',
  ]);
});

test('discovery finds units by folder and file names, and skips others', () => {
  const dir = mkdtempSync(join(tmpdir(), 'specstral-discover-'));
  const touch = (path: string) => {
    mkdirSync(join(dir, path, '..'), { recursive: true });
    writeFileSync(join(dir, path), '');
  };
  touch('initiatives/I-001-first/plan.md');
  touch('initiatives/I-001-first/milestones/M-002-two/spec.md');
  touch('initiatives/I-001-first/milestones/M-010-ten/spec.md');
  touch('initiatives/I-001-first/milestones/notes/spec.md');
  touch('quick/Q-003-fix-typo.md');
  touch('quick/README.md');
  touch('research/R-004-explore-idea.md');
  touch('initiatives/Bad_Name/plan.md');
  const units = discoverUnits(dir).map((u) => [u.id, u.slug, u.parent]);
  assert.deepEqual(units, [
    ['I-001', 'first', undefined],
    ['M-002', 'two', 'I-001'],
    ['M-010', 'ten', 'I-001'],
    ['Q-003', 'fix-typo', undefined],
    ['R-004', 'explore-idea', undefined],
  ]);
});
