import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { lintPlugin } from '../scripts/lint-prompts.ts';

const OUTLINE = ['Goal', 'Read first', 'Invariants', 'Output', 'Done when', 'Stop and ask when'];

function skill(body: string, frontmatter = 'name: demo\ndescription: Demo command.\ndisable-model-invocation: true'): string {
  return `---\n${frontmatter}\n---\n\n# Demo\n\n${body}`;
}

function outline(extra = ''): string {
  return OUTLINE.map((h) => `## ${h}\n\nText.\n`).join('\n') + extra;
}

function plugin(files: Record<string, string>): string {
  const dir = mkdtempSync(join(tmpdir(), 'specstral-lint-'));
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), content);
  }
  return dir;
}

function rules(files: Record<string, string>): string[] {
  return lintPlugin(plugin(files)).map((i) => `${i.level} ${i.rule}`);
}

test('a skill with the outline, the user-only flag, and existing references passes', () => {
  const dir = plugin({
    'skills/demo/SKILL.md': skill(outline('Read `${CLAUDE_PLUGIN_ROOT}/references/start.md` and [the guide](../../references/start.md).\n')),
    'references/start.md': 'Start.\n',
  });
  assert.deepEqual(lintPlugin(dir), []);
});

test('uppercase emphasis fails, but not inside code', () => {
  assert.deepEqual(rules({ 'references/a.md': 'You MUST do it.\n' }), ['error emphasis']);
  assert.deepEqual(rules({ 'references/a.md': 'Run `MUST` and\n```\nNEVER\n```\n' }), []);
  assert.deepEqual(rules({ 'references/a.md': 'The CLI writes the AC and UAT IDs.\n' }), []);
});

test('banned phrases fail', () => {
  for (const phrase of ['Double-check the result.', 'Then verify your work.', 'Think carefully.', 'Go step by step.']) {
    assert.deepEqual(rules({ 'references/a.md': `${phrase}\n` }), ['error phrase'], phrase);
  }
});

test('a missing referenced file fails', () => {
  assert.deepEqual(rules({ 'references/a.md': 'Read <plugin root>/references/missing.md.\n' }), ['error reference']);
  assert.deepEqual(rules({ 'skills/demo/SKILL.md': skill(outline('Read ${CLAUDE_PLUGIN_ROOT}/references/missing.md.\n')) }), ['error reference']);
  assert.deepEqual(rules({ 'references/a.md': 'See [b](b.md).\n' }), ['error reference']);
  assert.deepEqual(rules({ 'references/a.md': 'See [web](https://example.com) and <plugin root>/templates/<name>.md.\n' }), []);
});

test('the plugin root variable is allowed only in SKILL.md', () => {
  const files = { 'references/start.md': 'Start.\n', 'templates/x.md': 'X.\n' };
  assert.deepEqual(rules({ ...files, 'skills/demo/SKILL.md': skill(outline('Read `${CLAUDE_PLUGIN_ROOT}/references/start.md`.\n')) }), []);
  assert.deepEqual(rules({ ...files, 'references/a.md': 'Copy <plugin root>/templates/x.md.\n' }), []);
  assert.deepEqual(rules({ ...files, 'references/a.md': 'Copy `${CLAUDE_PLUGIN_ROOT}/templates/x.md`.\n' }), ['error plugin-root']);
  assert.deepEqual(rules({ ...files, 'agents/a.md': 'Read ${CLAUDE_PLUGIN_ROOT}/references/start.md.\n' }).filter((r) => r !== 'error outline'), ['error plugin-root']);
  assert.deepEqual(rules({ ...files, 'skills/demo/notes.md': 'Read ${CLAUDE_PLUGIN_ROOT}/references/start.md.\n' }), ['error plugin-root']);
  assert.deepEqual(rules({ ...files, 'skills/demo/SKILL.md': skill(outline('Read <plugin root>/references/start.md.\n')) }), ['error plugin-root']);
});

test('a skill without the outline sections or in the wrong order fails', () => {
  assert.deepEqual(rules({ 'skills/demo/SKILL.md': skill('## Goal\n\nText.\n') }), ['error outline']);
  const swapped = outline().replace('## Goal', '## TMP').replace('## Invariants', '## Goal').replace('## TMP', '## Invariants');
  assert.deepEqual(rules({ 'skills/demo/SKILL.md': skill(swapped) }), ['error outline']);
});

test('an agent needs the agent outline', () => {
  const agent = ['Goal', 'Invariants', 'Return', 'Done when'].map((h) => `## ${h}\n\nText.\n`).join('\n');
  assert.deepEqual(rules({ 'agents/reviewer.md': agent }), []);
  assert.deepEqual(rules({ 'agents/reviewer.md': '## Goal\n\nText.\n' }), ['error outline']);
});

test('a skill without disable-model-invocation fails', () => {
  assert.deepEqual(rules({ 'skills/demo/SKILL.md': skill(outline(), 'name: demo\ndescription: Demo.') }), ['error user-only']);
});

test('caps warn at the cap and fail over 1.5x', () => {
  const long = (n: number) => 'x'.repeat(n);
  const flags = 'disable-model-invocation: true';
  assert.deepEqual(rules({ 'skills/demo/SKILL.md': skill(outline(), `name: demo\ndescription: ${long(251)}\n${flags}`) }), ['warn cap']);
  assert.deepEqual(rules({ 'skills/demo/SKILL.md': skill(outline(), `name: demo\ndescription: ${long(376)}\n${flags}`) }), ['error cap']);
  assert.deepEqual(rules({ 'skills/demo/SKILL.md': skill(outline(long(10_001))) }), ['warn cap']);
  assert.deepEqual(rules({ 'skills/demo/SKILL.md': skill(outline(long(15_001))) }), ['error cap']);
  assert.deepEqual(rules({ 'references/start.md': long(3_001) }), ['warn cap']);
  assert.deepEqual(rules({ 'references/start.md': long(4_501) }), ['error cap']);
});

test('caps count code points, not UTF-16 units', () => {
  assert.deepEqual(rules({ 'references/start.md': '😀'.repeat(3_000) }), []);
});
