import { test } from 'node:test';
import assert from 'node:assert/strict';
import { run, project, write, read, sh, commitAll } from './helpers.ts';

// `set M-### building` reopens a `done` milestone of the active initiative (Q-043,
// .specstral/architecture/work-units.md ## States).

const I = '.specstral/initiatives/I-001-shop';
const PLAN = `${I}/plan.md`;
const SHARED = 'test/shop.test.js';
const spec = (n: number) => `${I}/milestones/M-00${n}-step${n}/spec.md`;
const report = (n: number) => `${I}/milestones/M-00${n}-step${n}/report.md`;

// I-001 active, with the rows of M-001 and M-002, and no milestone folder yet.
function shop(): string {
  const root = project();
  write(root, '.specstral/testing.md', '# Testing\n\n## Test paths\n\n- `test/**/*.test.js`\n');
  write(root, PLAN, '---\nid: I-001\ntitle: shop\nstatus: active\n---\n\n## Milestones\n\n| ID | Slug | Type | Rigor | Goal | Scope sketch |\n|---|---|---|---|---|---|\n| M-001 | step1 | | | → spec.md | |\n| M-002 | step2 | | | → spec.md | |\n');
  commitAll(root, 'docs: plan the shop');
  return root;
}

function ok(root: string, ...args: string[]): string {
  const result = run(['set', ...args], root);
  assert.equal(result.status, 0, `set ${args.join(' ')}: ${result.stderr}`);
  return result.stdout.trim();
}

function define(root: string, n: number, type = 'feature'): void {
  write(root, spec(n), `---\nid: M-00${n}\ntitle: step ${n}\ntype: ${type}\nrigor: lean\nuat: no\nstatus: planned\n---\n\n## Goal\n\nA shop.\n\n## Acceptance criteria\n\n- AC-01: The shop shows part ${n}, when a page loads.\n`);
  ok(root, `M-00${n}`, 'defined', '--approve');
  commitAll(root, `docs: define step ${n}`);
}

// The unit is `building`, and a feature has its AC-test commit, which `tests` writes.
function start(root: string, n: number, tests = () => write(root, SHARED, sharedTest(n))): void {
  ok(root, `M-00${n}`, 'building');
  if (!/\ntype: feature\n/.test(read(root, spec(n)))) return;
  tests();
  sh(root, 'add', '-A', 'test');
  sh(root, 'commit', '-q', '-m', `test: add the AC tests of step ${n}`);
  ok(root, `M-00${n}`, 'building', '--ac-tests');
}

function finish(root: string, n: number): void {
  write(root, report(n), `---\nid: M-00${n}\n---\n\n## Checklist\n\n- [x] AC-01\n- [x] review\n`);
  ok(root, `M-00${n}`, 'done');
  commitAll(root, `docs: record step ${n}`);
}

// The shared test file with the tests of the steps 1 to n.
function sharedTest(n: number): string {
  return Array.from({ length: n }, (_, i) => `test('M-00${i + 1}.AC-01: the shop shows part ${i + 1}', () => {});\n`).join('');
}

function done(type = 'feature'): string {
  const root = shop();
  define(root, 1, type);
  start(root, 1);
  finish(root, 1);
  return root;
}

// M-001 and M-002 done, and the AC-test commit of M-002 changed the test file of M-001.
function twoDone(tests?: (root: string) => void): string {
  const root = done();
  define(root, 2);
  start(root, 2, tests && (() => tests(root)));
  finish(root, 2);
  return root;
}

// The reopen is refused with the reason and the next step, and changes nothing.
function refused(root: string, reason: RegExp, next: RegExp): void {
  const before = read(root, spec(1));
  const tree = sh(root, 'status', '--porcelain');
  const result = run(['set', 'M-001', 'building'], root);
  assert.equal(result.status, 1, `expected a refusal: ${result.stdout}`);
  const [why = '', step = ''] = result.stderr.split(' Next: ');
  assert.match(why, reason);
  assert.match(step, next);
  // A done milestone takes no new approval, and no new AC-test commit under the old one.
  assert.doesNotMatch(result.stderr, /--approve|--ac-tests/);
  assert.equal(read(root, spec(1)), before);
  assert.equal(sh(root, 'status', '--porcelain'), tree);
}

for (const type of ['feature', 'guard', 'docs']) {
  test(`Q-043.AC-01: set building reopens a done ${type} milestone and changes only its state`, () => {
    const root = done(type);
    const before = read(root, spec(1));
    assert.match(before, /\nstatus: done\nspec_hash: [0-9a-f]{64}\n/);
    if (type === 'feature') assert.match(before, /\nac_test_commits:\n {2}- [0-9a-f]{40} [0-9a-f]{12}\n/);
    assert.equal(ok(root, 'M-001', 'building'), 'M-001: done → building');
    assert.equal(read(root, spec(1)), before.replace('\nstatus: done\n', '\nstatus: building\n'));
  });
}

