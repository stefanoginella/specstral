import { test } from 'node:test';
import assert from 'node:assert/strict';
import { run, project, write, read, sh, commitAll, tempDir, writeAcTestCommit } from './helpers.ts';

const M = '.specstral/initiatives/I-001-shop/milestones/M-001-cart/spec.md';
const REPORT = '.specstral/initiatives/I-001-shop/milestones/M-001-cart/report.md';
const Q = '.specstral/quick/Q-002-fix.md';

const TESTING = '.specstral/testing.md';
const PATHS = '# Testing\n\n## Test paths\n\n- `test/**/*.test.js`\n';

// Commits an AC test of the unit and records it with --ac-tests.
function recordAcTests(root: string, id: string): void {
  commitAll(root, 'docs: approve');
  write(root, `test/${id}.test.js`, `// ${id}.AC-01\n`);
  commitAll(root, 'test: add the AC tests');
  ok(root, id, 'building', '--ac-tests');
}

function milestone(body = '## Goal\n\nA cart.\n\n## Acceptance criteria\n\n- AC-01: The cart shows the total, when an item is added.\n', fm = 'type: feature\nrigor: lean\nuat: no') {
  const root = project();
  write(root, TESTING, PATHS);
  write(root, '.specstral/initiatives/I-001-shop/plan.md', '---\nid: I-001\ntitle: shop\nstatus: active\n---\n');
  write(root, M, `---\nid: M-001\ntitle: cart\n${fm}\nstatus: planned\n---\n\n${body}`);
  commitAll(root);
  return root;
}

function quick(spec = 'Fix the footer.\n\n### Acceptance criteria\n\n- AC-01: The footer shows the year, when a page loads.\n', type = 'feature') {
  const root = project();
  write(root, TESTING, PATHS);
  write(root, Q, `---\nid: Q-002\ntitle: fix\ntype: ${type}\nrigor: lean\nstatus: planned\n---\n\n## Spec\n\n${spec}\n## Checklist\n\n- [ ] AC-01\n`);
  commitAll(root);
  return root;
}

function set(root: string, ...args: string[]) {
  return run(['set', ...args], root);
}

function ok(root: string, ...args: string[]): string {
  const result = set(root, ...args);
  assert.equal(result.status, 0, result.stderr);
  return result.stdout.trim();
}

function refused(root: string, args: string[], rule: string, code = 1): string {
  const result = set(root, ...args);
  assert.equal(result.status, code, `expected a refusal: ${result.stdout}`);
  assert.match(result.stderr, new RegExp(`^${rule}: .* Next: `));
  return result.stderr;
}

function field(text: string, key: string): string | undefined {
  return new RegExp(`\\n${key}: (.*)\\n`).exec(text)?.[1];
}

test('a milestone goes planned → defined → building → done', () => {
  const root = milestone();
  assert.match(ok(root, 'M-001', 'defined', '--approve'), /^M-001: planned → defined \(spec_hash [0-9a-f]{12}\)$/);
  assert.match(field(read(root, M), 'spec_hash') ?? '', /^[0-9a-f]{64}$/);
  assert.equal(ok(root, 'M-001', 'building'), 'M-001: defined → building');
  assert.equal(ok(root, 'M-001', 'building'), 'M-001: building → building');
  recordAcTests(root, 'M-001');
  write(root, REPORT, '---\nid: M-001\n---\n\n## Checklist\n\n- [x] AC-01\n- [x] review\n- [x] verify\n');
  assert.equal(ok(root, 'M-001', 'done'), 'M-001: building → done');
  assert.equal(field(read(root, M), 'status'), 'done');
});

test('defined needs --approve', () => {
  refused(milestone(), ['M-001', 'defined'], 'approval');
});

