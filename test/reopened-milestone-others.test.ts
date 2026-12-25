import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { ROOT, commitAll, project, read, run, tempDir, write } from './helpers.ts';

// A reopened milestone (.specstral/architecture/work-units.md ## States) next to the other
// milestones of its initiative, and next to a backlog row that is due at it.

const I = '.specstral/initiatives/I-001-shop';
const spec = (n: number) => `${I}/milestones/M-00${n}-step${n}/spec.md`;

function ok(root: string, ...args: string[]): void {
  const result = run(['set', ...args], root);
  assert.equal(result.status, 0, `set ${args.join(' ')}: ${result.stderr}`);
}

// I-001 with M-001 and M-002, both docs milestones and approved.
function twoDefined(): string {
  const root = project();
  write(root, `${I}/plan.md`, '---\nid: I-001\ntitle: shop\nstatus: active\n---\n\n## Milestones\n\n| ID | Slug | Type | Rigor | Goal | Scope sketch |\n|---|---|---|---|---|---|\n| M-001 | step1 | | | → spec.md | |\n| M-002 | step2 | | | → spec.md | |\n');
  for (const n of [1, 2]) {
    write(root, spec(n), `---\nid: M-00${n}\ntitle: step ${n}\ntype: docs\nrigor: lean\nuat: no\nstatus: planned\n---\n\n## Goal\n\nA shop.\n\n## Acceptance criteria\n\n- AC-01: The guide shows part ${n}, when a user reads it.\n`);
    write(root, `${I}/milestones/M-00${n}-step${n}/report.md`, `---\nid: M-00${n}\n---\n\n## Checklist\n\n- [x] AC-01\n- [x] review\n`);
    ok(root, `M-00${n}`, 'defined', '--approve');
  }
  commitAll(root, 'docs: define the steps');
  return root;
}

// M-001 was done and is building again, and M-002 is defined.
function reopened(): string {
  const root = twoDefined();
  ok(root, 'M-001', 'building');
  ok(root, 'M-001', 'done');
  commitAll(root, 'docs: record step 1');
  ok(root, 'M-001', 'building');
  return root;
}

function refused(root: string, n: number, next: string): void {
  const before = read(root, spec(n));
  const result = run(['set', `M-00${n}`, 'building'], root);
  assert.equal(result.status, 1, `expected a refusal: ${result.stdout}`);
  assert.ok(result.stderr.split(' Next: ')[1]?.includes(next), result.stderr);
  assert.equal(read(root, spec(n)), before);
}

test('Q-043 F-01: check accepts an AC that supersedes one of a reopened milestone', () => {
  const root = tempDir('specstral-fixture-');
  execFileSync('bash', [join(ROOT, 'evals/_fixture/two-milestones/build.sh'), 'done'], { cwd: root, stdio: 'pipe' });
  ok(root, 'M-001', 'building');
  assert.equal(run(['check'], root).stdout.trim(), 'check: 0 errors, 0 warnings');
});

test('Q-043 F-02: set building does not start a milestone while a reopened one is building, and names uat for that one', () => {
  refused(reopened(), 2, '/specstral:uat M-001');
});

test('Q-043 F-02: set building does not take a reopened milestone from defined to building while another one is building, and names build for that one', () => {
  const root = reopened();
  ok(root, 'M-001', 'defined', '--approve');
  ok(root, 'M-002', 'building');
  refused(root, 1, '/specstral:build M-002');
});

test('Q-043 F-02: a new approval and a resume of a reopened milestone, and two milestones that were never done, still go to building', () => {
  const root = reopened();
  ok(root, 'M-001', 'building');
  ok(root, 'M-001', 'defined', '--approve');
  ok(root, 'M-001', 'building');
  const other = twoDefined();
  ok(other, 'M-001', 'building');
  ok(other, 'M-002', 'building');
});

test('Q-043 F-20: status names plan for a backlog row that is due at a reopened milestone', () => {
  const root = reopened();
  write(root, '.specstral/roadmap.md', '# Roadmap\n\n## Backlog\n\n- B-001: Clean the cart code (due M-001) (added 2026-01-02)\n- B-002: Round the totals (due M-002) (added 2026-01-02)\n');
  const due = () => run(['status'], root).stdout.split('\n').filter((l) => l.startsWith('Due: '));
  const expected = ['Due: B-001 (due M-001) → /specstral:plan', 'Due: B-002 (due M-002) → /specstral:define M-002'];
  assert.deepEqual(due(), expected);
  ok(root, 'M-001', 'defined', '--approve');
  assert.deepEqual(due(), expected, 'after a new approval');
});
