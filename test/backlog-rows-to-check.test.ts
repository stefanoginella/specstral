import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, utimesSync } from 'node:fs';
import { join, relative } from 'node:path';
import { commitAll, project, run, sh, tempDir, write } from './helpers.ts';

// `specstral backlog [--all]` (M-044, .specstral/architecture/cli.md ## CLI, "Rows to check"): the
// ## Backlog rows of the default branch that a triage checks, one line per row with its marks, then the
// count line. The dates are relative to today, as the CLI reads the system clock.

// A time zone whose local date differs from the UTC date now, so a UTC reading of "today" fails.
const day = (zone: string, at: Date) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(at);
const now = new Date();
const ZONE = ['Pacific/Kiritimati', 'Etc/GMT+12'].find((zone) => day(zone, now) !== day('UTC', now)) ?? 'Pacific/Kiritimati';
const TODAY = day(ZONE, now);
// The date n days before today (a negative n: after it).
const ago = (n: number): string => {
  const at = new Date(`${TODAY}T00:00:00Z`);
  at.setUTCDate(at.getUTCDate() - n);
  return at.toISOString().slice(0, 10);
};

const ROADMAP = '.specstral/roadmap.md';

interface Row {
  text?: string;
  checked?: string;
  due?: string;
}

const row = (id: string, added: string, { text = 'The list is wrong.', checked, due }: Row = {}): string =>
  `- ${id}: ${text}${checked ? ` Checked: ${checked}.` : ''}${due ? ` (due ${due})` : ''} (added ${added})`;

const roadmap = (rows: string[], before = ''): string => `# Roadmap\n\n${before}## Backlog\n\n${rows.join('\n')}\n`;

// Writes the roadmap and commits it, with one Refs: trailer when refs is given.
function commitRoadmap(root: string, text: string, refs?: string): void {
  write(root, ROADMAP, text);
  commitAll(root, `docs: change the roadmap${refs ? `\n\nRefs: ${refs}` : ''}`);
}

// A project on main whose roadmap holds the rows, added by a commit of the unit Q-001, so that no
// row has the mark `user`.
function withRows(rows: string[], before = ''): string {
  const root = project();
  commitRoadmap(root, roadmap(rows, before), 'Q-001');
  return root;
}

function backlog(root: string, ...args: string[]): string[] {
  const result = run(['backlog', ...args], root, { TZ: ZONE });
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stderr, '');
  assert.ok(result.stdout.endsWith('\n'));
  return result.stdout.slice(0, -1).split('\n');
}

const milestone = (root: string, id: string, status: string): void =>
  write(root, `.specstral/initiatives/I-001-shop/milestones/${id}-step/spec.md`, `---\nid: ${id}\ntitle: step\ntype: feature\nrigor: lean\nuat: no\nstatus: ${status}\n---\n`);

test('M-044.AC-01: backlog prints overdue Rare rows, then unchecked rows, then rows checked 90 or more days ago, each group by its oldest date', () => {
  const root = withRows([
    row('B-001', ago(300), { checked: ago(100) }),
    row('B-002', ago(10)),
    row('B-003', ago(200)),
    row('B-004', ago(95), { text: 'Rare: a crash loses the file.' }),
    row('B-005', ago(400), { checked: ago(150) }),
    // Its last check, not its added date, places it: after B-004.
    row('B-006', ago(500), { text: 'Rare: a link leaks a token.', checked: ago(92) }),
    row('B-007', ago(20), { text: 'Rare: two runs lose a link.' }),
  ]);
  assert.deepEqual(backlog(root), [
    `B-004 added ${ago(95)} unused`,
    `B-006 added ${ago(500)} checked ${ago(92)} unused`,
    `B-003 added ${ago(200)}`,
    `B-007 added ${ago(20)}`,
    `B-002 added ${ago(10)}`,
    `B-005 added ${ago(400)} checked ${ago(150)}`,
    `B-001 added ${ago(300)} checked ${ago(100)}`,
    'backlog: 7 of 7 rows to check',
  ]);
});

test('M-044.AC-01: rows with the same date are in the order of their ID numbers, in each group', () => {
  const rare = { text: 'Rare: a crash loses the file.' };
  const old = { checked: ago(120) };
  const root = withRows([
    row('B-1002', ago(200), old), row('B-997', ago(210), old),
    row('B-1001', ago(30)), row('B-998', ago(30)),
    row('B-1000', ago(100), rare), row('B-999', ago(100), rare),
  ]);
  assert.deepEqual(backlog(root).map((line) => line.split(' ')[0]), ['B-999', 'B-1000', 'B-998', 'B-1001', 'B-997', 'B-1002', 'backlog:']);
});

