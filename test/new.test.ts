import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chmodSync, existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { run, runAsync, project, write, read, sh, commitAll, tempDir, onlyLeftovers } from './helpers.ts';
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

const PLAN = '.specstral/initiatives/I-001-shop/plan.md';

// An active initiative whose plan.md holds these milestone rows.
function withRows(...rows: string[]): string {
  const root = project();
  write(root, PLAN, `---\nid: I-001\ntitle: shop\nstatus: active\n---\n\n## Milestones\n\n| ID | Slug | Type | Rigor | Goal | Scope sketch |\n|---|---|---|---|---|---|\n${rows.join('\n')}\n\n## Decisions\n`);
  return root;
}

test('new M --in prints the next milestone ID and writes nothing', () => {
  const root = withRows('| M-001 | cart | feature | lean | A cart | add |');
  commitAll(root);
  assert.equal(ok(root, 'M', '--in', 'I-001'), 'M-002');
  assert.equal(ok(root, 'M', '--in', 'I-001'), 'M-003', 'the high-water file holds a printed ID');
  assert.equal(sh(root, 'status', '--porcelain'), '');
});

test('parallel new M --in calls get unique IDs', async () => {
  const root = withRows();
  const results = await Promise.all(Array.from({ length: 8 }, () => runAsync(['new', 'M', '--in', 'I-001'], root)));
  for (const r of results) assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(results.map((r) => r.stdout.trim()).sort(), ['M-001', 'M-002', 'M-003', 'M-004', 'M-005', 'M-006', 'M-007', 'M-008']);
});