test('Q-043.AC-01: set building reopens a done milestone while another one of the initiative is defined', () => {
  const root = done();
  define(root, 2);
  assert.equal(ok(root, 'M-001', 'building'), 'M-001: done → building');
});

const SHARED_FILE_CHANGES: Array<[string, ((root: string) => void) | undefined]> = [
  ['changed', undefined],
  [
    'moved',
    (root) => {
      sh(root, 'rm', '-q', SHARED);
      write(root, 'test/all.test.js', sharedTest(2));
    },
  ],
];
for (const [what, tests] of SHARED_FILE_CHANGES) {
  test(`Q-043.AC-01: a done milestone whose test file the AC-test commit of another done milestone ${what} is reopened, passes check, and is done again`, () => {
    const root = twoDone(tests);
    const before = read(root, spec(1));
    assert.equal(ok(root, 'M-001', 'building'), 'M-001: done → building');
    const check = run(['check', 'M-001'], root);
    assert.equal(check.status, 0, check.stdout);
    assert.equal(ok(root, 'M-001', 'done'), 'M-001: building → done');
    assert.equal(read(root, spec(1)), before);
  });
}

for (const type of ['design', 'spike']) {
  test(`Q-043.AC-02: a done ${type} milestone is not reopened, and the refusal names its type`, () => {
    refused(done(type), new RegExp(`M-001\\b.*\\b${type}\\b`), /milestone|quick/);
  });
}

test('Q-043.AC-02: a done milestone of a released initiative is not reopened, and the next step is a quick or a new initiative', () => {
  const root = done();
  write(root, PLAN, read(root, PLAN).replace(/\| M-002 .*\n/, ''));
  ok(root, 'I-001', 'released');
  commitAll(root, 'docs: release the shop');
  refused(root, /I-001\b.*\breleased\b/, /quick|initiative/);
});

test('Q-043.AC-02: a done milestone is not reopened while another one is building, and the refusal names that one', () => {
  const root = done();
  define(root, 2);
  start(root, 2);
  refused(root, /M-002\b.*\bbuilding\b|\bbuilding\b.*M-002\b/, /M-002\b/);
});

test('Q-043.AC-02: a done milestone whose spec changed after the approval is not reopened, and the next step is to undo the edit', () => {
  const root = done();
  write(root, spec(1), read(root, spec(1)).replace('shows part 1', 'shows part 1 and its price'));
  refused(root, /^spec-hash: M-001 spec\.md changed after approval/, /undo the edit/);
});

test('Q-043.AC-02: a done milestone with an uncommitted change of its AC test file is not reopened, and the next step is to undo it', () => {
  const root = done();
  write(root, SHARED, `${sharedTest(1)}// weaker\n`);
  refused(root, /^tamper: .*test\/shop\.test\.js.* uncommitted change/, /undo/);
});

// Each builds a done M-001 whose AC test file a commit changed that no milestone of I-001 recorded.
const UNRECORDED: Array<[string, () => string]> = [
  [
    'an unrecorded commit',
    () => {
      const root = done();
      write(root, SHARED, `${sharedTest(1)}// weaker\n`);
      commitAll(root, 'fix: weaken the test');
      return root;
    },
  ],
  [
    'an unrecorded commit before a recorded one of another milestone',
    () => {
      const root = done();
      write(root, SHARED, `${sharedTest(1)}// weaker\n`);
      commitAll(root, 'fix: weaken the test');
      define(root, 2);
      start(root, 2, () => write(root, SHARED, `${sharedTest(2)}// weaker\n`));
      finish(root, 2);
      return root;
    },
  ],
  [
    'the recorded AC-test commit of a quick',
    () => {
      const root = done();
      const file = '.specstral/quick/Q-001-label.md';
      write(root, file, '---\nid: Q-001\ntitle: label\ntype: feature\nrigor: lean\nstatus: planned\n---\n\n## Spec\n\nA label.\n\n### Acceptance criteria\n\n- AC-01: The shop shows a label, when a page loads.\n');
      ok(root, 'Q-001', 'defined', '--approve');
      commitAll(root, 'docs: define the label');
      write(root, SHARED, `${sharedTest(1)}test('Q-001.AC-01: the shop shows a label', () => {});\n`);
      commitAll(root, 'test: add the label test');
      ok(root, 'Q-001', 'building', '--ac-tests');
      commitAll(root, 'docs: record the label test');
      return root;
    },
  ],
];
for (const [what, build] of UNRECORDED) {
  test(`Q-043.AC-02: a done milestone whose AC test file was changed by ${what} is not reopened, and the next step is a new milestone`, () => {
    refused(build(), /^tamper: .*test\/shop\.test\.js.*\bchanged in [0-9a-f]{12}/, /new milestone/);
  });
}
