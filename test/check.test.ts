import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, rmSync, symlinkSync } from 'node:fs';
import { join } from 'node:path';
import { run, project, write, read, sh, commitAll, tempDir, clientRepo, workspaceKey, ignore, literal, BROKEN_WORKSPACES, INVALID_WORKSPACES } from './helpers.ts';
import { milestoneHash, quickHash } from '../src/hash.ts';

const I = '.specstral/initiatives/I-001-shop';
const SPEC = `${I}/milestones/M-001-cart/spec.md`;
const REPORT = `${I}/milestones/M-001-cart/report.md`;
const PLAN = `${I}/milestones/M-001-cart/plan.md`;
const DESIGN = `${I}/milestones/M-002-look/spec.md`;
const Q = '.specstral/quick/Q-003-footer.md';
const ROADMAP = '.specstral/roadmap.md';
const CONFIG = '.specstral/config.yaml';

const FILES: Record<string, string> = {
  [CONFIG]: 'default_branch: main\ndefault_rigor: lean\nversion_scheme: semver\nversion_files: [package.json]\nagents:\n  lean: opus medium\n',
  [ROADMAP]: '## Backlog\n\n- B-001: Export the cart (added 2026-01-02)\n\n## Deferred\n\n- Review prices (due M-002)\n\n## Manual actions\n\n- M-001: Create the payment API key\n- setup: Turn on branch protection\n',
  [`${I}/plan.md`]: '---\nid: I-001\ntitle: shop\nstatus: active\n---\n\n## Summary\n\nA shop.\n\n## Milestones\n\n| ID | Slug | Type | Rigor | Goal | Scope sketch |\n|---|---|---|---|---|---|\n| M-001 | cart | | | → spec.md | |\n| M-002 | look | | | → spec.md | |\n\n## Decisions\n\n| ID | Decision | Why | Rejected alternative |\n|---|---|---|---|\n| D-01 | One SQLite file | One user | Postgres |\n',
  [SPEC]: [
    '---', 'id: M-001', 'title: cart', 'type: feature', 'rigor: lean', 'uat: no', 'status: building', 'spec_hash: HASH', '---', '',
    '## Goal', '', 'A cart (see I-001.D-01).', '',
    '## Acceptance criteria', '', '- AC-01: The cart shows the total, when an item is added.', '- AC-02: The cart is empty, when the page loads.', '',
    '## Decisions', '', '| ID | Decision | Why | Rejected alternative |', '|---|---|---|---|', '| D-01 | Guest only | Small slice | Accounts |', '',
    '## Amendments', '', '- D-02: AC-02 also covers a reload.', '',
  ].join('\n'),
  [REPORT]: [
    '---', 'id: M-001', 'changelog:', '  - "Added: a cart"', '---', '',
    '## Checklist', '', '- [x] M-001.AC-01', '- [ ] review', '',
    '## AC tests', '', '- 1a2b3c4: npm test → 2 failing: no cart', '',
    '## Blockers', '', '- F-01: the total rounds wrong', '- Gate 3: drop AC-02?', '- Agent: reviewer (review): no result in its return shape', '',
    '## Findings', '', '| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |', '|---|---|---|---|---|---|---|---|',
    '| F-01 | Medium | high | no | combined | src/cart.ts:12 | rounding | open |', '',
    '## Decisions', '', '| ID | Decision | Why | Rejected alternative |', '|---|---|---|---|', '| D-03 | Round half up | Matches the shop | Banker\'s rounding |', '',
    '## Learnings', '', '- Prices are integers in cents.', '',
  ].join('\n'),
  [DESIGN]: '---\nid: M-002\ntitle: look\ntype: design\nrigor: lean\nstatus: planned\n---\n\n## Goal\n\nThe look.\n',
  [Q]: [
    '---', 'id: Q-003', 'title: footer', 'type: feature', 'rigor: lean', 'status: building', 'spec_hash: HASH', '---', '',
    '## Spec', '', 'Fix the footer.', '', '### Acceptance criteria', '', '- AC-01: The footer shows the year, when a page loads (like M-001.AC-02).', '',
    '### Amendments', '', '- D-01: also the print view.', '',
    '## Route', '', 'quick', '',
    '## Checklist', '', '- [ ] AC-01', '',
  ].join('\n'),
  '.specstral/research/R-004-prices.md': '---\nid: R-004\ntitle: prices\ndate: 2026-01-03\n---\n\n## Summary\n\nFor Q-003 and M-001.\n',
};

function base(files: Record<string, string> = {}, options: { git?: boolean } = {}): string {
  const root = project('', options);
  for (const [path, content] of Object.entries({ ...FILES, ...files })) write(root, path, content);
  rehash(root);
  return root;
}

function rehash(root: string): void {
  write(root, SPEC, read(root, SPEC).replace(/spec_hash: .*/, 'spec_hash: HASH').replace('HASH', milestoneHash(read(root, SPEC).replace(/spec_hash: .*/, 'spec_hash: HASH'))));
  write(root, Q, read(root, Q).replace(/spec_hash: .*/, 'spec_hash: HASH').replace('HASH', quickHash(read(root, Q))));
}

function edit(root: string, path: string, from: string | RegExp, to: string, keepHash = true): void {
  const text = read(root, path);
  const next = text.replace(from, to);
  assert.notEqual(next, text, `edit did not apply: ${String(from)}`);
  write(root, path, next);
  if (keepHash) rehash(root);
}

function check(root: string, ...args: string[]) {
  return run(['check', ...args], root);
}

// The issue lines without the summary line.
function issues(root: string, ...args: string[]): string[] {
  return check(root, ...args).stdout.trim().split('\n').slice(0, -1);
}

// The issues without the empty-section and template-comment warnings, for tests of other rules.
function others(root: string, ...args: string[]): string[] {
  return issues(root, ...args).filter((l) => !/ (empty-section|template-comment): /.test(l));
}

function only(root: string, pattern: RegExp, ...args: string[]): void {
  onlyIn(issues(root, ...args), pattern);
}

function onlyIn(found: string[], pattern: RegExp): void {
  assert.equal(found.length, 1, found.join('\n'));
  assert.match(found[0] ?? '', pattern);
  assert.match(found[0] ?? '', / Next: \S/);
}

test('a valid project passes with exit 0', () => {
  const root = base();
  const result = check(root);
  assert.equal(result.stdout, 'check: 0 errors, 0 warnings\n');
  assert.equal(result.status, 0);
});

test('an error prints the issue format and exits 1', () => {
  const root = base();
  edit(root, `${I}/plan.md`, 'status: active', 'status: open');
  const result = check(root);
  assert.equal(result.status, 1);
  assert.equal(
    result.stdout,
    'error .specstral/initiatives/I-001-shop/plan.md:4 frontmatter: status: "open" is not one of active, released. Next: fix the value of "status".\ncheck: 1 errors, 0 warnings\n',
  );
});

test('frontmatter: YAML subset, unknown and missing fields', () => {
  let root = base();
  edit(root, REPORT, 'id: M-001', 'id: M-001\nowner: me');
  only(root, /^error \S+report\.md:3 frontmatter: unknown field "owner"\./);
  root = base();
  edit(root, Q, 'title: footer', 'title: a: b');
  only(root, /^error \S+Q-003-footer\.md:3 frontmatter: title: plain value contains/);
  root = base();
  edit(root, SPEC, 'uat: no\n', '', false);
  assert.match(issues(root).join('\n'), /frontmatter: missing field "uat"/);
  root = base();
  edit(root, '.specstral/research/R-004-prices.md', 'date: 2026-01-03', 'date: soon');
  only(root, /frontmatter: date: "soon" is not a YYYY-MM-DD date/);
});

test('id: the frontmatter id matches the path', () => {
  const root = base();
  edit(root, REPORT, 'id: M-001', 'id: M-002');
  only(root, /^error \S+report\.md:2 id: id is M-002, but the path says M-001\./);
});

test('spec-hash: a defined or building unit whose spec changed', () => {
  const root = base();
  edit(root, SPEC, 'A cart', 'A big cart', false);
  only(root, /^error \S+M-001-cart\/spec\.md:8 spec-hash: M-001 is building, but its spec changed after approval\./);
  edit(root, SPEC, 'status: building', 'status: done', false);
  assert.doesNotMatch(issues(root).join('\n'), /spec-hash/);
  const q = base();
  edit(q, Q, '- [ ] AC-01', '- [x] AC-01', false);
  assert.deepEqual(issues(q), [], 'the quick checklist is not in the hash');
  edit(q, Q, 'Fix the footer.', 'Fix the header.', false);
  only(q, /Q-003-footer\.md:7 spec-hash:/);
});