test('M-044.AC-01: backlog prints the first 10 rows and counts them all; --all prints every row', () => {
  const ids = Array.from({ length: 12 }, (_, i) => `B-${String(i + 1).padStart(3, '0')}`);
  const root = withRows(ids.map((id, i) => row(id, ago(50 - i))));
  const lines = ids.map((id, i) => `${id} added ${ago(50 - i)}`);
  assert.deepEqual(backlog(root), [...lines.slice(0, 10), 'backlog: 10 of 12 rows to check']);
  assert.deepEqual(backlog(root, '--all'), [...lines, 'backlog: 12 of 12 rows to check']);
});

test('M-044.AC-01: a check counts for 89 days by the local date, and the row is checked again on day 90', () => {
  const rare = 'Rare: a crash loses the file.';
  const root = withRows([
    row('B-001', ago(300), { checked: ago(89) }),
    row('B-002', ago(300), { checked: ago(90) }),
    row('B-003', ago(300), { text: rare, checked: ago(89) }),
    row('B-004', ago(300), { text: rare, checked: ago(90) }),
    row('B-005', ago(89), { text: rare }),
    row('B-006', ago(90), { text: rare }),
    row('B-007', ago(300), { checked: TODAY }),
  ]);
  assert.deepEqual(backlog(root), [
    `B-004 added ${ago(300)} checked ${ago(90)} unused`,
    `B-006 added ${ago(90)} unused`,
    `B-005 added ${ago(89)}`,
    `B-002 added ${ago(300)} checked ${ago(90)}`,
    'backlog: 4 of 4 rows to check',
  ]);
});

test('M-044.AC-01: backlog reads the committed roadmap.md of the default branch, also with another branch checked out and with an uncommitted edit', () => {
  const root = withRows([row('B-001', ago(20))]);
  const expected = [`B-001 added ${ago(20)}`, 'backlog: 1 of 1 rows to check'];
  write(root, ROADMAP, roadmap([row('B-001', ago(20), { checked: TODAY }), row('B-002', ago(30))]));
  assert.deepEqual(backlog(root), expected);
  sh(root, 'switch', '-q', '-c', 'q-002-list');
  assert.deepEqual(backlog(root), expected);
  // A quick branch is no initiative branch: a row that it removes is still checked.
  commitRoadmap(root, roadmap([row('B-002', ago(30))]), 'Q-002');
  assert.deepEqual(backlog(root), expected);
});

test('M-044.AC-01: backlog prints only `backlog: 0 of 0 rows to check` with no row to check, and with no roadmap.md on the default branch', () => {
  const none = ['backlog: 0 of 0 rows to check'];
  assert.deepEqual(backlog(withRows([row('B-001', ago(20), { checked: ago(1) })])), none);
  const root = project();
  sh(root, 'switch', '-q', '-c', 'i-001-shop');
  commitRoadmap(root, roadmap([row('B-001', ago(20))]), 'I-001');
  assert.deepEqual(backlog(root), none);
  assert.deepEqual(backlog(root, '--all'), none);
});

test('M-044.AC-01: a row with a due field is checked from its date on, or once its milestone is done on the default branch or on an unmerged initiative branch', () => {
  const root = project();
  milestone(root, 'M-001', 'done');
  milestone(root, 'M-002', 'building');
  milestone(root, 'M-003', 'defined');
  milestone(root, 'M-004', 'building');
  commitRoadmap(
    root,
    roadmap([
      row('B-001', ago(40), { due: ago(-1) }),
      row('B-002', ago(39), { due: TODAY }),
      row('B-003', ago(38), { due: 'M-001' }),
      row('B-004', ago(37), { due: 'M-002' }),
      row('B-005', ago(36), { due: 'M-003' }),
      row('B-006', ago(35), { due: 'M-004' }),
      row('B-007', ago(34), { due: 'M-009' }),
      row('B-008', ago(33), { text: `Look at (due ${ago(-1)}) the totals.` }),
      row('B-009', ago(300), { checked: ago(100), due: ago(3) }),
    ]),
    'Q-001',
  );
  sh(root, 'switch', '-q', '-c', 'i-001-shop');
  milestone(root, 'M-004', 'done');
  commitAll(root, 'docs: close the step\n\nRefs: M-004');
  sh(root, 'switch', '-q', 'main');
  assert.deepEqual(backlog(root), [
    `B-002 added ${ago(39)}`,
    `B-003 added ${ago(38)}`,
    `B-006 added ${ago(35)}`,
    `B-008 added ${ago(33)}`,
    `B-009 added ${ago(300)} checked ${ago(100)}`,
    'backlog: 5 of 5 rows to check',
  ]);
});

