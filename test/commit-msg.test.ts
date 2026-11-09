import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, copyFileSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ROOT, project } from './helpers.ts';

const HOOK = join(ROOT, 'src/hooks/commit-msg.ts');
const DIR = mkdtempSync(join(tmpdir(), 'specstral-commit-msg-'));
let count = 0;

function hook(message: string): { status: number | null; stderr: string } {
  const file = join(DIR, `msg-${count++}`);
  writeFileSync(file, message);
  const result = spawnSync(process.execPath, [HOOK, file], { encoding: 'utf8' });
  return { status: result.status, stderr: result.stderr };
}

function passes(message: string): void {
  const result = hook(message);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stderr, '');
}

function fails(message: string, pattern: RegExp): void {
  const result = hook(message);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /^commit-msg: .*Next: /);
  assert.match(result.stderr, pattern);
}

// Returns a header of exactly n chars.
function header(n: number): string {
  const start = 'feat(cli): ';
  return start + 'a'.repeat(n - start.length);
}

test('valid headers pass: no scope, scope, and breaking mark', () => {
  passes('feat: add the status verb\n');
  passes('fix(cli): handle a missing config\n');
  passes('feat(cli)!: drop the old flag\n');
  passes('refactor!: rename the state field\n');
  for (const type of ['docs', 'style', 'perf', 'test', 'build', 'ci', 'chore', 'revert']) {
    passes(`${type}: change a thing\n`);
  }
});

test('a header with a body and trailers passes', () => {
  passes('feat(cli): add the status verb\n\nThe verb prints one line per unit.\n\nRefs: M-001.T-02\nRefs: Q-004\n');
});

test('a header of 72 chars passes and of 73 chars fails', () => {
  passes(`${header(72)}\n`);
  fails(`${header(73)}\n`, /header is 73 chars, max 72\. Next: shorten the description\./);
});

test('a body line of 73 chars fails', () => {
  passes(`feat: x\n\n${'b '.repeat(36)}\n`);
  fails(`feat: x\n\n${'b '.repeat(36)}b\n`, /line 3 is 73 chars, max 72/);
});

test('a footer line of 73 chars fails', () => {
  fails(`feat: x\n\nBody.\n\nRefs: ${'M'.repeat(67)}\n`, /line 5 is 73 chars, max 72/);
});

test('a long line that is one token or one git show pointer passes; the header stays capped', () => {
  const pointer = `git show abc1234:${'docs/'.repeat(14)}a.c`;
  const url = `https://example.com/${'a'.repeat(70)}`;
  assert.equal(pointer.length, 90);
  assert.equal(url.length, 90);
  passes(`feat: x\n\nBody.\n\n${pointer}\n`);
  passes(`feat: x\n\nBody.\n\n${url}\n`);
  fails(`feat: x\n\n${'word '.repeat(18)}\n`, /line 3 is 90 chars, max 72/);
  fails(`feat: x\n\ngit show abc1234:a.md ${'b'.repeat(68)}\n`, /line 3 is 90 chars, max 72/);
  fails(`feat: ${'x'.repeat(84)}\n`, /header is 90 chars, max 72/);
});

test('a text line right after the header fails', () => {
  fails('feat: x\nBody without a blank line.\n', /line 2 is not blank/);
});

test('an unknown type fails and lists the allowed types', () => {
  fails('feature: add a thing\n', /type "feature" is not allowed\. Next: use one of feat, fix/);
});

test('a header not in Conventional Commits form fails', () => {
  fails('add a thing\n', /header is not "<type>\[\(<scope>\)\]\[!\]: <description>"/);
  fails('feat:no space\n', /header is not/);
});

test('an empty description fails', () => {
  fails('feat: \n', /description is empty/);
});

test('a global ID as scope fails and points to a trailer', () => {
  for (const scope of ['M-001', 'i-123', 'Q-0042', 'R-100', 'B-999']) {
    fails(`feat(${scope}): add a thing\n`, /is an ID\. Next: .*trailer \(Refs: M-001\.AC-03\)/);
  }
});