test('design-uat: a design milestone needs uat: yes', () => {
  const root = base();
  edit(root, DESIGN, 'status: planned', 'uat: no\nstatus: planned');
  only(root, /^error \S+M-002-look\/spec\.md:6 design-uat: M-002 is a design milestone with uat: no\./);
  edit(root, DESIGN, 'uat: no', 'uat: yes');
  assert.deepEqual(issues(root), []);
});

test('reference: unknown bare IDs and undefined local IDs fail', () => {
  let root = base();
  edit(root, REPORT, '- Prices are integers in cents.', '- Like M-009 and R-010.');
  assert.deepEqual(issues(root).map((l) => l.replace(/^.*reference: /, '').replace(/ Next.*/, '')), [
    'M-009 does not exist in any worktree or branch.',
    'R-010 does not exist in any worktree or branch.',
  ]);
  root = base();
  edit(root, Q, 'like M-001.AC-02', 'like M-001.AC-07');
  only(root, /Q-003-footer\.md:\d+ reference: M-001\.AC-07 is not defined in M-001\./);
  root = base();
  edit(root, SPEC, 'I-001.D-01', 'I-001.D-02');
  only(root, /reference: I-001\.D-02 is not defined in I-001\./);
});

test('reference: amendments, report decisions, findings, and plan tasks define local IDs', () => {
  const root = base({ [PLAN]: '## Tasks\n\n- T-01: Add the cart store.\n' });
  edit(root, ROADMAP, '- Review prices (due M-002)', '- Review M-001.D-02, M-001.D-03, M-001.F-01, M-001.T-01 (due M-002)');
  assert.deepEqual(issues(root), []);
  edit(root, ROADMAP, 'M-001.T-01', 'M-001.T-02');
  only(root, /roadmap\.md:\d+ reference: M-001\.T-02 is not defined in M-001\./);
});

test('reference: HTML comments and B IDs are not checked', () => {
  const root = base();
  edit(root, REPORT, '- Prices are integers in cents.', '- Prices are integers, see B-999. <!-- Example: M-777.AC-01 -->');
  assert.deepEqual(others(root), []);
});

test('reference: IDs in fenced code are not checked', () => {
  const root = base({ '.specstral/assets/notes.md': 'Sample:\n\n```\nM-777 and M-777.AC-01\n```\n' });
  assert.deepEqual(issues(root), []);
});

test('reference: an ID on another branch exists', () => {
  const root = base();
  commitAll(root);
  sh(root, 'switch', '-q', '-c', 'q-005-other');
  write(root, '.specstral/quick/Q-005-other.md', '---\nid: Q-005\ntitle: other\ntype: feature\nrigor: lean\nstatus: planned\n---\n');
  commitAll(root);
  sh(root, 'switch', '-q', 'main');
  edit(root, REPORT, '- Prices are integers in cents.', '- See Q-005 and Q-005.AC-01.');
  assert.deepEqual(issues(root), []);
});

test('reference: an ID that was a milestone row or a milestone folder in the history is known (M-011.AC-03)', () => {
  const root = base();
  const plan = `${I}/plan.md`;
  edit(root, plan, '| M-002 | look | | | → spec.md | |\n', '| M-002 | look | | | → spec.md | |\n| M-005 | tags | feature | lean | Tags | `--tag` |\n');
  commitAll(root);
  write(root, `${I}/milestones/M-006-extra/spec.md`, '---\nid: M-006\ntitle: extra\ntype: feature\nrigor: lean\nstatus: planned\n---\n');
  commitAll(root);
  edit(root, plan, '| M-005 | tags | feature | lean | Tags | `--tag` |\n', '');
  rmSync(join(root, `${I}/milestones/M-006-extra`), { recursive: true });
  commitAll(root);
  edit(root, REPORT, '- Prices are integers in cents.', '- M-005 and M-006 left the plan.');
  assert.deepEqual(issues(root), []);
  sh(root, 'switch', '-q', '-c', 'i-002-later');
  edit(root, plan, '| M-002 | look | | | → spec.md | |\n', '| M-002 | look | | | → spec.md | |\n| M-007 | dark | feature | lean | Dark mode | `--dark` |\n');
  commitAll(root);
  edit(root, plan, '| M-007 | dark | feature | lean | Dark mode | `--dark` |\n', '');
  commitAll(root);
  sh(root, 'switch', '-q', 'main');
  edit(root, REPORT, '- Prices are integers in cents.', '- M-005, M-006, and M-007 left the plan.');
  assert.deepEqual(issues(root), [], 'the history of another ref counts too');
});

test('reference: an ID that was only text in the history still fails (M-011.AC-04)', () => {
  const root = base();
  edit(root, `${I}/plan.md`, '| D-01 | One SQLite file | One user | Postgres |', '| D-01 | One SQLite file, not M-009 | One user | Postgres |');
  edit(root, ROADMAP, '- Review prices (due M-002)', '- Review prices (due M-008)');
  commitAll(root);
  edit(root, `${I}/plan.md`, ', not M-009', '');
  edit(root, ROADMAP, '(due M-008)', '(due M-002)');
  commitAll(root);
  edit(root, REPORT, '- Prices are integers in cents.', '- Like M-008 and M-009.');
  assert.deepEqual(issues(root).map((l) => l.replace(/^.*reference: /, '').replace(/ Next.*/, '')), [
    'M-008 does not exist in any worktree or branch.',
    'M-009 does not exist in any worktree or branch.',
  ]);
});