test('M-044.AC-01: backlog leaves out a Rule: row, a baseline row, and a row that the unmerged initiative branch removed or changed since its merge base', () => {
  const rows = [
    row('B-001', ago(40), { text: 'Rule: name each test after its behavior.' }),
    row('B-002', ago(39), { text: 'Baseline group 0123456789ab: src/api, High' }),
    row('B-003', ago(38)),
    row('B-004', ago(37)),
    row('B-005', ago(36)),
  ];
  const root = withRows(rows);
  sh(root, 'switch', '-q', '-c', 'i-001-shop');
  // The branch takes B-003, changes B-004, and adds B-007.
  commitRoadmap(root, roadmap([rows[0]!, rows[1]!, row('B-004', ago(37), { text: 'The list and the total are wrong.' }), rows[4]!, row('B-007', ago(34))]), 'I-001');
  sh(root, 'switch', '-q', 'main');
  // main adds B-006 after the merge base: the branch lacks it, and did not remove it.
  commitRoadmap(root, roadmap([...rows, row('B-006', ago(35))]), 'Q-002');
  const expected = [`B-005 added ${ago(36)}`, `B-006 added ${ago(35)}`, 'backlog: 2 of 2 rows to check'];
  assert.deepEqual(backlog(root), expected);
  sh(root, 'switch', '-q', 'i-001-shop');
  assert.deepEqual(backlog(root), expected);
});

// Each file of the project, its .git folder included, with a hash of its bytes.
function snapshot(root: string): Record<string, string> {
  const files = readdirSync(root, { recursive: true, withFileTypes: true }).filter((entry) => entry.isFile());
  return Object.fromEntries(
    files.map((entry) => {
      const path = join(entry.parentPath, entry.name);
      return [relative(root, path), createHash('sha256').update(readFileSync(path)).digest('hex')] as const;
    }).sort(([a], [b]) => a.localeCompare(b)),
  );
}

test('M-044.AC-01: backlog changes no file, ref, or index', () => {
  const root = withRows([row('B-001', ago(20)), row('B-002', ago(200), { checked: ago(100) })]);
  sh(root, 'switch', '-q', '-c', 'i-001-shop');
  commitRoadmap(root, roadmap([row('B-001', ago(20))]), 'I-001');
  write(root, 'notes.txt', 'draft\n');
  sh(root, 'add', 'notes.txt');
  // A new mtime with the same bytes: a git read that refreshes the index would rewrite it.
  const at = new Date(Date.now() - 3_600_000);
  utimesSync(join(root, '.specstral/config.yaml'), at, at);
  const before = snapshot(root);
  assert.equal(backlog(root).at(-1), 'backlog: 1 of 1 rows to check');
  assert.equal(backlog(root, '--all').at(-1), 'backlog: 1 of 1 rows to check');
  assert.deepEqual(snapshot(root), before);
});

for (const args of [['--every'], ['B-001'], ['--all', 'B-001']]) {
  test(`M-044.AC-01: backlog ${args.join(' ')} is a usage error that names the verb's form`, () => {
    const result = run(['backlog', ...args], withRows([row('B-001', ago(20))]));
    assert.equal(result.status, 2, result.stdout);
    assert.equal(result.stdout, '');
    assert.match(result.stderr, /^ {2}specstral backlog \[--all\]$/m);
  });
}

test('M-044.AC-02: the mark user comes from ` Source: user.`, or from an adding commit with no unit in a Refs: trailer', () => {
  const root = project();
  const rows: string[] = [];
  const add = (id: string, days: number, refs: string | undefined, text?: string) => {
    rows.push(row(id, ago(days), { text }));
    commitRoadmap(root, roadmap(rows), refs);
  };
  add('B-001', 40, undefined);
  add('B-002', 39, 'Q-001');
  add('B-003', 38, 'M-001.AC-02');
  add('B-004', 37, 'I-001');
  add('B-005', 36, '#12');
  add('B-006', 35, 'Q-001', 'Sort the list by title. Source: user.');
  add('B-007', 34, 'Q-001', 'Sort the list by date. Source: #12.');
  assert.deepEqual(backlog(root), [
    `B-001 added ${ago(40)} user`,
    `B-002 added ${ago(39)}`,
    `B-003 added ${ago(38)}`,
    `B-004 added ${ago(37)}`,
    `B-005 added ${ago(36)} user`,
    `B-006 added ${ago(35)} user`,
    `B-007 added ${ago(34)}`,
    'backlog: 7 of 7 rows to check',
  ]);
});

test('M-044.AC-02: the commit that added the row counts, not a later commit that changed its text', () => {
  const root = project();
  commitRoadmap(root, roadmap([row('B-001', ago(40))]));
  commitRoadmap(root, roadmap([row('B-001', ago(40)), row('B-002', ago(39))]), 'Q-001');
  const changed = { text: 'The list and the total are wrong.' };
  commitRoadmap(root, roadmap([row('B-001', ago(40), changed), row('B-002', ago(39))]), 'Q-002');
  commitRoadmap(root, roadmap([row('B-001', ago(40), changed), row('B-002', ago(39), changed)]));
  assert.deepEqual(backlog(root), [`B-001 added ${ago(40)} user`, `B-002 added ${ago(39)}`, 'backlog: 2 of 2 rows to check']);
});