test('a local ID as scope fails', () => {
  for (const scope of ['D-01', 'T-02', 'AC-03', 'f-10']) {
    fails(`feat(${scope}): add a thing\n`, /is an ID/);
  }
});

test('a full-form ID as scope fails', () => {
  fails('feat(M-001.T-02): add a thing\n', /scope "M-001\.T-02" is an ID/);
});

test('a code-area scope that looks close to an ID passes', () => {
  passes('feat(m-1): add a thing\n');
  passes('feat(t-2fa): add a thing\n');
});

test('git merge messages pass', () => {
  passes("Merge branch 'x'\n");
  passes("Merge branch 'x' into main\n");
  passes("Merge remote-tracking branch 'origin/main' into a-very-long-branch-name-that-is-over-the-limit\n");
  passes('Merge pull request #1 from someone/branch\n');
});

test('git revert messages pass', () => {
  passes('Revert "feat(cli): add the status verb"\n\nThis reverts commit 0123456789abcdef.\n');
});

test('comment lines are stripped, so a long # line does not fail', () => {
  passes(`feat: x\n# ${'c'.repeat(100)}\n\n# Please enter the commit message.\n`);
});

test('the scissors part is stripped, so long text under it does not fail', () => {
  const diff = `diff --git a/x b/x\n+${'d'.repeat(100)}\n`;
  passes(`feat: x\n\nBody.\n# ------------------------ >8 ------------------------\n# Do not modify.\n${diff}`);
});

test('CRLF line endings are treated as LF', () => {
  passes('feat(cli): add a thing\r\n\r\nBody line.\r\n\r\nRefs: Q-004\r\n');
  fails('feat: x\r\nNo blank line.\r\n', /line 2 is not blank/);
});

test('an empty message or only comments fails', () => {
  fails('', /message is empty/);
  fails('\n\n# Please enter the commit message for your changes.\n', /message is empty/);
});

test('without git\'s editor template, "#" lines are kept and checked, as git -m keeps them', () => {
  fails(`feat: x\n\n# ${'c'.repeat(80)}\n`, /line 3 is 82 chars, max 72/);
  fails('# Only a comment.\n', /header is not/);
});

test('a localized editor template is stripped through its bare "#" line', () => {
  const template = `\n# Veuillez saisir le message de validation pour vos modifications. Les lignes\n# commençant par '#' seront ignorées, et un message vide abandonne la validation.\n#\n# Sur la branche main\n`;
  passes(`feat: add f\n${template}`);
});

test('git reapply messages pass', () => {
  passes('Reapply "feat(cli): add the status verb"\n\nThis reverts commit 0123456789abcdef.\n');
});

test('no path or an unreadable file is a usage error with exit 1', () => {
  const none = spawnSync(process.execPath, [HOOK], { encoding: 'utf8' });
  assert.equal(none.status, 1);
  assert.match(none.stderr, /no message file given/);
  const missing = spawnSync(process.execPath, [HOOK, join(DIR, 'missing')], { encoding: 'utf8' });
  assert.equal(missing.status, 1);
  assert.match(missing.stderr, /cannot read/);
});

test('the built hook runs from .git/hooks under a CommonJS or ESM project package.json', () => {
  for (const type of ['commonjs', 'module']) {
    const root = project('');
    writeFileSync(join(root, 'package.json'), JSON.stringify({ type }));
    copyFileSync(join(ROOT, 'plugin/templates/commit-msg'), join(root, '.git/hooks/commit-msg'));
    chmodSync(join(root, '.git/hooks/commit-msg'), 0o755);
    const commit = (message: string) => spawnSync('git', ['commit', '-q', '--allow-empty', '-m', message], { cwd: root, encoding: 'utf8' });
    const bad = commit('updated stuff');
    assert.equal(bad.status, 1, type);
    assert.match(bad.stderr, /^commit-msg: header is not/);
    assert.equal(commit('feat(cli): add the status verb').status, 0, type);
    const long = spawnSync('git', ['commit', '-q', '--allow-empty', '-m', 'feat: x', '-m', `# ${'c'.repeat(100)}`], { cwd: root, encoding: 'utf8' });
    assert.equal(long.status, 1, `${type}: git -m keeps "#" lines, so the hook checks them`);
  }
});