test('reference: a blocker F-## is in the same file\'s Findings', () => {
  const root = base();
  edit(root, REPORT, '- F-01: the total', '- F-02: the total');
  only(root, /report\.md:\d+ reference: blocker F-02 is not in ## Findings of this file\./);
});

test('duplicate-id: local IDs across the files of one unit', () => {
  let root = base();
  edit(root, REPORT, '| D-03 |', '| D-02 |');
  only(root, /report\.md:\d+ duplicate-id: M-001\.D-02 is defined twice \(first at \S+spec\.md:\d+\)\./);
  root = base();
  edit(root, SPEC, '- AC-02: The cart is empty, when the page loads.', '- AC-02: The cart is empty, when the page loads.\n- AC-01: Again.');
  only(root, /spec\.md:19 duplicate-id: M-001\.AC-01 is defined twice/);
  root = base({ [PLAN]: '## Tasks\n\n- T-01: Add the cart store.\n- T-01: Show the total.\n' });
  only(root, /plan\.md:4 duplicate-id: M-001\.T-01 is defined twice \(first at \S+plan\.md:3\)\./);
});

test('duplicate-id: global unit IDs and backlog rows', () => {
  let root = base();
  write(root, '.specstral/quick/Q-003-again.md', read(root, Q));
  only(root, /Q-003-footer\.md duplicate-id: Q-003 is also \S+Q-003-again\.md\./);
  root = base();
  edit(root, ROADMAP, '(added 2026-01-02)\n', '(added 2026-01-02)\n- B-001: Again (added 2026-01-03)\n');
  only(root, /roadmap\.md:4 duplicate-id: B-001 is also at line 3\./);
});

test('section: each line contract fails on a bad line', () => {
  const cases: Array<[string, string, string, RegExp]> = [
    [REPORT, '- [x] M-001.AC-01', '- [done] M-001.AC-01', /## Checklist line does not match "- \[ \] <item>"/],
    [REPORT, '- F-01: the total', '- Bug: the total', /## Blockers line does not match/],
    [REPORT, '- 1a2b3c4: npm test → 2 failing: no cart', '- 1a2b3c4: npm test', /## AC tests line does not match/],
    [REPORT, '- Prices are integers in cents.', 'Prices are integers in cents.', /## Learnings line does not match/],
    [SPEC, '- AC-02: The cart', '- AC-02:The cart', /## Acceptance criteria line does not match/],
    [SPEC, '- D-02: AC-02 also', '- AC-02 also', /## Amendments line does not match/],
    [Q, '- D-01: also the print view.', 'Also the print view.', /## Amendments line does not match/],
    [Q, '- AC-01: The footer', 'AC-01: The footer', /## Acceptance criteria line does not match/],
    [ROADMAP, '- B-001: Export the cart (added 2026-01-02)', '- B-001: Export the cart', /## Backlog line does not match/],
    [ROADMAP, '- setup: Turn on', '- Turn on', /## Manual actions line does not match/],
    [Q, 'quick\n', 'maybe\n', /## Route line "maybe" is not "quick"/],
    [Q, 'quick\n', 'quick\nmore\n', /## Route has more than one line/],
    [PLAN, '- T-01: Add', 'T-01 Add', /plan\.md:3 section: ## Tasks line does not match "- T-01: <task>"/],
  ];
  for (const [path, from, to, pattern] of cases) {
    const root = base({ [PLAN]: '## Tasks\n\n- T-01: Add the cart store.\n' });
    edit(root, path, from, to);
    only(root, pattern);
  }
});

test('section: open questions are "- <question>" lines', () => {
  const root = base();
  edit(root, DESIGN, '## Goal', '## Open questions\n\n- Which colors?\n\n## Goal');
  assert.deepEqual(issues(root), []);
  edit(root, DESIGN, '- Which colors?', 'Which colors?');
  only(root, /## Open questions line does not match "- <question>"/);
});

test('section: tables need the header, the cell count, the ID form, and a severity', () => {
  const cases: Array<[string, string, string, RegExp]> = [
    [REPORT, '| ID | Severity |', '| ID | Level |', /## Findings must be a table with the header \| ID \| severity \|/],
    [REPORT, '| combined | src/cart.ts:12 |', '| combined |', /## Findings row has 7 cells, not 8/],
    [REPORT, '| F-01 | Medium |', '| F-01 | Urgent |', /severity "Urgent" is not Critical, High, Medium, or Low/],
    [SPEC, '| D-01 | Guest only |', '| 1 | Guest only |', /## Decisions ID "1" is not D-##/],
    [SPEC, '| ID | Decision | Why | Rejected alternative |', '| ID | Decision | Why |', /## Decisions must be a table/],
    [SPEC, '| ID | Decision | Why | Rejected alternative |\n|---|---|---|---|\n| D-01 | Guest only | Small slice | Accounts |', 'D-01: Guest only', /## Decisions must be a table/],
  ];
  for (const [path, from, to, pattern] of cases) {
    const root = base();
    edit(root, path, from, to);
    only(root, pattern);
  }
  const bad = base();
  edit(bad, REPORT, '| F-01 | Medium |', '| F1 | Medium |');
  assert.match(issues(bad).join('\n'), /## Findings ID "F1" is not F-##/);
  assert.match(issues(bad).join('\n'), /blocker F-01 is not in ## Findings/);
  const root = base();
  edit(root, REPORT, '| ID | Severity | Confidence |', '| id | SEVERITY | confidence |');
  assert.deepEqual(issues(root), [], 'header names match in any case');
});

test('section: a contract section appears once', () => {
  const root = base();
  edit(root, REPORT, '## Learnings', '## Checklist\n\n- [x] more\n\n## Learnings');
  only(root, /## Checklist appears 2 times/);
});

test('config: keys, values, and a missing file', () => {
  let root = base();
  edit(root, CONFIG, 'version_scheme: semver', 'version_scheme: calver');
  edit(root, CONFIG, 'version_files: [package.json]', 'version_files: [package.json]\nsandbox: none');
  assert.deepEqual(issues(root).map((l) => l.replace(/ Next.*/, '')), [
    'error .specstral/config.yaml:3 config: version_scheme: "calver" is not one of semver, none.',
    'error .specstral/config.yaml:5 config: unknown field "sandbox".',
  ]);
  root = base();
  rmSync(join(root, CONFIG));
  only(root, /^error \.specstral\/config\.yaml config: no config\.yaml\. Next: run \/specstral:setup\./);
});

test('missing-file and unit-name: a milestone without spec.md, and stray files', () => {
  const root = base();
  write(root, `${I}/milestones/M-005-empty/report.md`, '## Checklist\n\n- [ ] a\n');
  assert.match(issues(root).join('\n'), /M-005-empty\/spec\.md missing-file: M-005 has no spec\.md\./);
  const strays = base();
  write(strays, '.specstral/quick/notes.md', 'x');
  write(strays, '.specstral/quick/.DS_Store', 'x');
  write(strays, `${I}/milestones/draft/spec.md`, 'x');
  const found = issues(strays);
  assert.equal(found.length, 2);
  for (const line of found) assert.match(line, /^warn \S+ unit-name: "(notes\.md|draft)" is not a unit name/);
  assert.equal(check(strays).status, 0, 'warnings do not fail');
});

test('check <ID> covers that unit\'s files and global duplicates only', () => {
  const root = base();
  edit(root, Q, 'quick\n', 'maybe\n');
  edit(root, CONFIG, 'version_scheme: semver', 'version_scheme: calver');
  write(root, '.specstral/research/R-004-again.md', read(root, '.specstral/research/R-004-prices.md'));
  assert.deepEqual(issues(root, 'M-001'), [issues(root).find((l) => l.includes('R-004-again')) ?? 'missing']);
  assert.equal(issues(root, 'Q-003').length, 2);
  const missing = check(root, 'M-009');
  assert.equal(missing.status, 1);
  assert.match(missing.stderr, /^unknown-unit: M-009/);
  assert.equal(check(root, 'B-001').status, 2);
});

test('check works without git, and refuses without .specstral/', () => {
  const root = base({}, { git: false });
  assert.equal(check(root).stdout, 'check: 0 errors, 0 warnings\n');
  const empty = check(tempDir());
  assert.equal(empty.status, 1);
  assert.match(empty.stderr, /^setup: no \.specstral\/ folder\. Next: run \/specstral:setup\./);
});

function sized(n: number): string {
  return `# File\n\n${'a'.repeat(n - 9)}\n`;
}

test('cap: a hard cap warns over the cap and fails over 1.5×', () => {
  const root = base({ '.specstral/constitution.md': sized(10_000) });
  assert.deepEqual(issues(root), []);
  write(root, '.specstral/constitution.md', sized(10_001));
  only(root, /^warn \.specstral\/constitution\.md cap: constitution\.md is 10,001 chars, over the hard cap of 10,000\. Next: split the file or link/);
  assert.equal(check(root).status, 0);
  write(root, '.specstral/constitution.md', sized(15_001));
  only(root, /^error \.specstral\/constitution\.md cap: constitution\.md is 15,001 chars, over 1\.5× the hard cap of 10,000\./);
  assert.equal(check(root).status, 1);
});

// The block cap is 4,500 chars since the workspace line (M-014 D-10).
test('cap: the AGENTS.md cap counts the managed block with its markers', () => {
  const block = (n: number) => `<!-- specstral:start -->\n${'b'.repeat(n - 48)}\n<!-- specstral:end -->`;
  assert.equal([...block(4_500)].length, 4_500);
  const root = base({ 'AGENTS.md': `# Agents\n\n${'c'.repeat(5_000)}\n\n${block(4_500)}\n` });
  assert.deepEqual(issues(root), [], 'text outside the block does not count');
  write(root, 'AGENTS.md', `# Agents\n\n${block(4_501)}\n`);
  only(root, /^warn AGENTS\.md:3 cap: the AGENTS\.md managed block is 4,501 chars, over the hard cap of 4,500\./);
  write(root, 'AGENTS.md', `# Agents\n\n${block(6_750)}\n`);
  only(root, /^warn AGENTS\.md:3 cap: the AGENTS\.md managed block is 6,750 chars, over the hard cap of 4,500\./);
  write(root, 'AGENTS.md', `# Agents\n\n${block(6_751)}\n`);
  only(root, /^error AGENTS\.md:3 cap: the AGENTS\.md managed block is 6,751 chars, over 1\.5× the hard cap of 4,500\./);
});

test('cap: a soft cap only warns, also over 1.5×', () => {
  const root = base({ '.specstral/vision.md': sized(7_501) });
  only(root, /^warn \.specstral\/vision\.md cap: vision\.md is 7,501 chars, over the soft cap of 5,000\./);
  assert.equal(check(root).status, 0);
  edit(root, SPEC, '## Goal\n\nA cart', `## Goal\n\n${'d'.repeat(45_000)} A cart`);
  assert.match(issues(root, 'M-001').join('\n'), /^warn \S+M-001-cart\/spec\.md cap: the milestone spec\.md is [\d,]+ chars, over the soft cap of 30,000\./);
  assert.equal(check(root, 'M-001').status, 0);
  assert.doesNotMatch(issues(root, 'M-001').join('\n'), /vision\.md/, 'check <ID> measures only that unit');
});

test('summary: a summary over 2,000 chars, and a long report.md without one, warn', () => {
  const root = base();
  edit(root, `${I}/plan.md`, 'A shop.', 'e'.repeat(2_001));
  only(root, /^warn \S+I-001-shop\/plan\.md:7 summary: ## Summary is 2,001 chars, over the soft cap of 2,000\./);
  edit(root, `${I}/plan.md`, 'e'.repeat(2_001), 'e'.repeat(2_000));
  assert.deepEqual(issues(root), []);
  edit(root, REPORT, '- Prices are integers in cents.', `- ${'f'.repeat(6_000)}`);
  only(root, /^warn \S+M-001-cart\/report\.md summary: report\.md is over 6,000 chars and has no ## Summary\./);
  edit(root, REPORT, '---\n\n## Checklist', '---\n\n## Summary\n\nA cart.\n\n## Checklist');
  assert.deepEqual(issues(root), []);
  assert.equal(check(root).status, 0);
});

test('section: a subsection inside ## Checklist fails', () => {
  const root = base();
  edit(root, REPORT, '- [ ] review', '- [ ] review\n\n### Later\n\n- [ ] docs');
  only(root, /^error \S+report\.md:12 section: ## Checklist has the subsection "### Later"\./);
  const q = base();
  edit(q, Q, '- [ ] AC-01', '### AC\n\n- [ ] AC-01', false);
  assert.match(issues(q).join('\n'), /Q-003-footer\.md:\d+ section: ## Checklist has the subsection "### AC"/);
});

test('section: an empty open questions section fails, except on a planned unit', () => {
  const root = base();
  edit(root, SPEC, '## Decisions', '## Open questions\n\n<!-- One "- <question>" line each. -->\n\n## Decisions');
  onlyIn(others(root), /^error \S+M-001-cart\/spec\.md:\d+ section: ## Open questions is empty, and M-001 is building\. Next: remove the section/);
  edit(root, DESIGN, '## Goal', '## Open questions\n\n## Goal');
  assert.equal(others(root).length, 1, 'a planned milestone file keeps the template section');
  const q = base();
  edit(q, Q, '### Amendments', '### Open questions\n\n### Amendments');
  only(q, /Q-003-footer\.md:\d+ section: ### Open questions is empty, and Q-003 is building\./);
});

test('type-uat: guard, spike, and docs milestones need uat: no', () => {
  for (const type of ['guard', 'spike', 'docs']) {
    const root = base();
    edit(root, DESIGN, 'type: design\nrigor: lean\n', `type: ${type}\nrigor: lean\nuat: yes\n`);
    only(root, new RegExp(`^error \\S+M-002-look/spec\\.md:6 type-uat: M-002 is a ${type} milestone with uat: yes\\. Next: write uat: no`));
    edit(root, DESIGN, 'uat: yes', 'uat: no');
    assert.deepEqual(issues(root), []);
  }
});

const TESTING = '.specstral/testing.md';
const PATHS = '# Testing\n\n## Test paths\n\n- `test/**/*.test.ts`\n';
const TESTS = { 'test/cart.test.ts': '// M-001.AC-01\n// M-001.AC-02\n' };

// Commits the test files as an AC-test commit of M-001, and records it under the current
// spec_hash (or under an older one). Returns the commit.
function acTestCommit(root: string, tests: Record<string, string> = TESTS, current = true, before = () => {}): string {
  commitAll(root, 'docs: plan');
  before();
  for (const [path, content] of Object.entries(tests)) write(root, path, content);
  commitAll(root, 'test: add the AC tests');
  const commit = sh(root, 'rev-parse', 'HEAD').trim();
  const hash12 = current ? (/spec_hash: (\w{12})/.exec(read(root, SPEC))?.[1] ?? '') : '0'.repeat(12);
  const text = read(root, SPEC);
  const items = /ac_test_commits:\n/.test(text) ? text.replace(/(ac_test_commits:\n(?: {2}- .*\n)*)/, `$1  - ${commit} ${hash12}\n`) : text.replace(/(spec_hash: .*\n)/, `$1ac_test_commits:\n  - ${commit} ${hash12}\n`);
  write(root, SPEC, items);
  commitAll(root, 'docs: record the AC-test commit');
  return commit;
}

test('traceability: each AC of a done feature milestone has a test that names it', () => {
  const root = base({ [TESTING]: PATHS, 'test/cart.test.ts': "test('M-001.AC-01: the total', () => {});\n" });
  edit(root, SPEC, 'status: building', 'status: done', false);
  only(root, /^error \S+M-001-cart\/spec\.md:18 traceability: M-001\.AC-02 has no test that names it/);
  write(root, 'test/empty.test.ts', '// M-001.AC-02\n');
  assert.deepEqual(issues(root), [], 'an untracked test file counts');
  write(root, 'test/empty.test.ts', '// M-001.AC-020\n');
  assert.equal(issues(root).length, 1, 'the full ID is matched as a word');
  write(root, 'test/empty.test.ts', '');
  write(root, 'src/cart.ts', '// M-001.AC-02\n');
  assert.equal(issues(root).length, 1, 'only files under the test paths count');
});

test('traceability: a superseded AC needs no test; the marker names finished work', () => {
  const root = base({ [TESTING]: PATHS, 'test/cart.test.ts': '// M-001.AC-01\n' });
  edit(root, SPEC, 'status: building', 'status: done', false);
  edit(root, Q, '(like M-001.AC-02)', '(supersedes M-001.AC-02)');
  assert.deepEqual(issues(root), []);
  edit(root, SPEC, 'status: done', 'status: building', false);
  only(root, /^error \S+Q-003-footer\.md:\d+ supersedes: Q-003\.AC-01 supersedes M-001\.AC-02, but M-001 is building\./);
});

test('traceability: a building unit is traced only with an AC-test commit under its current approval', () => {
  const root = base({ [TESTING]: PATHS });
  acTestCommit(root, { 'test/cart.test.ts': '// no IDs\n' }, false);
  assert.deepEqual(issues(root), [], 'a record under an older approval is not traced');
  const current = base({ [TESTING]: PATHS });
  acTestCommit(current, { 'test/cart.test.ts': '// no IDs\n' });
  assert.deepEqual(issues(current).map((l) => l.replace(/^\S+ \S+ (\S+):.*/, '$1')), ['traceability', 'traceability']);
});

test('test-paths: a traced unit without test paths is one error', () => {
  const root = base({ [TESTING]: '# Testing\n\n## Test paths\n\n<!-- One glob per line. -->\n' });
  edit(root, SPEC, 'status: building', 'status: done', false);
  onlyIn(others(root), /^error \.specstral\/testing\.md test-paths: no globs under ## Test paths, and the AC-test rules of M-001 need them/);
});

function tampered(root: string, pattern: RegExp, ...args: string[]): void {
  only(root, pattern, ...args);
  assert.equal(check(root, ...args).status, 1);
}

test('tamper: an AC test changed or deleted after its AC-test commit fails', () => {
  const root = base({ [TESTING]: PATHS });
  acTestCommit(root);
  assert.deepEqual(issues(root), []);
  write(root, 'test/cart.test.ts', '// M-001.AC-01\n// M-001.AC-02\n// weaker\n');
  tampered(root, /^error test\/cart\.test\.ts tamper: AC test of M-001 has an uncommitted change\. Next: undo it with git restore -- test\/cart\.test\.ts; an AC-test fix (?!is a gate-3 question)/, 'M-001');
  commitAll(root, 'fix: weaken the test');
  const last = sh(root, 'rev-parse', 'HEAD').trim().slice(0, 12);
  tampered(root, new RegExp(`^error test/cart\\.test\\.ts tamper: AC test of M-001 was changed in ${last}, after its AC-test commit\\.`));
  const deleted = base({ [TESTING]: PATHS });
  acTestCommit(deleted);
  sh(deleted, 'rm', '-q', 'test/cart.test.ts');
  write(deleted, 'test/other.test.ts', '// M-001.AC-01 M-001.AC-02\n');
  commitAll(deleted, 'test: move the tests');
  tampered(deleted, /^error test\/cart\.test\.ts tamper: AC test of M-001 was deleted in \w{12}, after its AC-test commit\./);
});

test('tamper: a later recorded AC-test commit can change or delete an AC test', () => {
  const root = base({ [TESTING]: PATHS });
  acTestCommit(root, { ...TESTS, 'test/old.test.ts': '// M-001.AC-02\n' });
  edit(root, SPEC, 'when the page loads', 'when the page loads or reloads');
  acTestCommit(root, { 'test/cart.test.ts': '// M-001.AC-01\n// M-001.AC-02 with a reload\n' }, true, () => sh(root, 'rm', '-q', 'test/old.test.ts'));
  assert.deepEqual(issues(root), []);
});

test('tamper: an AC-test commit touches only test files, and is in the history of HEAD', () => {
  const root = base({ [TESTING]: PATHS });
  acTestCommit(root, { ...TESTS, 'src/cart.ts': 'export {};\n' });
  tampered(root, /^error \S+M-001-cart\/spec\.md:9 tamper: AC-test commit \w{12} of M-001 touches src\/cart\.ts, which is not under the test paths\./);
  const moved = base({ [TESTING]: PATHS });
  commitAll(moved, 'docs: plan');
  sh(moved, 'switch', '-q', '-c', 'other');
  write(moved, 'test/cart.test.ts', TESTS['test/cart.test.ts']);
  commitAll(moved, 'test: add the AC tests');
  const commit = sh(moved, 'rev-parse', 'HEAD').trim();
  sh(moved, 'switch', '-q', 'main');
  write(moved, 'test/cart.test.ts', TESTS['test/cart.test.ts']);
  edit(moved, SPEC, /(spec_hash: (\w{12}).*\n)/, `$1ac_test_commits:\n  - ${commit} $2\n`);
  assert.match(issues(moved).join('\n'), new RegExp(`spec\\.md:9 tamper: AC-test commit ${commit.slice(0, 12)} of M-001 is not in the history of HEAD\\.`));
});

test('tamper: a merge of main into the unit branch is not a change of the AC tests', () => {
  const root = base({ [TESTING]: PATHS });
  commitAll(root, 'docs: plan');
  sh(root, 'switch', '-q', '-c', 'i-001-shop');
  acTestCommit(root);
  sh(root, 'switch', '-q', 'main');
  write(root, 'src/footer.ts', 'export {};\n');
  commitAll(root, 'fix: the footer');
  sh(root, 'switch', '-q', 'i-001-shop');
  sh(root, 'merge', '-q', '--no-ff', '--no-edit', 'main');
  assert.deepEqual(issues(root), []);
});

test('tamper: done units are not checked', () => {
  const root = base({ [TESTING]: PATHS });
  acTestCommit(root);
  write(root, 'test/cart.test.ts', '// M-001.AC-01\n// M-001.AC-02\n// weaker\n');
  edit(root, SPEC, 'status: building', 'status: done', false);
  assert.deepEqual(issues(root), []);
});

test('tamper: a malformed ac_test_commits item is a frontmatter error and never reaches git', () => {
  const root = base({ [TESTING]: PATHS });
  acTestCommit(root);
  edit(root, SPEC, /(ac_test_commits:\n)/, '$1  - --output=leak.txt 000000000000\n');
  only(root, /frontmatter: ac_test_commits: "--output=leak\.txt 000000000000" is not "<commit> <hash12>"/);
  assert.equal(existsSync(join(root, 'leak.txt')), false);
});

test('tamper and traceability: paths with non-ASCII or glob characters, and prose under ## Test paths', () => {
  const root = base({ [TESTING]: '# Testing\n\n## Test paths\n\n- `test/**`\n- Unit tests live in test/.\n' });
  acTestCommit(root, { 'test/café.test.ts': '// M-001.AC-01\n', 'test/[a].test.ts': '// M-001.AC-02\n' });
  assert.deepEqual(issues(root), [], 'git does not quote the paths, and a prose line is no glob');
  write(root, 'test/a.test.ts', '// another test\n');
  commitAll(root, 'test: add a unit test');
  assert.deepEqual(issues(root), [], '[a] is not a pathspec glob');
  write(root, 'test/café.test.ts', '// M-001.AC-01 weaker\n');
  commitAll(root, 'fix: weaken the test');
  only(root, /^error test\/café\.test\.ts tamper: AC test of M-001 was changed in/);
});

test('traceability: a symlink to a folder under the test paths is not read', () => {
  const root = base({ [TESTING]: PATHS, 'test/cart.test.ts': '// M-001.AC-01 M-001.AC-02\n' });
  edit(root, SPEC, 'status: building', 'status: done', false);
  symlinkSync('../.specstral', join(root, 'test/link.test.ts'));
  commitAll(root, 'test: link the fixtures');
  assert.equal(check(root).stdout, 'check: 0 errors, 0 warnings\n');
});

test('tamper: a merge recorded as the AC-test commit fails', () => {
  const root = base({ [TESTING]: PATHS });
  commitAll(root, 'docs: plan');
  sh(root, 'switch', '-q', '-c', 'side');
  write(root, 'src/cart.ts', 'export {};\n');
  commitAll(root, 'feat: the cart');
  sh(root, 'switch', '-q', 'main');
  write(root, 'test/cart.test.ts', TESTS['test/cart.test.ts']);
  commitAll(root, 'test: add the AC tests');
  sh(root, 'merge', '-q', '--no-ff', '--no-edit', 'side');
  const merge = sh(root, 'rev-parse', 'HEAD').trim();
  edit(root, SPEC, /(spec_hash: (\w{12}).*\n)/, `$1ac_test_commits:\n  - ${merge} $2\n`);
  only(root, /spec\.md:9 tamper: AC-test commit \w{12} of M-001 is a merge\./);
});

const ROWS = '| M-001 | cart | | | → spec.md | |\n| M-002 | look | | | → spec.md | |\n';

test('milestone-row: the ## Milestones header, cell count, and ID form', () => {
  const root = base();
  edit(root, `${I}/plan.md`, '| ID | Slug | Type | Rigor | Goal | Scope sketch |', '| ID | Slug | Type | Goal |');
  assert.match(issues(root).join('\n'), /plan\.md:13 section: ## Milestones must be a table with the header \| ID \| Slug \| Type \| Rigor \| Goal \| Scope sketch \|\./);
  const ok = base();
  edit(ok, `${I}/plan.md`, ROWS, `${ROWS}| M-005 | tags | feature | lean | Tag \\| label links | --tag |\n| M-006 | x | feature |\n| X-7 | y | feature | lean | g | s |\n`);
  const found = issues(ok).join('\n');
  assert.match(found, /plan\.md:18 section: ## Milestones row has 3 cells, not 6\./);
  assert.match(found, /plan\.md:19 section: ## Milestones ID "X-7" is not M-###\. Next: use the ID from specstral new M --in I-###\./);
  assert.doesNotMatch(found, /:17 /, 'an escaped "|" stays inside its cell');
});

test('milestone-row: a full row has a valid slug, type, and rigor, and every cell', () => {
  const root = base();
  edit(root, `${I}/plan.md`, ROWS, `${ROWS}| M-005 | Tags_1 | epic | loose | g | s |\n| M-006 | tags | feature | | g | s |\n`);
  const found = issues(root);
  assert.equal(found.length, 4, found.join('\n'));
  assert.match(found[0] ?? '', /plan\.md:17 milestone-row: M-005 slug "Tags_1" must match/);
  assert.match(found[1] ?? '', /plan\.md:17 milestone-row: M-005 type "epic" is not one of feature, guard, spike, docs, design\./);
  assert.match(found[2] ?? '', /plan\.md:17 milestone-row: M-005 rigor "loose" is not one of lean, strict\./);
  assert.match(found[3] ?? '', /plan\.md:18 milestone-row: M-006 row has empty cells \(rigor\), so it is neither a full row nor an index row\./);
});

test('milestone-row: a full row with a folder, an index row without one, a slug mismatch, and a folder without a row', () => {
  const root = base();
  edit(root, `${I}/plan.md`, ROWS, '| M-001 | cart | feature | lean | A cart | add |\n| M-002 | looks | | | → spec.md | |\n| M-007 | gone | | | → spec.md | |\n');
  write(root, `${I}/milestones/M-008-extra/spec.md`, '---\nid: M-008\ntitle: extra\ntype: feature\nrigor: lean\nstatus: planned\n---\n');
  const found = issues(root).join('\n');
  assert.match(found, /plan\.md:15 milestone-row: M-001 has a folder, but its row is still a full row\. Next: turn it into its index row \| M-001 \| cart \| \| \| → spec\.md \| \|;/);
  assert.match(found, /plan\.md:16 milestone-row: M-002 row has the slug "looks", but its folder is M-002-look\./);
  assert.match(found, /plan\.md:17 milestone-row: M-007 is an index row, but I-001 has no M-007 folder\./);
  assert.match(found, /milestones\/M-008-extra milestone-row: M-008 has no row in ## Milestones of \.specstral\/initiatives\/I-001-shop\/plan\.md\. Next: add its index row: \| M-008 \| extra \| \| \| → spec\.md \| \|\./);
  assert.equal(issues(root).length, 4, found);
});

test('milestone-row: no row ID twice, also across initiatives', () => {
  const root = base();
  edit(root, `${I}/plan.md`, ROWS, `${ROWS}| M-005 | tags | feature | lean | g | s |\n| M-005 | tags | feature | lean | g | s |\n`);
  only(root, /plan\.md:18 duplicate-id: the M-005 row is also at \.specstral\/initiatives\/I-001-shop\/plan\.md:17\./);
  edit(root, `${I}/plan.md`, '| M-005 | tags | feature | lean | g | s |\n| M-005', '| M-005');
  write(root, '.specstral/initiatives/I-002-blog/plan.md', '---\nid: I-002\ntitle: blog\nstatus: released\n---\n\n## Milestones\n\n| ID | Slug | Type | Rigor | Goal | Scope sketch |\n|---|---|---|---|---|---|\n| M-005 | tags | feature | lean | g | s |\n');
  only(root, /I-002-blog\/plan\.md:\d+ duplicate-id: the M-005 row is also at/);
});

test('milestone-row: a row ID is a known ID, here and on another branch; check <row ID> checks its plan.md', () => {
  const root = base();
  edit(root, `${I}/plan.md`, ROWS, `${ROWS}| M-005 | tags | feature | lean | Tags, after M-001 | --tag |\n`);
  edit(root, REPORT, '- Prices are integers in cents.', '- Tags come in M-005.');
  assert.deepEqual(issues(root), []);
  commitAll(root);
  sh(root, 'switch', '-q', '-c', 'i-003-other');
  write(root, '.specstral/initiatives/I-003-other/plan.md', '---\nid: I-003\ntitle: other\nstatus: active\n---\n\n## Milestones\n\n| ID | Slug | Type | Rigor | Goal | Scope sketch |\n|---|---|---|---|---|---|\n| M-006 | other | feature | lean | g | s |\n');
  commitAll(root);
  sh(root, 'switch', '-q', 'main');
  edit(root, REPORT, '- Tags come in M-005.', '- Tags come in M-005, other work in M-006.');
  assert.deepEqual(issues(root), []);
  edit(root, `${I}/plan.md`, '| M-005 | tags | feature | lean |', '| M-005 | tags | feature | slow |');
  only(root, /plan\.md:17 milestone-row: M-005 rigor "slow"/, 'M-005');
  assert.equal(check(root, 'M-005').status, 1);
});

test('milestone-row: a full row whose ID is a folder of another initiative is a duplicate ID', () => {
  const root = base();
  edit(root, `${I}/plan.md`, ROWS, `${ROWS}| M-005 | tags | feature | lean | g | s |\n`);
  write(root, '.specstral/initiatives/I-002-blog/plan.md', '---\nid: I-002\ntitle: blog\nstatus: released\n---\n\n## Milestones\n\n| ID | Slug | Type | Rigor | Goal | Scope sketch |\n|---|---|---|---|---|---|\n| M-005 | posts | | | → spec.md | |\n');
  write(root, '.specstral/initiatives/I-002-blog/milestones/M-005-posts/spec.md', '---\nid: M-005\ntitle: posts\ntype: feature\nrigor: lean\nstatus: planned\n---\n');
  const found = issues(root).join('\n');
  assert.match(found, /I-001-shop\/plan\.md:17 duplicate-id: M-005 is also the folder \.specstral\/initiatives\/I-002-blog\/milestones\/M-005-posts of another initiative\./);
  assert.doesNotMatch(found, /has a folder, but its row is still a full row/);
});

test('open-question: a "- M-###:" line names a full row of this initiative; an untagged line passes', () => {
  const root = base();
  const questions = (...lines: string[]) => edit(root, `${I}/plan.md`, /\n## Decisions\n/, `\n## Open questions\n\n${lines.join('\n')}\n\n## Decisions\n`);
  edit(root, `${I}/plan.md`, ROWS, `${ROWS}| M-005 | tags | feature | lean | g | s |\n`);
  questions('- M-005: Case-sensitive tags?', '- Who hosts it?');
  assert.deepEqual(issues(root), []);
  write(root, '.specstral/initiatives/I-002-blog/plan.md', '---\nid: I-002\ntitle: blog\nstatus: released\n---\n\n## Milestones\n\n| ID | Slug | Type | Rigor | Goal | Scope sketch |\n|---|---|---|---|---|---|\n| M-006 | posts | feature | lean | g | s |\n');
  edit(root, `${I}/plan.md`, '- Who hosts it?', '- M-001: Which currency?\n- M-009: Dark mode?\n- M-006: Drafts?\n- Bad line');
  const found = issues(root).filter((i) => i.includes(' open-question: '));
  assert.equal(found.length, 3, found.join('\n'));
  assert.match(found[0] ?? '', /I-001-shop\/plan\.md:\d+ open-question: M-001 is an index row, so its open questions live in \.specstral\/initiatives\/I-001-shop\/milestones\/M-001-cart\/spec\.md\. Next: move the question/);
  assert.match(found[1] ?? '', /open-question: M-009 has no row in ## Milestones of \.specstral\/initiatives\/I-001-shop\/plan\.md\./);
  assert.match(found[2] ?? '', /open-question: M-006 is a row of I-002, not of I-001\./);
  edit(root, `${I}/plan.md`, '- Bad line', 'Not a list line');
  assert.match(issues(root).join('\n'), /plan\.md:\d+ section: ## Open questions line does not match "- <question>"/);
});

const ARCH = '.specstral/architecture.md';
const AREA = '.specstral/architecture/data-model.md';
const LINKED = '# Architecture\n\n## Data storage\n\n- Records: [data model](architecture/data-model.md)\n';

test('area-link and cap: a linked area file is clean; an unlinked one warns; one over 12,000 chars warns', () => {
  const root = base({ [ARCH]: LINKED, [AREA]: '# Data model\n\n- A cart holds items.\n' });
  assert.deepEqual(issues(root), []);
  edit(root, ARCH, '](architecture/', '](./architecture/');
  assert.deepEqual(issues(root), [], 'a ./ prefix is the same link');
  write(root, AREA, sized(12_001));
  only(root, /^warn \.specstral\/architecture\/data-model\.md cap: an area file is 12,001 chars, over the soft cap of 12,000\./);
  assert.equal(check(root).status, 0);
  write(root, AREA, '# Data model\n');
  write(root, '.specstral/architecture/prices.md', '# Prices\n');
  only(root, /^warn \.specstral\/architecture\/prices\.md area-link: architecture\.md does not link architecture\/prices\.md, so no session reads it\./);
  assert.equal(check(root).status, 0);
});

test('area-link: a link to a missing area file fails; a link in a comment or a fence does not count', () => {
  const root = base({ [ARCH]: `${LINKED}- Prices: [prices](architecture/prices.md)\n`, [AREA]: '# Data model\n' });
  only(root, /^error \.specstral\/architecture\.md:6 area-link: the link to architecture\/prices\.md names no file\./);
  assert.equal(check(root).status, 1);
  write(root, ARCH, '# Architecture\n\n<!-- [data model](architecture/data-model.md) -->\n\n```\n[data model](architecture/data-model.md)\n[gone](architecture/gone.md)\n```\n');
  onlyIn(others(root), /^warn \S+data-model\.md area-link: /);
});

test('area-name: other files, subfolders, names that are not a slug, and a file in place of the folder warn', () => {
  const root = base({
    [ARCH]: LINKED,
    [AREA]: '# Data model\n',
    '.specstral/architecture/notes.txt': 'x',
    '.specstral/architecture/sub/a.md': '# A\n',
    '.specstral/architecture/Data_Model.md': '# B\n',
  });
  const found = issues(root);
  assert.equal(found.length, 4, found.join('\n'));
  for (const name of ['notes.txt', 'sub', 'Data_Model.md']) {
    assert.ok(found.some((l) => l.startsWith(`warn .specstral/architecture/${name} area-name: "${name}" is not an area file name`)), name);
  }
  assert.ok(found.some((l) => l.startsWith('warn .specstral/architecture/Data_Model.md area-link: ')));
  assert.equal(check(root).status, 0);
  const file = base({ [ARCH]: '# Architecture\n', '.specstral/architecture': 'x' });
  only(file, /^warn \.specstral\/architecture area-name: \.specstral\/architecture is a file, not the folder of the area files\./);
});

test('area-link: a link name that is not a slug fails; a link in inline code does not count', () => {
  const root = base({
    [ARCH]: `${LINKED}- [a](architecture/Data_Model.md)\n- [b](architecture/../constitution.md)\n- Format: \`[<text>](architecture/<area>.md)\`\n`,
    [AREA]: '# Data model\n',
    '.specstral/constitution.md': '# Constitution\n',
  });
  assert.deepEqual(issues(root).map((l) => l.replace(/ Next.*/, '')), [
    'error .specstral/architecture.md:6 area-link: the link to architecture/Data_Model.md is not an area file link (<slug>.md).',
    'error .specstral/architecture.md:7 area-link: the link to architecture/../constitution.md is not an area file link (<slug>.md).',
  ]);
});

test('area files: an unknown ID fails as a reference; check <ID> runs no area rule', () => {
  const root = base({ [ARCH]: '# Architecture\n', [AREA]: '# Data model\n\nSee M-099.\n' });
  const found = issues(root);
  assert.equal(found.length, 2, found.join('\n'));
  assert.match(found.join('\n'), /^error \S+data-model\.md:3 reference: M-099 does not exist/m);
  assert.match(found.join('\n'), /^warn \S+data-model\.md area-link: /m);
  write(root, AREA, sized(12_001));
  write(root, ARCH, '- [gone](architecture/gone.md)\n');
  assert.deepEqual(issues(root, 'M-001'), []);
});

test('config: kept_docs is a list; a scalar fails', () => {
  const root = base();
  edit(root, CONFIG, 'version_files: [package.json]', 'version_files: [package.json]\nkept_docs:\n  - README.md\n  - docs/plan-v1.md');
  assert.deepEqual(issues(root), []);
  edit(root, CONFIG, /kept_docs:[\s\S]*plan-v1\.md/, 'kept_docs: README.md');
  assert.match(issues(root).join('\n'), /^error \.specstral\/config\.yaml:5 config: /);
});

test('a dangling symlink under .specstral/ is skipped with no finding, in each walk, also by status and new', () => {
  const root = base({ [ARCH]: LINKED, [AREA]: '# Data model\n' });
  for (const path of ['initiatives/I-009-gone', 'initiatives/I-001-shop/milestones/M-009-gone', 'quick/Q-009-gone.md', 'research/R-009-gone.md', 'architecture/gone.md', 'notes/gone.md']) {
    write(root, `.specstral/${path.replace(/[^/]+$/, '.keep')}`, '');
    symlinkSync('/nonexistent/specstral-target', join(root, '.specstral', path));
  }
  const result = check(root);
  assert.equal(result.stdout, 'check: 0 errors, 0 warnings\n', result.stderr);
  assert.equal(result.status, 0);
  assert.equal(run(['status'], root).status, 0);
  const created = run(['new', 'Q', 'other'], root);
  assert.equal(created.status, 0, created.stderr);
});

test('design-value: a hex color or a px value in design.md warns; in a comment it does not; check of a design milestone runs it', () => {
  const root = base({ '.specstral/design.md': '# Design\n\n## Tokens\n\n- The accent is #1a2b3c.\n- Rows are 12px apart.\n- Ticket #12345, the #add-form anchor, and 1.5rem stay.\n\n<!-- Example: #ffffff and 4px. -->\n' });
  const found = issues(root).filter((l) => l.includes('design-value'));
  assert.deepEqual(found.map((l) => l.replace(/ Next: .*/, '')), [
    'warn .specstral/design.md:5 design-value: design.md holds the token value #1a2b3c.',
    'warn .specstral/design.md:6 design-value: design.md holds the token value 12px.',
  ]);
  assert.equal(check(root).status, 0);
  assert.equal(issues(root, 'M-002').filter((l) => l.includes('design-value')).length, 2);
  assert.equal(issues(root, 'M-001').filter((l) => l.includes('design-value')).length, 0);
});

const TOKENS = '/* tokens */\n:root {\n  --color-bg: #fbfbf9;\n  --space: 1rem;\n}\n@media (prefers-color-scheme: dark) {\n  :root { --color-bg: #111111; }\n}\n';
const mockup = (css: string) => `<!doctype html>\n<html><head><style>\n${css}\nbody { margin: 0; }\n</style></head><body></body></html>\n`;
const LOOK = '.specstral/assets/design/M-002-look';

function designProject(status: string, tokenPath = 'web/tokens.css'): string {
  const root = base({
    [ARCH]: `# Architecture\n\n## Token file\n\n- \`${tokenPath}\`\n`,
    [tokenPath]: TOKENS,
    [`${LOOK}/same.html`]: mockup(':root {\n  --color-bg:   #fbfbf9;\n  --space: 1rem;\n}\n@media (prefers-color-scheme:   dark) { :root { --color-bg: #111111; } }'),
    [`${LOOK}/missing.html`]: mockup(':root { --color-bg: #fbfbf9; }\n@media (prefers-color-scheme: dark) { :root { --color-bg: #111111; } }'),
    [`${LOOK}/dark.html`]: mockup(':root { --color-bg: #fbfbf9; --space: 1rem; }\n@media (prefers-color-scheme: dark) { :root { --color-bg: #222222; } }'),
    [`${LOOK}/directions/calm/list.html`]: mockup(':root { --color-bg: red; }'),
  });
  edit(root, DESIGN, 'status: planned', `status: ${status}`, false);
  return root;
}

const tokenIssues = (root: string, ...args: string[]) => issues(root, ...args).filter((l) => l.includes('mockup-tokens')).map((l) => l.replace(/ Next: .*/, ''));

test('mockup-tokens: a building design milestone mockup that misses a token or differs, in light or dark, warns; an equal one is clean', () => {
  const root = designProject('building');
  const expected = [
    `warn ${LOOK}/dark.html mockup-tokens: the :root values of --color-bg (@media (prefers-color-scheme: dark) :root) are missing or differ from web/tokens.css.`,
    `warn ${LOOK}/missing.html mockup-tokens: the :root values of --space are missing or differ from web/tokens.css.`,
  ];
  assert.deepEqual(tokenIssues(root), expected);
  assert.deepEqual(tokenIssues(root, 'M-002'), expected);
  assert.deepEqual(tokenIssues(root, 'M-001'), []);
});

test('mockup-tokens: a done design milestone is not checked, nor a token file that is not .css', () => {
  assert.deepEqual(tokenIssues(designProject('done')), []);
  assert.deepEqual(tokenIssues(designProject('building', 'web/tokens.json')), []);
});

test('empty-section: an empty section and a table with only its header warn', () => {
  const root = base();
  edit(root, REPORT, /## Blockers\n\n(- .*\n)+/, '## Blockers\n\n');
  only(root, /^warn \S+M-001-cart\/report\.md:\d+ empty-section: ## Blockers has no content\. Next: fill the section, or remove it/);
  const table = base();
  edit(table, REPORT, /\| F-01 \| Medium[^\n]*\n/, '');
  edit(table, REPORT, '## Blockers\n\n- F-01: the total rounds wrong\n', '## Blockers\n\n');
  only(table, /report\.md:\d+ empty-section: ## Findings has no content\./);
});

test('template-comment: a comment warns, and a section with only a comment warns twice', () => {
  const root = base();
  edit(root, REPORT, '## Learnings', '## UAT log\n\n<!-- One line per issue. -->\n\n## Learnings');
  const found = issues(root);
  assert.equal(found.length, 2, found.join('\n'));
  assert.match(found[0] ?? '', /report\.md:\d+ empty-section: ## UAT log has no content\./);
  assert.match(found[1] ?? '', /report\.md:\d+ template-comment: a template comment is left in the file\. Next: remove the comment/);
  const multi = base({ '.specstral/vision.md': '# Vision\n\n<!-- Cap.\n  A multi-line comment. -->\n\n## Problem\n\nA problem, see `<!-- specstral:start -->`.\n\n```\n<!-- in a fence -->\n```\n' });
  only(multi, /^warn \.specstral\/vision\.md:3 template-comment: /);
});

test('empty-section and template-comment: planned unit files and assets are not checked; check <ID> checks the unit', () => {
  const root = base({ '.specstral/assets/notes.md': '## Empty\n\n<!-- kept -->\n' });
  edit(root, DESIGN, '## Goal', '## Scope\n\n<!-- What is in. -->\n\n## Goal');
  assert.deepEqual(issues(root), []);
  edit(root, Q, '## Checklist', '## Blockers\n\n## Checklist');
  only(root, /Q-003-footer\.md:\d+ empty-section: ## Blockers has no content\./, 'Q-003');
  assert.deepEqual(issues(root, 'M-001'), []);
});

// The ACs AC-02 to AC-<last> of the Q-003 quick, one per line (M-041.AC-01).
function moreQuickAcs(last: number): string {
  return Array.from({ length: last - 1 }, (_, i) => `- AC-0${i + 2}: The footer shows item ${i + 2}, when a page loads.\n`).join('');
}

test('M-041.AC-01: check accepts a quick with 6 ACs', () => {
  const root = base();
  edit(root, Q, /(- AC-01: [^\n]*\n)/, `$1${moreQuickAcs(6)}`);
  const result = check(root);
  assert.equal(result.stdout, 'check: 0 errors, 0 warnings\n');
  assert.equal(result.status, 0);
});

test('M-041.AC-01: check reports a quick with 7 ACs with a quick-acs error that names the cap of 6', () => {
  const root = base();
  edit(root, Q, /(- AC-01: [^\n]*\n)/, `$1${moreQuickAcs(7)}`);
  only(root, /^error \S+Q-003-footer\.md:\d+ quick-acs: /);
  const line = issues(root)[0] ?? '';
  const message = line.slice(line.indexOf(' quick-acs: '));
  assert.match(message, /\b6\b/, 'the message names the cap of 6');
  assert.doesNotMatch(message, /\b3\b/, 'the message names no cap of 3');
  assert.equal(check(root).status, 1);
});

test('design-value: a token value in an AC of a design milestone warns; in a feature AC it does not', () => {
  const root = base();
  edit(root, DESIGN, '## Goal\n\nThe look.\n', '## Goal\n\nThe look.\n\n## Acceptance criteria\n\n- AC-01: The list fits a 390px phone, when it loads.\n- AC-02: The list fits a phone width, when it loads.\n');
  edit(root, SPEC, '- AC-02: The cart is empty, when the page loads.', '- AC-02: The cart is 390px wide, when the page loads.');
  only(root, /^warn \S+M-002-look\/spec\.md:\d+ design-value: M-002\.AC-01 holds the token value 390px\. Next: name the screen, state, or width in words/);
});

test('empty-section and template-comment: the hashed text of an approved unit is not checked', () => {
  const root = base();
  edit(root, SPEC, '## Amendments', '## Scope\n\n<!-- What is in. -->\n\n## Amendments');
  edit(root, Q, '## Route', '### Notes\n\n<!-- In the spec. -->\n\n## Route');
  assert.deepEqual(issues(root), []);
  edit(root, Q, '## Checklist', '## Learnings\n\n<!-- After the spec. -->\n\n## Checklist');
  const found = issues(root);
  assert.equal(found.length, 2, found.join('\n'));
  assert.match(found.join('\n'), /Q-003-footer\.md:\d+ empty-section: ## Learnings[\s\S]*Q-003-footer\.md:\d+ template-comment: /);
});

// The workspace errors of a check output (M-014.AC-02).
function workspaceErrors(stdout: string): string[] {
  return stdout.split('\n').filter((l) => / workspace: /.test(l));
}

test('M-014.AC-02: a valid workspace passes check with no issue', () => {
  const root = base();
  workspaceKey(root, 'workspace/');
  ignore(root, 'workspace/');
  clientRepo(join(root, 'workspace'));
  const result = check(root);
  assert.equal(result.stdout, 'check: 0 errors, 0 warnings\n');
  assert.equal(result.status, 0);
});

for (const broken of [...BROKEN_WORKSPACES, ...INVALID_WORKSPACES]) {
  test(`M-014.AC-02: check reports one workspace error that names the path and the problem: ${broken.name}`, () => {
    const root = base();
    const path = broken.build(root);
    const result = check(root);
    assert.equal(result.status, 1, result.stdout);
    const errors = workspaceErrors(result.stdout);
    assert.equal(errors.length, 1, result.stdout);
    assert.match(errors[0] ?? '', new RegExp(`^error \\S+ workspace: .*${literal(path)}.* Next: .*/specstral:setup`));
    assert.match(errors[0] ?? '', broken.problem, 'the error names the problem');
  });
}

test('M-014.AC-02: check <ID> also reports a broken workspace', () => {
  const root = base();
  const path = BROKEN_WORKSPACES[0]!.build(root);
  const result = check(root, 'M-001');
  assert.equal(result.status, 1, result.stdout);
  assert.match(workspaceErrors(result.stdout).join('\n'), new RegExp(`^error \\S+ workspace: .*${literal(path)}`));
});

// M-023.AC-04 (M-019 F-108): with no workspace: key, check skips the tamper check and the
// traceability of a unit (rule workspace, M-019 report D-28) only when its record has a map line in
// ## AC tests or a full-SHA line in ## Client commits; a root-only unit whose recorded AC-test
// commit is gone gets its tamper and traceability errors.

// Records an AC-test commit of M-001 whose object the root no longer holds, and returns it.
function gone(root: string): string {
  commitAll(root, 'docs: plan');
  sh(root, 'switch', '-q', '-c', 'other');
  write(root, 'test/cart.test.ts', TESTS['test/cart.test.ts']);
  commitAll(root, 'test: add the AC tests');
  const commit = sh(root, 'rev-parse', 'HEAD').trim();
  sh(root, 'switch', '-q', 'main');
  sh(root, 'branch', '-q', '-D', 'other');
  sh(root, 'reflog', 'expire', '--expire=now', '--all');
  sh(root, 'gc', '-q', '--prune=now');
  edit(root, SPEC, /(spec_hash: (\w{12}).*\n)/, `$1ac_test_commits:\n  - ${commit} $2\n`);
  return commit;
}

// The record lines that mark M-001 as built in workspace mode: a map line of each AC in ## AC tests,
// or a full-SHA line of the commit in ## Client commits.
const WORKSPACE_RECORDS: Array<[string, (root: string, commit: string) => void]> = [
  ['a map line in ## AC tests', (root) => edit(root, REPORT, '## AC tests\n\n', '## AC tests\n\n- M-001.AC-01: workspace/test/cart.test.js: cart shows the total\n- M-001.AC-02: workspace/test/cart.test.js: cart is empty\n', false)],
  ['a full-SHA line in ## Client commits', (root, commit) => edit(root, REPORT, '## Blockers\n', `## Client commits\n\n- ${commit}: test: add the cart tests\n\n## Blockers\n`, false)],
];

// The one skip warning of M-001, at its ac_test_commits line, and no tamper or traceability error.
function onlySkip(root: string, stdout: string, why: string): void {
  const at = read(root, SPEC).split('\n').indexOf('ac_test_commits:') + 1;
  assert.ok(at > 0, read(root, SPEC));
  const lines = stdout.split('\n');
  assert.deepEqual(lines.filter((l) => / (tamper|traceability): /.test(l)), [], `${why}:\n${stdout}`);
  const skips = lines.filter((l) => / workspace: /.test(l));
  assert.equal(skips.length, 1, `${why}:\n${stdout}`);
  assert.match(skips[0]!, new RegExp(`^warn ${literal(SPEC)}:${at} workspace: `), `${why}:\n${stdout}`);
}

test('M-023.AC-04: with no workspace: key and no map line or client commit line, a recorded root AC-test commit that is gone is a tamper error and check exits 1; with such a line, only the one skip warning', () => {
  const root = base({ [TESTING]: PATHS });
  const commit = gone(root);
  const out = check(root);
  assert.match(out.stdout, new RegExp(`^error \\S+ tamper: AC-test commit ${commit.slice(0, 12)} of M-001 is not in the history of HEAD\\.`, 'm'), out.stdout);
  assert.doesNotMatch(out.stdout, / workspace: /, out.stdout);
  assert.equal(out.status, 1, out.stdout);
  for (const [why, record] of WORKSPACE_RECORDS) {
    const built = base({ [TESTING]: PATHS });
    record(built, gone(built));
    onlySkip(built, check(built).stdout, why);
  }
});

test('M-023.AC-04: with no workspace: key and no map line or client commit line, a done unit with a gone AC-test commit gets the traceability error of each AC that no root test names; with such a line, only the one skip warning', () => {
  const done = (root: string) => {
    write(root, 'test/cart.test.ts', '// no IDs\n');
    edit(root, SPEC, 'status: building', 'status: done', false);
  };
  const root = base({ [TESTING]: PATHS });
  gone(root);
  done(root);
  const out = check(root);
  for (const ac of ['M-001.AC-01', 'M-001.AC-02']) assert.match(out.stdout, new RegExp(`^error \\S+ traceability: ${literal(ac)} has no test that names it`, 'm'), out.stdout);
  assert.doesNotMatch(out.stdout, / workspace: /, out.stdout);
  assert.equal(out.status, 1, out.stdout);
  for (const [why, record] of WORKSPACE_RECORDS) {
    const built = base({ [TESTING]: PATHS });
    record(built, gone(built));
    done(built);
    onlySkip(built, check(built).stdout, why);
  }
});
