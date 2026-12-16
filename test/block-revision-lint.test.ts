import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import * as lint from '../scripts/lint-prompts.ts';
import { BLOCK_REVISIONS, formatIssue, lintBlockRevision, lintPlugin } from '../scripts/lint-prompts.ts';
import { ROOT, tempDir } from './helpers.ts';

// M-035.AC-09 (D-10): the prompt lint records the text of templates/agents-block.md for each revision,
// and fails and names the template when its text differs from the text recorded for its revision.

const PLUGIN = join(ROOT, 'plugin');
const FILE = 'templates/agents-block.md';
const TEMPLATE = readFileSync(join(PLUGIN, FILE), 'utf8');
const REVISION = /^<!-- specstral:block (\d+) -->$/;

// The recorded value of a template text: its key when the lint records a hash, else the text itself.
const key: (text: string) => string = (lint as { blockRevisionKey?: (text: string) => string }).blockRevisionKey ?? ((t) => t);

// The real template with its revision line set to n (the line right after the start marker).
function atRevision(n: number): string {
  const lines = TEMPLATE.split('\n');
  assert.match(lines[1] ?? '', REVISION, `the second line of ${FILE}`);
  return [lines[0], `<!-- specstral:block ${n} -->`, ...lines.slice(2)].join('\n');
}

const revisionOf = (text: string) => Number(REVISION.exec(text.split('\n')[1] ?? '')![1]);

// The template text with one more rule line, as a block change adds it.
const changed = (text: string) => text.replace('<!-- specstral:end -->', '- A new rule of the block.\n<!-- specstral:end -->');

// A plugin folder with only this block template.
function plugin(template: string): string {
  const dir = tempDir('specstral-block-revision-');
  mkdirSync(join(dir, 'templates'), { recursive: true });
  writeFileSync(join(dir, FILE), template);
  return dir;
}

const named = (issues: lint.LintIssue[]) => issues.map((i) => `${i.level} ${i.rule} ${i.file}`);

test('M-035.AC-09: a template whose text equals the text recorded for its revision passes, also after a change with a raised revision', () => {
  const two = atRevision(2);
  const three = changed(atRevision(3));
  const record = { 2: key(two), 3: key(three) };
  assert.deepEqual(named(lintBlockRevision(plugin(two), record)), [], 'revision 2');
  assert.deepEqual(named(lintBlockRevision(plugin(three), record)), [], 'revision 3');
});

test('M-035.AC-09: a changed template text with the same revision fails and names templates/agents-block.md', () => {
  const two = atRevision(2);
  const issues = lintBlockRevision(plugin(changed(two)), { 2: key(two) });
  assert.deepEqual(named(issues), [`error block-revision ${FILE}`]);
  assert.match(formatIssue(issues[0]!), /^error plugin\/templates\/agents-block\.md block-revision: /);
});

test('M-035.AC-09: a raised revision with no recorded text fails and names templates/agents-block.md', () => {
  const two = atRevision(2);
  const issues = lintBlockRevision(plugin(changed(atRevision(3))), { 2: key(two) });
  assert.deepEqual(named(issues), [`error block-revision ${FILE}`]);
});

test('M-035.AC-09: the real plugin passes the block-revision rule, with the recorded revisions', () => {
  assert.equal(Object.hasOwn(BLOCK_REVISIONS, revisionOf(TEMPLATE)), true, `no recorded text for revision ${revisionOf(TEMPLATE)}`);
  assert.deepEqual(named(lintBlockRevision(PLUGIN)), []);
  assert.deepEqual(named(lintPlugin(PLUGIN).filter((i) => i.rule === 'block-revision')), []);
});

test('M-035.AC-09: lintPlugin fails a block change without a raised revision against the recorded revisions', () => {
  const issues = lintPlugin(plugin(changed(TEMPLATE))).filter((i) => i.rule === 'block-revision');
  assert.deepEqual(named(issues), [`error block-revision ${FILE}`]);
  assert.match(formatIssue(issues[0]!), /^error plugin\/templates\/agents-block\.md block-revision: /);
});