test('each wrong transition of a milestone is refused', () => {
  const root = milestone();
  refused(root, ['M-001', 'building'], 'transition');
  refused(root, ['M-001', 'done'], 'transition');
  refused(root, ['M-001', 'planned'], 'transition');
  ok(root, 'M-001', 'defined', '--approve');
  refused(root, ['M-001', 'done'], 'transition');
  ok(root, 'M-001', 'building');
  write(root, REPORT, '## Checklist\n\n- [x] AC-01\n');
  recordAcTests(root, 'M-001');
  ok(root, 'M-001', 'done');
  // Q-043.AC-01: a done milestone can be reopened (test/reopen-milestone.test.ts).
  assert.equal(ok(root, 'M-001', 'building'), 'M-001: done → building');
  ok(root, 'M-001', 'done');
  refused(root, ['M-001', 'done'], 'transition');
  refused(root, ['M-001', 'defined', '--approve'], 'transition');
  refused(root, ['M-001', 'released'], 'usage', 2);
});

test('approval is allowed from defined and building', () => {
  const root = milestone();
  ok(root, 'M-001', 'defined', '--approve');
  assert.match(ok(root, 'M-001', 'defined', '--approve'), /^M-001: defined → defined/);
  ok(root, 'M-001', 'building');
  assert.match(ok(root, 'M-001', 'defined', '--approve'), /^M-001: building → defined/);
});