test('new M-### creates the folder and a planned spec.md from the row, and turns the row into its index row', () => {
  const root = withRows('| M-001 | guest-checkout | design | strict | Guests pay \\| leave | Pay without an account; `email` only |', '| M-002 | tags | feature | lean | Tags | tag |');
  const spec = '.specstral/initiatives/I-001-shop/milestones/M-001-guest-checkout/spec.md';
  assert.equal(ok(root, 'M-001'), `M-001 ${spec}`);
  const text = read(root, spec);
  assert.match(text, /^---\nid: M-001\ntitle: guest checkout\ntype: design\nrigor: strict\nstatus: planned\n---\n/);
  assert.doesNotMatch(text, /uat:|spec_hash:/);
  assert.match(text, /## Goal\n\n<!--.*-->\n\nGuests pay \| leave\n\n## Scope\n\n<!--.*-->\n\nPay without an account; `email` only\n/);
  assert.match(read(root, PLAN), /\n\| M-001 \| guest-checkout \| \| \| → spec\.md \| \|\n\| M-002 \| tags \| feature \| lean \| Tags \| tag \|\n\n## Decisions\n$/);
  onlyLeftovers(run(['check'], root).stdout);
});

test('new M-### keeps CRLF line endings in plan.md', () => {
  const root = withRows('| M-001 | cart | feature | lean | A cart | add |');
  write(root, PLAN, read(root, PLAN).replaceAll('\n', '\r\n'));
  ok(root, 'M-001');
  assert.match(read(root, PLAN), /\r\n\| M-001 \| cart \| \| \| → spec\.md \| \|\r\n\r\n## Decisions\r\n$/);
});

// An active initiative with two rows and these lines in ## Open questions.
function withQuestions(...questions: string[]): string {
  const root = withRows('| M-001 | cart | feature | lean | A cart | add |', '| M-002 | tags | feature | lean | Tags | tag |');
  write(root, PLAN, read(root, PLAN).replace('## Decisions\n', `## Open questions\n\n<!-- A comment. -->\n\n${questions.join('\n')}\n\n## Decisions\n`));
  return root;
}

const SPEC1 = '.specstral/initiatives/I-001-shop/milestones/M-001-cart/spec.md';

test('new M-### moves only its own open questions into spec.md, in order, without the prefix', () => {
  const root = withQuestions('- M-001: Which currency?', '- M-002: Case-sensitive tags?', '- M-001: Round half up?', '- Who hosts it?');
  ok(root, 'M-001');
  assert.match(read(root, SPEC1), /## Open questions\n\n<!--.*-->\n\n- Which currency\?\n- Round half up\?\n\n## Amendments\n/);
  assert.match(read(root, PLAN), /## Open questions\n\n<!-- A comment\. -->\n\n- M-002: Case-sensitive tags\?\n- Who hosts it\?\n\n## Decisions\n/);
});

test('new M-### removes the plan section when no line is left, and keeps CRLF', () => {
  const root = withQuestions('- M-001: Which currency?');
  write(root, PLAN, read(root, PLAN).replaceAll('\n', '\r\n'));
  ok(root, 'M-001');
  assert.match(read(root, SPEC1), /\n- Which currency\?\n\n## Amendments\n/);
  const plan = read(root, PLAN);
  assert.doesNotMatch(plan, /Open questions|A comment/);
  assert.match(plan, /\r\n\| M-002 \| tags \| feature \| lean \| Tags \| tag \|\r\n\r\n## Decisions\r\n$/);
});

test('new M-### removes a plan section that was already empty', () => {
  const root = withQuestions();
  ok(root, 'M-001');
  assert.doesNotMatch(read(root, PLAN), /Open questions|A comment/);
});

test('new M-### without open questions keeps only the comment in the spec section', () => {
  const root = withQuestions('- M-002: Case-sensitive tags?');
  ok(root, 'M-001');
  assert.match(read(root, SPEC1), /## Open questions\n\n<!--[^\n]*-->\n\n## Amendments\n/);
  assert.match(read(root, PLAN), /- M-002: Case-sensitive tags\?/);
  onlyLeftovers(run(['check'], root).stdout);
});

test('new M-### refuses: no row, an index row, a folder, an initiative that is not active, and a bad row', () => {
  const root = withRows('| M-001 | cart | feature | lean | A cart | add |', '| M-002 | tags | | | → spec.md | |', '| M-003 | Bad_Slug | epic | lean | g | s |', '| M-004 | half | feature | | g | s |');
  refused(root, ['M-009'], 1, /^milestone-row: M-009 has no row in ## Milestones of an initiative plan\.md in this working tree\./);
  refused(root, ['M-002'], 1, /^milestone-row: M-002 is already an index row\./);
  refused(root, ['M-003'], 1, /^milestone-row: M-003 slug "Bad_Slug" must match .* M-003 type "epic" is not one of /);
  refused(root, ['M-004'], 1, /^milestone-row: M-004 row has empty cells \(rigor\)/);
  write(root, '.specstral/initiatives/I-001-shop/milestones/M-001-cart/spec.md', '---\nid: M-001\ntitle: cart\ntype: feature\nrigor: lean\nstatus: planned\n---\n');
  refused(root, ['M-001'], 1, /^milestone-row: M-001 already has the folder \.specstral\/initiatives\/I-001-shop\/milestones\/M-001-cart\./);
  write(root, PLAN, read(root, PLAN).replace('status: active', 'status: released').replace('| M-001 | cart | feature | lean | A cart | add |', '| M-005 | late | feature | lean | g | s |'));
  refused(root, ['M-005'], 1, /^initiative-not-active: I-001 is released;/);
  assert.equal(existsSync(join(root, '.specstral/initiatives/I-001-shop/milestones/M-005-late')), false);
});

test('new M takes no slug, and new M-### takes no slug or --in', () => {
  const root = withRows('| M-001 | cart | feature | lean | A cart | add |');
  refused(root, ['M', 'cart', '--in', 'I-001'], 2, /^usage: M takes no slug: plan writes the milestone row with the ID from specstral new M --in I-###, and specstral new M-### creates its folder in define\./);
  refused(root, ['M-001', 'cart'], 2, /^usage: unexpected argument "cart"/);
  refused(root, ['M-001', '--in', 'I-001'], 2, /^usage: M-001 takes no --in/);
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

test('new M --in prints a higher ID after a re-plan drops a planned row (M-011.AC-07)', () => {
  const root = withRows('| M-001 | cart | feature | lean | A cart | add |', '| M-002 | tags | feature | lean | Tags | tag |');
  commitAll(root);
  write(root, PLAN, read(root, PLAN).replace('| M-002 | tags | feature | lean | Tags | tag |\n', ''));
  commitAll(root);
  assert.doesNotMatch(read(root, PLAN), /M-002/);
  assert.equal(ok(root, 'M', '--in', 'I-001'), 'M-003');
});

test('IDs in HTML comments do not count, in the working tree and in history', () => {
  const root = withRows('| M-001 | cart | feature | lean | A cart | add |');
  const stub = ok(root, 'M-001').split(' ')[1] ?? '';
  write(root, stub, `${read(root, stub)}\n<!-- Example: - Tags: M-007. -->\n`);
  commitAll(root);
  write(root, '.specstral/roadmap.md', '## Deferred\n\n<!--\nExample: (due M-008)\n-->\n');
  assert.equal(ok(root, 'M', '--in', 'I-001'), 'M-002');
});

test('a backlog row in a multi-line comment does not count, in the working tree and in history', () => {
  const root = project();
  write(root, '.specstral/roadmap.md', '## Backlog\n\n- B-001: a (added 2026-01-01)\n<!--\n- B-009: example (added 2026-01-01)\n-->\n');
  commitAll(root);
  write(root, '.specstral/roadmap.md', '## Backlog\n\n- B-001: a (added 2026-01-01)\n<!--\n- B-008: example (added 2026-01-01)\n-->\n');
  assert.equal(ok(root, 'B'), 'B-002');
});

test('an ID that a record names in prose does not raise the next ID, in the working tree and in history', () => {
  const root = project();
  sh(root, 'switch', '-q', '-c', 'q-001-robustness');
  const record = ok(root, 'Q', 'robustness').split(' ')[1] ?? '';
  write(root, record, `${read(root, record)}\n## AC tests\n\n- new allocates Q-091 (test/new.test.ts)\n`);
  commitAll(root);
  sh(root, 'switch', '-q', 'main');
  assert.equal(ok(root, 'Q', 'next').split(' ')[0], 'Q-002');
  write(root, '.specstral/quick/Q-002-next.md', `${read(root, '.specstral/quick/Q-002-next.md')}\nSee Q-077 and R-040.\n`);
  assert.equal(ok(root, 'Q', 'third').split(' ')[0], 'Q-003');
  assert.equal(ok(root, 'R', 'idea').split(' ')[0], 'R-001');
});

test('IDs in roadmap rows, plan prose, and research text do not count; only definitions do', () => {
  const root = withRows('| M-001 | cart | feature | lean | A cart after M-040 | add |');
  write(root, PLAN, read(root, PLAN).replace('## Decisions\n', '## Decisions\n\n| D-01 | drop M-030 and I-009 |\n\n## Open questions\n\n- M-020: later?\n'));
  write(root, '.specstral/roadmap.md', '## Backlog\n\n- B-002: follow up Q-050, M-060, and B-070 (added 2026-01-01)\nB-080 in text\n');
  write(root, '.specstral/research/R-001-idea.md', '---\nid: R-001\n---\n\nCompare I-012, M-013, Q-014, R-015, B-016.\n');
  commitAll(root);
  assert.equal(ok(root, 'M', '--in', 'I-001'), 'M-002');
  assert.equal(ok(root, 'B'), 'B-003');
  assert.equal(ok(root, 'Q', 'q').split(' ')[0], 'Q-001');
  assert.equal(ok(root, 'R', 'r').split(' ')[0], 'R-002');
});

test('a backlog row on another branch, or only in history, counts', () => {
  const root = project();
  sh(root, 'switch', '-q', '-c', 'side');
  write(root, '.specstral/roadmap.md', '## Backlog\n\n- B-006: side (added 2026-01-01)\n');
  commitAll(root);
  sh(root, 'switch', '-q', 'main');
  assert.equal(ok(root, 'B'), 'B-007');
  write(root, '.specstral/roadmap.md', '## Backlog\n\n- B-012: here (added 2026-01-01)\n');
  commitAll(root);
  write(root, '.specstral/roadmap.md', '## Backlog\n');
  commitAll(root);
  sh(root, 'branch', '-q', '-D', 'side');
  assert.equal(ok(root, 'B'), 'B-013');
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
  assert.equal(ok(root, 'M', '--in', 'I-001'), 'M-001');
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
  refused(root, ['M'], 2, /^usage: M needs --in I-###\./);
  refused(root, ['M', '--in', 'M-001'], 2, /^usage: --in needs an initiative ID/);
  refused(root, ['M', '--in', 'I-009'], 1, /^unknown-unit: I-009 is not in this working tree\./);
  write(root, '.specstral/initiatives/I-001-old/plan.md', '---\nid: I-001\ntitle: old\nstatus: released\n---\n');
  refused(root, ['M', '--in', 'I-001'], 1, /^initiative-not-active: I-001 is released;/);
  refused(root, ['Q', 'q', '--in', 'I-001'], 2, /^usage: only M takes --in\./);
});

test('new refuses bad types and slugs as usage errors', () => {
  const root = project();
  refused(root, ['X', 'a'], 2, /^usage: the type must be one of/);
  refused(root, ['q', 'a'], 2, /^usage: the type must be one of I, M, Q, R, B, or a milestone ID \(M-###\)\./);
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
  mkdirSync(join(root, '.specstral/locked'));
  chmodSync(join(root, '.specstral/locked'), 0o000);
  const result = run(['new', 'Q', 'a'], root);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /^internal: .* Next: run specstral check/);
  assert.doesNotMatch(result.stderr, /\n\s+at /);
});

test('new M-### refuses a row whose ID is a folder of another initiative', () => {
  const root = withRows('| M-005 | tags | feature | lean | Tags | tag |');
  write(root, '.specstral/initiatives/I-002-blog/plan.md', '---\nid: I-002\ntitle: blog\nstatus: released\n---\n');
  write(root, '.specstral/initiatives/I-002-blog/milestones/M-005-posts/spec.md', '---\nid: M-005\ntitle: posts\ntype: feature\nrigor: lean\nstatus: done\n---\n');
  refused(root, ['M-005'], 1, /^duplicate-id: M-005 is also the folder \.specstral\/initiatives\/I-002-blog\/milestones\/M-005-posts of another initiative\. Next: allocate a new ID with specstral new M --in I-001/);
  assert.match(read(root, PLAN), /\| M-005 \| tags \| feature \| lean \| Tags \| tag \|/);
});
