import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { run, project, write, ROOT } from './helpers.ts';

const TEMPLATES = join(ROOT, 'plugin/templates');

function template(name: string): string {
  return readFileSync(join(TEMPLATES, name), 'utf8');
}

function ok(root: string, ...args: string[]): string {
  const result = run(args, root);
  assert.equal(result.status, 0, result.stdout + result.stderr);
  return result.stdout;
}

test('check passes on the config, roadmap, and project file templates and on new I and new M output', () => {
  const root = project(template('config.yaml'));
  for (const name of ['roadmap.md', 'vision.md', 'constitution.md', 'architecture.md', 'testing.md', 'glossary.md']) {
    write(root, `.specstral/${name}`, template(name));
  }
  ok(root, 'new', 'I', 'bookmarks-cli');
  ok(root, 'new', 'M', 'add-and-list', '--in', 'I-001');
  assert.equal(ok(root, 'check').trim(), 'check: 0 errors, 0 warnings');
});

test('the config template holds the start values of every agent role', () => {
  const config = template('config.yaml');
  for (const line of ['default_rigor: lean', 'version_scheme: semver', 'lean: opus medium', 'strict: opus high', 'strict_deep: opus xhigh', 'mechanical: sonnet medium']) {
    assert.match(config, new RegExp(`^\\s*${line}$`, 'm'), line);
  }
  assert.doesNotMatch(config, /^(sandbox|version_files):/m);
});

test('the AGENTS.md block has both markers and fits its 2,000-char cap', () => {
  const block = template('agents-block.md').trimEnd();
  assert.ok(block.startsWith('<!-- specstral:start -->\n'));
  assert.ok(block.endsWith('\n<!-- specstral:end -->'));
  assert.ok([...block].length <= 2_000, `${[...block].length} chars`);
});

test('each file template starts with its cap from the caps table', () => {
  const caps: Record<string, string> = {
    'vision.md': '3,000 chars (≈ 40 lines)',
    'constitution.md': '4,000 chars (≈ 50 lines)',
    'architecture.md': '8,000 chars (≈ 100 lines)',
    'testing.md': '5,000 chars (≈ 60 lines)',
    'roadmap.md': '6,000 chars (≈ 75 lines)',
    'glossary.md': '5,000 chars (≈ 60 lines)',
    'initiative-plan.md': '8,000 chars (≈ 100 lines)',
    'milestone-spec.md': '6,000 chars (≈ 75 lines)',
  };
  for (const [name, cap] of Object.entries(caps)) {
    const first = /<!--(.*?)-->/s.exec(template(name))?.[1] ?? '';
    assert.ok(first.trim().startsWith(`Cap: ${cap}`), `${name}: ${first}`);
  }
});
