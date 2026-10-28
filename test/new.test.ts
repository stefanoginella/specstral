import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, symlinkSync } from 'node:fs';
import { join } from 'node:path';
import { run, runAsync, project, write, read, sh, commitAll, tempDir } from './helpers.ts';
import { withLock } from '../src/ids.ts';

function ok(root: string, ...args: string[]): string {
  const result = run(['new', ...args], root);
  assert.equal(result.status, 0, result.stderr);
  return result.stdout.trim();
}

function refused(root: string, args: string[], code: number, rule: RegExp): void {
  const result = run(['new', ...args], root);
  assert.equal(result.status, code, result.stdout);
  assert.match(result.stderr, rule);
  assert.match(result.stderr, /Next: /);
}

test('new I creates an active initiative plan.md from the template', () => {
  const root = project();
  assert.equal(ok(root, 'I', 'first-release'), 'I-001 .specstral/initiatives/I-001-first-release/plan.md');
  const text = read(root, '.specstral/initiatives/I-001-first-release/plan.md');
  assert.match(text, /^---\nid: I-001\ntitle: first release\nstatus: active\n---\n/);
  assert.match(text, /\n## Decisions\n/);
});

test('new M creates a planned milestone with the config default rigor', () => {
  const root = project('default_branch: main\ndefault_rigor: strict\n');
  ok(root, 'I', 'shop');
  assert.equal(ok(root, 'M', 'guest-checkout', '--in', 'I-001'), 'M-001 .specstral/initiatives/I-001-shop/milestones/M-001-guest-checkout/spec.md');
  const text = read(root, '.specstral/initiatives/I-001-shop/milestones/M-001-guest-checkout/spec.md');
  assert.match(text, /^---\nid: M-001\ntitle: guest checkout\ntype: feature\nrigor: strict\nstatus: planned\n---\n/);
  assert.doesNotMatch(text, /uat:|spec_hash:/);
});

test('new Q and new R create their files; R gets today\'s date', () => {
  const root = project();
  assert.equal(ok(root, 'Q', 'fix-typo'), 'Q-001 .specstral/quick/Q-001-fix-typo.md');
  assert.match(read(root, '.specstral/quick/Q-001-fix-typo.md'), /^---\nid: Q-001\ntitle: fix typo\ntype: feature\nrigor: lean\nstatus: planned\n---\n/);
  assert.equal(ok(root, 'R', 'explore-idea'), 'R-001 .specstral/research/R-001-explore-idea.md');
  const date = /\ndate: (\d{4}-\d{2}-\d{2})\n/.exec(read(root, '.specstral/research/R-001-explore-idea.md'))?.[1];
  const now = new Date();
  assert.equal(date, `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`);
});

test('new B prints the next backlog ID and writes no file', () => {
  const root = project();
  write(root, '.specstral/roadmap.md', '## Backlog\n\n- B-004: idea (added 2026-01-01)\n');
  commitAll(root);
  assert.equal(ok(root, 'B'), 'B-005');
  assert.equal(sh(root, 'status', '--porcelain'), '');
});

test('a backlog ID is not reused after its row leaves roadmap.md', () => {
  const root = project();
  write(root, '.specstral/roadmap.md', '## Backlog\n\n- B-001: a (added 2026-01-01)\n- B-002: b (added 2026-01-01)\n');
  commitAll(root);
  write(root, '.specstral/roadmap.md', '## Backlog\n\n- B-001: a (added 2026-01-01)\n');
  commitAll(root);
  assert.equal(ok(root, 'B'), 'B-003');
});

test('IDs in HTML comments do not count, in the working tree and in history', () => {
  const root = project();
  ok(root, 'I', 'shop');
  const stub = ok(root, 'M', 'cart', '--in', 'I-001').split(' ')[1] ?? '';
  write(root, stub, `${read(root, stub)}\n<!-- Example: - Tags: M-007. -->\n`);
  commitAll(root);
  write(root, '.specstral/roadmap.md', '## Deferred\n\n<!--\nExample: (due M-008)\n-->\n');
  assert.equal(ok(root, 'M', 'tags', '--in', 'I-001').split(' ')[0], 'M-002');
});

test('a multi-line comment in history still counts, so a cut comment never hides an ID', () => {
  const root = project();
  write(root, '.specstral/roadmap.md', '<!--\nQ-009\n-->\n');
  commitAll(root);
  write(root, '.specstral/roadmap.md', '');
  assert.equal(ok(root, 'Q', 'fix').split(' ')[0], 'Q-010');
});

test('repeated new B calls get new IDs before any row is written', () => {
  const root = project();
  assert.deepEqual([ok(root, 'B'), ok(root, 'B'), ok(root, 'B')], ['B-001', 'B-002', 'B-003']);
  const other = join(tempDir(), 'wt');
  sh(root, 'worktree', 'add', '-q', '-b', 'side', other);
  assert.equal(ok(other, 'B'), 'B-004', 'the high-water file is shared by worktrees');
});

test('parallel new B calls get unique IDs', async () => {
  const root = project();
  const results = await Promise.all(Array.from({ length: 8 }, () => runAsync(['new', 'B'], root)));
  assert.deepEqual(results.map((r) => r.stdout.trim()).sort(), ['B-001', 'B-002', 'B-003', 'B-004', 'B-005', 'B-006', 'B-007', 'B-008']);
});

test('each type has its own sequence, and IDs outside .specstral/ do not count', () => {
  const root = project();
  write(root, 'README.md', 'Example: M-999 and Q-500.\n');
  ok(root, 'I', 'a');
  assert.equal(ok(root, 'M', 'm', '--in', 'I-001').split(' ')[0], 'M-001');
  assert.equal(ok(root, 'Q', 'q').split(' ')[0], 'Q-001');
  assert.equal(ok(root, 'B'), 'B-001');
});

test('a deleted unit\'s ID is not reused while a ref holds it', () => {
  const root = project();
  ok(root, 'Q', 'gone');
  commitAll(root);
  sh(root, 'rm', '-q', '.specstral/quick/Q-001-gone.md');
  assert.equal(ok(root, 'Q', 'next').split(' ')[0], 'Q-002');
});

test('IDs on another branch count', () => {
  const root = project();
  sh(root, 'switch', '-q', '-c', 'q-001-other');
  ok(root, 'Q', 'other');
  commitAll(root);
  sh(root, 'switch', '-q', 'main');
  assert.equal(existsSync(join(root, '.specstral/quick/Q-001-other.md')), false);
  assert.equal(ok(root, 'Q', 'here').split(' ')[0], 'Q-002');
});

test('uncommitted IDs in another worktree count', () => {
  const root = project();
  const other = join(tempDir(), 'wt');
  sh(root, 'worktree', 'add', '-q', '-b', 'side', other);
  assert.equal(ok(other, 'Q', 'in-other').split(' ')[0], 'Q-001');
  assert.equal(ok(root, 'Q', 'in-main').split(' ')[0], 'Q-002');
  assert.equal(ok(other, 'Q', 'again').split(' ')[0], 'Q-003');
});

test('parallel new calls get unique IDs', async () => {
  const root = project();
  const results = await Promise.all(Array.from({ length: 8 }, (_, i) => runAsync(['new', 'Q', `q-${i}`], root)));
  for (const r of results) assert.equal(r.status, 0, r.stderr);
  const ids = results.map((r) => r.stdout.split(' ')[0]).sort();
  assert.deepEqual(ids, ['Q-001', 'Q-002', 'Q-003', 'Q-004', 'Q-005', 'Q-006', 'Q-007', 'Q-008']);
});

test('a held lock refuses after the timeout and names the lock path', () => {
  const dir = tempDir();
  mkdirSync(join(dir, 'specstral-id.lock'));
  assert.throws(() => withLock(dir, () => 1, 100), (e: Error & { rule?: string; next?: string }) => {
    assert.equal(e.rule, 'id-lock');
    assert.match(e.message, /specstral-id\.lock/);
    assert.match(e.next ?? '', /remove .*specstral-id\.lock/);
    return true;
  });
  assert.equal(withLock(tempDir(), () => 42), 42);
});

test('new I refuses while an initiative is active', () => {
  const root = project();
  ok(root, 'I', 'first');
  refused(root, ['I', 'second'], 1, /^one-active-initiative: I-001 is active\./);
});

test('new I refuses while an unmerged initiative branch exists', () => {
  const root = project();
  sh(root, 'switch', '-q', '-c', 'i-001-first');
  ok(root, 'I', 'first');
  commitAll(root);
  sh(root, 'switch', '-q', 'main');
  refused(root, ['I', 'second'], 1, /^one-active-initiative: the initiative branch i-001-first is not merged into main\./);
});

test('new I works on an unmerged explore branch, and refuses when an initiative branch is unmerged too', () => {
  const explore = () => {
    const root = project();
    sh(root, 'switch', '-q', '-c', 'r-001-explore-idea');
    ok(root, 'R', 'explore-idea');
    commitAll(root);
    return root;
  };
  const root = explore();
  assert.equal(ok(root, 'I', 'idea'), 'I-001 .specstral/initiatives/I-001-idea/plan.md');
  assert.equal(run(['status'], root).stdout.trim().split('\n').at(-1), 'Next: /specstral:plan');
  const blocked = explore();
  sh(blocked, 'switch', '-q', '-c', 'i-001-other', 'main');
  write(blocked, 'x.txt', 'x');
  commitAll(blocked);
  sh(blocked, 'switch', '-q', 'r-001-explore-idea');
  refused(blocked, ['I', 'second'], 1, /^one-active-initiative: the initiative branch i-001-other is not merged into main\./);
});

test('new M refuses a bad --in', () => {
  const root = project();
  refused(root, ['M', 'm'], 2, /^usage: M needs --in I-###\./);
  refused(root, ['M', 'm', '--in', 'M-001'], 2, /^usage: --in needs an initiative ID/);
  refused(root, ['M', 'm', '--in', 'I-009'], 1, /^unknown-unit: I-009 is not in this working tree\./);
  write(root, '.specstral/initiatives/I-001-old/plan.md', '---\nid: I-001\ntitle: old\nstatus: released\n---\n');
  refused(root, ['M', 'm', '--in', 'I-001'], 1, /^initiative-not-active: I-001 is released;/);
  refused(root, ['Q', 'q', '--in', 'I-001'], 2, /^usage: only M takes --in\./);
});

test('new refuses bad types and slugs as usage errors', () => {
  const root = project();
  refused(root, ['X', 'a'], 2, /^usage: the type must be one of/);
  refused(root, ['q', 'a'], 2, /^usage: the type must be one of I, M, Q, R, B\./);
  refused(root, ['Q'], 2, /^usage: Q needs a slug/);
  refused(root, ['Q', 'Bad_Slug'], 2, /^usage: the slug "Bad_Slug" must match/);
  refused(root, ['Q', 'a'.repeat(41)], 2, /at most 40 chars/);
  refused(root, ['B', 'slug'], 2, /^usage: B takes no slug/);
  refused(root, ['Q', 'a', '--approve'], 2, /^usage: --approve is not an option of this verb\./);
});

test('new needs git and .specstral/config.yaml', () => {
  refused(project('default_rigor: lean\n', { git: false }), ['Q', 'a'], 1, /^setup: this folder is not a git repository\. Next: run \/specstral:setup\./);
  refused(project(''), ['Q', 'a'], 1, /^setup: no \.specstral\/config\.yaml\. Next: run \/specstral:setup\./);
});

test('an unexpected error names a next action and exits 1, without a stack trace', () => {
  const root = project();
  symlinkSync(join(root, 'missing-target'), join(root, '.specstral/dangling'));
  const result = run(['new', 'Q', 'a'], root);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /^internal: .* Next: run specstral check/);
  assert.doesNotMatch(result.stderr, /\n\s+at /);
});
