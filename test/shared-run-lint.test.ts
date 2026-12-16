import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { formatIssue, lintPlugin, lintSharedRuns, SHARED_RUN_ALLOW } from '../scripts/lint-prompts.ts';
import { ROOT, tempDir } from './helpers.ts';

// M-035 D-03: the prompt-lint guard against new copies. A run of 40 or more words that two plugin .md files
// share, outside a lint-kept line and not on its allow list, fails with both files and the run's first words.

const PLUGIN = join(ROOT, 'plugin');

function plugin(files: Record<string, string>): string {
  const dir = tempDir('specstral-shared-run-');
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), content);
  }
  return dir;
}

// n words that no other text of a fixture holds: w01 w02 …
const run = (n: number) => Array.from({ length: n }, (_, i) => `w${String(i + 1).padStart(2, '0')}`);
const FIRST_8 = 'w01 w02 w03 w04 w05 w06 w07 w08';

// Two files that share the run and differ in the words around it.
const pair = (words: string[], a = 'references/a.md', b = 'references/b.md') => ({
  [a]: `# Alpha\n\nalpha ${words.join(' ')} omega.\n`,
  [b]: `# Beta\n\nbeta ${words.join(' ')} zeta.\n`,
});

const rules = <T extends { rule: string }>(issues: T[]): T[] => issues.filter((i) => i.rule === 'shared-run');

test('M-035.AC-06: two plugin .md files that share a run of 40 words fail with rule shared-run, both files, and the first 8 words of the run', () => {
  const issues = lintSharedRuns(plugin(pair(run(40))), []);
  assert.ok(issues.length > 0, 'no shared-run issue');
  for (const issue of issues) {
    assert.equal(issue.level, 'error');
    assert.equal(issue.rule, 'shared-run');
    assert.ok(issue.message.includes('references/a.md'), issue.message);
    assert.ok(issue.message.includes('references/b.md'), issue.message);
    assert.ok(issue.message.includes(FIRST_8), issue.message);
    assert.match(formatIssue(issue), /^error plugin\/references\/[ab]\.md shared-run: /);
  }
});

test('M-035.AC-06: lintPlugin runs the shared-run rule', () => {
  const issues = rules(lintPlugin(plugin(pair(run(40)))));
  assert.ok(issues.length > 0, 'lintPlugin has no shared-run issue');
  assert.ok(issues.every((i) => i.message.includes('references/a.md') && i.message.includes('references/b.md') && i.message.includes(FIRST_8)), JSON.stringify(issues));
});

test('M-035.AC-06: a shared run of 39 words passes', () => {
  assert.deepEqual(lintSharedRuns(plugin(pair(run(39))), []), []);
});

test('M-035.AC-06: a run that spans a line break in one file counts as one run', () => {
  const words = run(40);
  const files = {
    'references/a.md': `# Alpha\n\nalpha ${words.slice(0, 20).join(' ')}\n${words.slice(20).join(' ')} omega.\n`,
    'references/b.md': `# Beta\n\nbeta ${words.join(' ')} zeta.\n`,
  };
  const issues = lintSharedRuns(plugin(files), []);
  assert.ok(issues.length > 0, 'no shared-run issue for a run over a line break');
  for (const issue of issues) assert.ok(issue.message.includes(FIRST_8), issue.message);
});

test('M-035.AC-06: a shared run inside a lint-kept line passes', () => {
  const line = (label: string) => `${label} ${run(45).join(' ')}`;
  const kept = {
    'agents/reviewer.md': `# Reviewer\n\n${line('- Dry run:')}\n`,
    'agents/verifier.md': `# Verifier\n\n${line('- Dry run:')}\n`,
    'templates/agents-block.md': `# Block\n\n${line('- Secrets in a session:')}\n`,
    'references/start.md': `# Start\n\n${line('- Secrets in a session:')}\n`,
  };
  assert.deepEqual(lintSharedRuns(plugin(kept), []), []);
});

test('M-035.AC-06: a shared run in a file other than .md passes', () => {
  const words = run(40);
  assert.deepEqual(lintSharedRuns(plugin({ 'references/a.md': `alpha ${words.join(' ')} omega.\n`, 'skills/demo/agents/openai.yaml': `# beta ${words.join(' ')} zeta\n` }), []), []);
});

test('M-035.AC-06: an allow-listed pair passes in either order; an entry of another pair does not hide the run', () => {
  const dir = plugin({ ...pair(run(40)), 'references/c.md': '# Gamma\n\nOther text.\n' });
  assert.deepEqual(lintSharedRuns(dir, [{ files: ['references/b.md', 'references/a.md'], reason: 'a test pair' }]), []);
  assert.deepEqual(lintSharedRuns(dir, [{ files: ['references/a.md', 'references/b.md'], reason: 'a test pair' }]), []);
  assert.ok(lintSharedRuns(dir, [{ files: ['references/a.md', 'references/c.md'], reason: 'another pair' }]).length > 0, 'another pair hid the run');
});

test('M-035.AC-06: the plugin of this milestone passes the shared-run rule with its allow list, and each entry names two plugin .md files and its reason', () => {
  assert.deepEqual(lintSharedRuns(PLUGIN), []);
  assert.deepEqual(rules(lintPlugin(PLUGIN)), []);
  for (const entry of SHARED_RUN_ALLOW) {
    const [a, b] = entry.files;
    assert.ok(entry.reason.trim().length > 0, `no reason: ${a} ${b}`);
    assert.notEqual(a, b);
    for (const file of [a, b]) {
      assert.ok(file.endsWith('.md'), file);
      assert.ok(existsSync(join(PLUGIN, file)), `${file} is not a plugin file`);
    }
  }
  const lint = spawnSync(process.execPath, [join(ROOT, 'scripts/lint-prompts.ts')], { cwd: ROOT, encoding: 'utf8' });
  assert.equal(lint.status, 0, lint.stderr);
  assert.match(lint.stdout, /^prompt lint: 0 errors, /m);
});