test('M-044.AC-02: a row that a unit branch added keeps its unit through a merge commit with no trailer', () => {
  const root = project();
  commitRoadmap(root, roadmap([row('B-001', ago(40))]));
  sh(root, 'switch', '-q', '-c', 'q-001-list');
  commitRoadmap(root, roadmap([row('B-001', ago(40)), row('B-002', ago(39))]), 'Q-001');
  sh(root, 'switch', '-q', 'main');
  sh(root, 'merge', '-q', '--no-ff', '--no-edit', 'q-001-list');
  assert.deepEqual(backlog(root), [`B-001 added ${ago(40)} user`, `B-002 added ${ago(39)}`, 'backlog: 2 of 2 rows to check']);
});

test('M-044.AC-02: in a shallow clone, a row whose adding commit git does not show has the mark user', () => {
  const root = withRows([row('B-001', ago(40))]);
  write(root, 'notes.txt', 'draft\n');
  commitAll(root, 'docs: add notes\n\nRefs: Q-002');
  commitRoadmap(root, roadmap([row('B-001', ago(40)), row('B-002', ago(39))]), 'Q-003');
  assert.deepEqual(backlog(root), [`B-001 added ${ago(40)}`, `B-002 added ${ago(39)}`, 'backlog: 2 of 2 rows to check']);
  const clone = join(tempDir(), 'clone');
  // The oldest commit of the clone, of Q-002, holds B-001 but did not add it.
  sh(root, 'clone', '-q', '--depth', '2', `file://${root}`, clone);
  assert.deepEqual(backlog(clone), [`B-001 added ${ago(40)} user`, `B-002 added ${ago(39)}`, 'backlog: 2 of 2 rows to check']);
});

test('M-044.AC-02: the mark named comes from a ## Next or ## Later row that names the ID, also inside a range, and from no backlog row', () => {
  const root = withRows(
    [
      row('B-001', ago(40)),
      row('B-002', ago(39)),
      row('B-003', ago(38)),
      row('B-004', ago(37)),
      row('B-005', ago(36)),
      row('B-006', ago(35), { text: 'The same as a part of B-007.' }),
      row('B-007', ago(34)),
    ],
    '## Next\n\n- Quick: Fix the list (B-001)\n- Folders: put links in folders (B-002 to B-004)\n\n## Later\n\n- Export: write a file (B-005)\n\n',
  );
  assert.deepEqual(backlog(root), [
    `B-001 added ${ago(40)} named`,
    `B-002 added ${ago(39)} named`,
    `B-003 added ${ago(38)} named`,
    `B-004 added ${ago(37)} named`,
    `B-005 added ${ago(36)} named`,
    `B-006 added ${ago(35)}`,
    `B-007 added ${ago(34)}`,
    'backlog: 7 of 7 rows to check',
  ]);
});

test('M-044.AC-02: a line holds the checked date and each mark that applies, in the order user, named, unused', () => {
  const root = withRows(
    [
      row('B-001', ago(300), { text: 'Rare: a crash loses the file. Source: user.', checked: ago(100) }),
      row('B-002', ago(95), { text: 'Rare: two runs lose a link.' }),
      row('B-003', ago(50), { text: 'Sort the list. Source: user.' }),
    ],
    '## Next\n\n- Quick: Keep the data (B-001, B-002)\n\n',
  );
  assert.deepEqual(backlog(root), [
    `B-001 added ${ago(300)} checked ${ago(100)} user named unused`,
    `B-002 added ${ago(95)} named unused`,
    `B-003 added ${ago(50)} user`,
    'backlog: 3 of 3 rows to check',
  ]);
});

test('M-044.AC-04: check accepts ` Source: <ref>. Checked: <date>.` before the due and added groups, and status still reads the due field', () => {
  const root = project();
  write(root, ROADMAP, `## Backlog\n\n- B-001: Export the cart. Source: user. Checked: ${ago(1)}. (due ${ago(2)}) (added ${ago(200)})\n- B-002: Keep the totals. Checked: ${ago(1)}. (added ${ago(200)})\n`);
  const check = run(['check'], root);
  assert.equal(check.stdout, 'check: 0 errors, 0 warnings\n', check.stderr);
  assert.equal(check.status, 0);
  const status = run(['status'], root, { TZ: ZONE });
  assert.equal(status.status, 0, status.stderr);
  assert.deepEqual(status.stdout.split('\n').filter((line) => line.startsWith('Due:')), [`Due: B-001 (due ${ago(2)}) → /specstral:plan`]);
});