test('an edit after approval is a hash mismatch at every later set', () => {
  const root = milestone();
  ok(root, 'M-001', 'defined', '--approve');
  write(root, M, read(root, M).replace('shows the total', 'shows the total and tax'));
  assert.match(refused(root, ['M-001', 'building'], 'spec-hash'), /M-001 spec\.md changed after approval\. Next: undo the edit, or get the user's yes/);
  ok(root, 'M-001', 'defined', '--approve');
  ok(root, 'M-001', 'building');
  write(root, M, read(root, M).replace('uat: no', 'uat: yes'));
  refused(root, ['M-001', 'building'], 'spec-hash');
  refused(root, ['M-001', 'done'], 'spec-hash');
  refused(root, ['M-001', 'building', '--ac-tests'], 'spec-hash');
});

test('a defined unit without spec_hash is a hash mismatch', () => {
  const root = milestone();
  write(root, M, read(root, M).replace('status: planned', 'status: defined'));
  assert.match(refused(root, ['M-001', 'building'], 'spec-hash'), /no spec_hash recorded/);
});

test('approval refuses open questions; a comment-only section is not open', () => {
  const root = milestone('## Goal\n\nA cart.\n\n## Open questions\n\n- Which currency?\n');
  assert.match(refused(root, ['M-001', 'defined', '--approve'], 'open-questions'), /1 open question\(s\): - Which currency\?/);
  write(root, M, read(root, M).replace('- Which currency?', '<!-- One "- <question>" line each. -->'));
  ok(root, 'M-001', 'defined', '--approve');
  const q = quick('Fix it.\n\n### Open questions\n\n- Which year format?\n');
  refused(q, ['Q-002', 'defined', '--approve'], 'open-questions');
});

// A quick spec with the ACs AC-01 to AC-<count> (M-041.AC-01).
function quickAcs(count: number): string {
  const acs = Array.from({ length: count }, (_, i) => `- AC-0${i + 1}: The footer shows item ${i + 1}, when a page loads.`).join('\n');
  return `Fix the footer.\n\n### Acceptance criteria\n\n${acs}\n`;
}

test('M-041.AC-01: quick approval accepts a quick with 6 ACs', () => {
  const root = quick(quickAcs(6));
  assert.match(ok(root, 'Q-002', 'defined', '--approve'), /^Q-002: planned → defined \(spec_hash [0-9a-f]{12}\)$/);
  assert.equal(field(read(root, Q), 'status'), 'defined');
});

test('M-041.AC-01: quick approval refuses a quick with 7 ACs with a quick-acs message that names the cap of 6', () => {
  const root = quick(quickAcs(7));
  const stderr = refused(root, ['Q-002', 'defined', '--approve'], 'quick-acs');
  assert.match(stderr, /\b6\b/, 'the message names the cap of 6');
  assert.doesNotMatch(stderr, /\b3\b/, 'the message names no cap of 3');
  assert.equal(field(read(root, Q), 'status'), 'planned');
  assert.equal(field(read(root, Q), 'spec_hash'), undefined);
});

test('milestone approval needs the uat field', () => {
  refused(milestone(undefined, 'type: feature\nrigor: lean'), ['M-001', 'defined', '--approve'], 'uat');
});

test('--ac-tests records HEAD with the hash prefix, once per approval', () => {
  const root = milestone();
  ok(root, 'M-001', 'defined', '--approve');
  ok(root, 'M-001', 'building');
  commitAll(root, 'docs: approve');
  write(root, 'test/cart.test.js', '// M-001.AC-01\n');
  commitAll(root, 'test: add the AC tests');
  const commit = sh(root, 'rev-parse', 'HEAD').trim();
  const hash12 = field(read(root, M), 'spec_hash')?.slice(0, 12);
  assert.equal(ok(root, 'M-001', 'building', '--ac-tests'), `M-001: building → building (AC-test commit ${commit.slice(0, 12)})`);
  assert.match(read(root, M), new RegExp(`\\nac_test_commits:\\n  - ${commit} ${hash12}\\n`));
  refused(root, ['M-001', 'building', '--ac-tests'], 'ac-tests');

  write(root, M, read(root, M).replace('when an item is added', 'when an item is added or removed'));
  ok(root, 'M-001', 'defined', '--approve');
  commitAll(root, 'docs: amend the cart');
  write(root, 'test/cart.test.js', '// M-001.AC-01 fixed\n');
  commitAll(root, 'test: fix the AC test');
  ok(root, 'M-001', 'building', '--ac-tests');
  const items = /\nac_test_commits:\n((?: {2}- .*\n)+)/.exec(read(root, M))?.[1]?.trim().split('\n');
  assert.equal(items?.length, 2);
});

test('--ac-tests is refused for non-feature units and outside building', () => {
  const root = milestone(undefined, 'type: guard\nrigor: lean\nuat: no');
  ok(root, 'M-001', 'defined', '--approve');
  refused(root, ['M-001', 'building', '--ac-tests'], 'ac-tests');
  refused(root, ['M-001', 'done', '--ac-tests'], 'usage', 2);
  refused(root, ['M-001', 'building', '--approve'], 'usage', 2);
});

test('done needs a closed checklist', () => {
  const root = milestone();
  ok(root, 'M-001', 'defined', '--approve');
  ok(root, 'M-001', 'building');
  assert.match(refused(root, ['M-001', 'done'], 'checklist'), /report\.md has no ## Checklist/);
  write(root, REPORT, '## Checklist\n\n<!-- one per AC -->\n');
  assert.match(refused(root, ['M-001', 'done'], 'checklist'), /empty checklist/);
  write(root, REPORT, '## Checklist\n\n- [x] AC-01\n- [ ] review\n');
  assert.match(refused(root, ['M-001', 'done'], 'checklist'), /1 open checklist item\(s\): review/);
  write(root, REPORT, '## Checklist\n\n- [x] AC-01\n- [X] review\n\n## Blockers\n\n- F-01: accepted later\n');
  recordAcTests(root, 'M-001');
  ok(root, 'M-001', 'done');
});

test('done refuses checklist lines that are not items, also in subsections', () => {
  for (const bad of ['  - [ ] nested', '* [ ] star', '- [ ]', '### Review\n\n- [ ] review']) {
    const root = milestone();
    ok(root, 'M-001', 'defined', '--approve');
    ok(root, 'M-001', 'building');
    write(root, REPORT, `## Checklist\n\n- [x] AC-01\n${bad}\n`);
    assert.match(refused(root, ['M-001', 'done'], 'checklist'), /lines that are not "- \[ \] <item>"/, bad);
  }
});

test('each wrong transition of a quick is refused', () => {
  const root = quick();
  refused(root, ['Q-002', 'building'], 'transition');
  refused(root, ['Q-002', 'done'], 'transition');
  refused(root, ['Q-002', 'released'], 'transition');
  refused(root, ['Q-002', 'planned'], 'transition');
  ok(root, 'Q-002', 'defined', '--approve');
  refused(root, ['Q-002', 'done'], 'transition');
  refused(root, ['Q-002', 'released'], 'transition');
  ok(root, 'Q-002', 'building');
  refused(root, ['Q-002', 'released'], 'transition');
  write(root, Q, read(root, Q).replace('- [ ] AC-01', '- [x] AC-01'));
  recordAcTests(root, 'Q-002');
  ok(root, 'Q-002', 'done');
  refused(root, ['Q-002', 'building'], 'transition');
  refused(root, ['Q-002', 'defined', '--approve'], 'transition');
  ok(root, 'Q-002', 'released');
  refused(root, ['Q-002', 'done'], 'transition');
  refused(root, ['Q-002', 'building'], 'transition');
});

test('--ac-tests works from defined, and needs a commit', () => {
  const root = milestone();
  ok(root, 'M-001', 'defined', '--approve');
  commitAll(root, 'docs: approve');
  write(root, 'test/cart.test.js', '// M-001.AC-01\n');
  commitAll(root, 'test: add the AC tests');
  assert.match(ok(root, 'M-001', 'building', '--ac-tests'), /^M-001: defined → building \(AC-test commit [0-9a-f]{12}\)$/);
  const fresh = tempDir();
  sh(fresh, 'init', '-q', '-b', 'main');
  write(fresh, '.specstral/config.yaml', 'default_rigor: lean\n');
  write(fresh, '.specstral/quick/Q-001-a.md', '---\nid: Q-001\ntitle: a\ntype: feature\nrigor: lean\nstatus: planned\n---\n\n## Spec\n\nA.\n');
  ok(fresh, 'Q-001', 'defined', '--approve');
  assert.match(refused(fresh, ['Q-001', 'building', '--ac-tests'], 'ac-tests'), /HEAD has no commit/);
});

test('a quick goes to released, and its hash covers only title, type, and ## Spec', () => {
  const root = quick();
  ok(root, 'Q-002', 'defined', '--approve');
  ok(root, 'Q-002', 'building');
  write(root, Q, read(root, Q).replace('- [ ] AC-01', '- [x] AC-01\n\n## Learnings\n\n- A learning.'));
  ok(root, 'Q-002', 'building');
  refused(root, ['Q-002', 'released'], 'transition');
  recordAcTests(root, 'Q-002');
  ok(root, 'Q-002', 'done');
  assert.equal(ok(root, 'Q-002', 'released'), 'Q-002: done → released');
  refused(root, ['Q-002', 'released'], 'transition');

  for (const [from, to] of [['Fix the footer.', 'Fix the header.'], ['title: fix', 'title: fix it'], ['type: feature', 'type: docs']]) {
    const q = quick();
    ok(q, 'Q-002', 'defined', '--approve');
    write(q, Q, read(q, Q).replace(from ?? '', to ?? ''));
    refused(q, ['Q-002', 'building'], 'spec-hash');
  }
  const q = quick();
  ok(q, 'Q-002', 'defined', '--approve');
  write(q, Q, read(q, Q).replace('rigor: lean', 'rigor: strict'));
  ok(q, 'Q-002', 'building');
});

test('an initiative is released only when it has milestones and all are done', () => {
  const root = project();
  write(root, '.specstral/initiatives/I-001-shop/plan.md', '---\nid: I-001\ntitle: shop\nstatus: active\n---\n');
  assert.match(refused(root, ['I-001', 'released'], 'initiative-release'), /has no milestones/);
  write(root, M, '---\nid: M-001\ntitle: cart\ntype: feature\nrigor: lean\nstatus: planned\n---\n');
  assert.match(refused(root, ['I-001', 'released'], 'initiative-release'), /not done: M-001 \(planned\)/);
  write(root, M, '---\nid: M-001\ntitle: cart\ntype: feature\nrigor: lean\nstatus: done\n---\n');
  assert.equal(ok(root, 'I-001', 'released'), 'I-001: active → released');
  refused(root, ['I-001', 'released'], 'transition');
  refused(root, ['I-001', 'active'], 'transition');
});

test('set rewrites only the CLI-owned lines; all other bytes stay', () => {
  const body = '## Goal\n\n<!-- comment -->\nA  cart   with  odd   spacing.   \n\n---\n\n## Acceptance criteria\n\n- AC-01: The cart shows the total, when an item is added.\n';
  const root = milestone(body, '# a frontmatter comment\ntype:   feature\nrigor: "lean"\nuat: no');
  const before = read(root, M);
  ok(root, 'M-001', 'defined', '--approve');
  ok(root, 'M-001', 'building');
  commitAll(root);
  write(root, 'test/cart.test.js', '// M-001.AC-01\n');
  commitAll(root, 'test: add the AC tests');
  ok(root, 'M-001', 'building', '--ac-tests');
  const hash = field(read(root, M), 'spec_hash') ?? '';
  const commit = sh(root, 'rev-parse', 'HEAD').trim();
  const expected = before
    .replace('status: planned\n---\n', `status: building\nspec_hash: ${hash}\nac_test_commits:\n  - ${commit} ${hash.slice(0, 12)}\n---\n`);
  assert.equal(read(root, M), expected);
});

test('set handles mixed line endings: CLI lines change, all other bytes stay', () => {
  const root = milestone();
  const mixed = read(root, M).replace('## Goal\n\nA cart.\n', '## Goal\r\n\r\nA cart.\r\n');
  write(root, M, mixed);
  ok(root, 'M-001', 'defined', '--approve');
  const hash = field(read(root, M), 'spec_hash') ?? '';
  assert.equal(read(root, M), mixed.replace('status: planned\n', `status: defined\nspec_hash: ${hash}\n`));
  ok(root, 'M-001', 'building');
});

test('set keeps CRLF line endings', () => {
  const root = milestone();
  write(root, M, read(root, M).replaceAll('\n', '\r\n'));
  ok(root, 'M-001', 'defined', '--approve');
  ok(root, 'M-001', 'building');
  const text = read(root, M);
  assert.equal(text.split('\r\n').length - 1, text.split('\n').length - 1);
  assert.match(text, /\r\nstatus: building\r\nspec_hash: [0-9a-f]{64}\r\n---\r\n/);
});

test('set refuses unknown units and IDs without states', () => {
  const root = milestone();
  refused(root, ['M-009', 'building'], 'unknown-unit');
  refused(root, ['R-001', 'done'], 'usage', 2);
  refused(root, ['M-001'], 'usage', 2);
  refused(root, ['M-001', 'finished'], 'usage', 2);
});

// A feature milestone, building, with its AC-test commit and a closed checklist.
function readyForDone(): string {
  const root = milestone();
  ok(root, 'M-001', 'defined', '--approve');
  ok(root, 'M-001', 'building');
  recordAcTests(root, 'M-001');
  write(root, REPORT, '## Checklist\n\n- [x] AC-01\n');
  commitAll(root, 'docs: record the build');
  return root;
}

test('done refuses a feature unit without an AC-test commit under its current approval', () => {
  const root = milestone();
  ok(root, 'M-001', 'defined', '--approve');
  ok(root, 'M-001', 'building');
  write(root, REPORT, '## Checklist\n\n- [x] AC-01\n');
  assert.match(refused(root, ['M-001', 'done'], 'ac-tests'), /M-001 has no AC-test commit recorded under its current approval \([0-9a-f]{12}\)\. Next: commit the AC tests/);
  const amended = readyForDone();
  write(amended, M, read(amended, M).replace('when an item is added', 'when an item is added or removed'));
  ok(amended, 'M-001', 'defined', '--approve');
  ok(amended, 'M-001', 'building');
  refused(amended, ['M-001', 'done'], 'ac-tests');
});

test('done refuses on each tamper issue', () => {
  const changed = readyForDone();
  write(changed, 'test/M-001.test.js', '// M-001.AC-01 weaker\n');
  assert.match(refused(changed, ['M-001', 'done'], 'tamper'), /test\/M-001\.test\.js: AC test of M-001 has an uncommitted change\..* Run specstral check M-001 for the list\./);
  commitAll(changed, 'fix: weaken the test');
  assert.match(refused(changed, ['M-001', 'done'], 'tamper'), /AC test of M-001 was changed in [0-9a-f]{12}, after its AC-test commit/);
  const deleted = readyForDone();
  sh(deleted, 'rm', '-q', 'test/M-001.test.js');
  commitAll(deleted, 'test: remove the test');
  assert.match(refused(deleted, ['M-001', 'done'], 'tamper'), /was deleted in/);

  const production = milestone();
  ok(production, 'M-001', 'defined', '--approve');
  ok(production, 'M-001', 'building');
  commitAll(production, 'docs: approve');
  write(production, 'test/M-001.test.js', '// M-001.AC-01\n');
  write(production, 'src/cart.js', 'export {};\n');
  commitAll(production, 'test: add the AC tests');
  // set --ac-tests refuses a mixed commit (Q-021 D-01), so the fixture records it directly.
  writeAcTestCommit(production, M, sh(production, 'rev-parse', 'HEAD').trim());
  write(production, REPORT, '## Checklist\n\n- [x] AC-01\n');
  assert.match(refused(production, ['M-001', 'done'], 'tamper'), /touches src\/cart\.js, which is not under the test paths/);
  assert.equal(field(read(production, M), 'status'), 'building');
});

test('done refuses a feature unit without test paths, and allows a guard unit without AC tests', () => {
  const root = readyForDone();
  write(root, TESTING, '# Testing\n');
  refused(root, ['M-001', 'done'], 'test-paths');
  const guard = milestone(undefined, 'type: guard\nrigor: lean\nuat: no');
  ok(guard, 'M-001', 'defined', '--approve');
  ok(guard, 'M-001', 'building');
  write(guard, REPORT, '## Checklist\n\n- [x] AC-01: npm run lint passes\n');
  assert.equal(ok(guard, 'M-001', 'done'), 'M-001: building → done');
});

test('set refuses a milestone that is only a row, and an initiative release with a full row left', () => {
  const root = project();
  const plan = (...lines: string[]) =>
    write(root, '.specstral/initiatives/I-001-shop/plan.md', `---\nid: I-001\ntitle: shop\nstatus: active\n---\n\n## Milestones\n\n| ID | Slug | Type | Rigor | Goal | Scope sketch |\n|---|---|---|---|---|---|\n${lines.join('\n')}\n`);
  plan('| M-001 | cart | | | → spec.md | |', '| M-002 | tags | feature | lean | Tag links | `--tag` |');
  write(root, M, '---\nid: M-001\ntitle: cart\ntype: feature\nrigor: lean\nstatus: done\n---\n');
  const row = set(root, 'M-002', 'defined', '--approve');
  assert.equal(row.status, 1);
  assert.match(row.stderr, /^milestone-row: M-002 is a milestone row in \.specstral\/initiatives\/I-001-shop\/plan\.md, with no folder yet\. Next: run \/specstral:define M-002;/);
  assert.match(refused(root, ['I-001', 'released'], 'initiative-release'), /only a row: M-002\./);
  plan('| M-001 | cart | | | → spec.md | |');
  assert.equal(ok(root, 'I-001', 'released'), 'I-001: active → released');
});
