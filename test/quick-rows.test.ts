import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { run, project, write, read, sh, commitAll, ROOT } from './helpers.ts';

// The Next rows of roadmap.md (M-029): a `Quick:` pointer row, `- Quick: <short title> (B-###, B-###)`,
// and an initiative row with no mark. `check` warns on a row that names a backlog row that is gone
// (rule `next-row`, report.md D-05), and `status` names the first row in a `Roadmap:` line.

const ROADMAP = '.specstral/roadmap.md';

// ## Backlog holds B-001, B-002, B-003, and B-005; B-004 and B-006 to B-009 are gone.
const BACKLOG = [
  '- B-001: Fix the list crash on an empty data file (added 2026-01-02)',
  '- B-002: Print the usage line with "invalid URL" (added 2026-01-02)',
  '- B-003: Refuse the same URL twice (added 2026-01-02)',
  '- B-005: Read the Firefox export format (added 2026-01-02)',
];

// The roadmap: line 5 a clean Quick: row, line 6 the row under test, then ## Backlog.
function roadmap(row: string): string {
  return `# Roadmap\n\n## Next\n\n- Quick: Clean the list output (B-001)\n${row}\n- Tags: group bookmarks by topic\n\n## Backlog\n\n${BACKLOG.join('\n')}\n`;
}

interface Finding {
  line: number;
  message: string;
  next: string;
}

// Runs check without an ID, and asserts exit 0 with only next-row warnings, all on roadmap.md.
function nextRowWarnings(row: string): Finding[] {
  const root = project();
  write(root, ROADMAP, roadmap(row));
  const result = run(['check'], root);
  assert.equal(result.status, 0, result.stdout + result.stderr);
  const lines = result.stdout.trim().split('\n');
  const findings: Finding[] = [];
  for (const line of lines.slice(0, -1)) {
    const match = /^warn \.specstral\/roadmap\.md:(\d+) next-row: (.+) Next: (.+)$/.exec(line);
    assert.ok(match, `not a next-row warning on roadmap.md: ${line}\n${result.stdout}`);
    findings.push({ line: Number(match[1]), message: match[2] ?? '', next: match[3] ?? '' });
  }
  assert.equal(lines.at(-1), `check: 0 errors, ${findings.length} warnings`, result.stdout);
  return findings;
}

// The Next: action that removes the ID from the row, and the one that removes the Quick: row.
const removesId = (id: string) => new RegExp(`\\bremove\\b.*\\b${id}\\b`, 'i');
const REMOVES_ROW = /\bremove (?:the|this) `?Quick:?`? row\b/i;

function assertRemovesId(finding: Finding, id: string): void {
  assert.ok(`${finding.message} ${finding.next}`.includes(id), `the warning does not name ${id}: ${finding.message}`);
  assert.match(finding.next, removesId(id));
  assert.doesNotMatch(finding.next, REMOVES_ROW);
}

test('M-029.AC-01: check warns on the line of a Quick: row for a named ID that the backlog does not hold, and says to remove the ID', () => {
  const findings = nextRowWarnings('- Quick: Fix the add errors (B-002, B-007)');
  assert.equal(findings.length, 1, JSON.stringify(findings));
  const [finding] = findings as [Finding];
  assert.equal(finding.line, 6);
  assertRemovesId(finding, 'B-007');
});

test('M-029.AC-01: check says to remove the Quick: row when no ID of the row is left', () => {
  const findings = nextRowWarnings('- Quick: Old fixes (B-008)');
  assert.equal(findings.length, 1, JSON.stringify(findings));
  const [finding] = findings as [Finding];
  assert.equal(finding.line, 6);
  assert.ok(`${finding.message} ${finding.next}`.includes('B-008'), finding.message);
  assert.match(finding.next, REMOVES_ROW);
});

test('M-029.AC-01: check warns on the line of an initiative row for a named ID that the backlog does not hold, and says to remove the ID', () => {
  const findings = nextRowWarnings('- Search: find bookmarks by text (B-003, B-009)');
  assert.equal(findings.length, 1, JSON.stringify(findings));
  const [finding] = findings as [Finding];
  assert.equal(finding.line, 6);
  assertRemovesId(finding, 'B-009');
});

test('M-029.AC-01: check says to remove the ID, not the row, for an initiative row with no ID left', () => {
  const findings = nextRowWarnings('- Search: find bookmarks by text (B-009)');
  assert.equal(findings.length, 1, JSON.stringify(findings));
  const [finding] = findings as [Finding];
  assert.equal(finding.line, 6);
  assertRemovesId(finding, 'B-009');
});

test('M-029.AC-01: check prints one warning for each missing ID that a row names', () => {
  const findings = nextRowWarnings('- Search: find bookmarks by text (B-007, B-001, B-008)');
  assert.equal(findings.length, 2, JSON.stringify(findings));
  assert.deepEqual(findings.map((f) => f.line), [6, 6]);
  const named = findings.map((f) => ['B-007', 'B-008'].filter((id) => `${f.message} ${f.next}`.includes(id)));
  assert.deepEqual(named.map((ids) => ids.length), [1, 1], JSON.stringify(findings));
  assert.deepEqual(named.flat().sort(), ['B-007', 'B-008']);
});

for (const [name, row, id] of [
  ['the end', '- Quick: Fix the add checks (B-002 to B-006)', 'B-006'],
  ['the start', '- Search: find bookmarks by text (B-004 to B-005)', 'B-004'],
] as const) {
  test(`M-029.AC-01: check warns for a missing ID at ${name} of a B-### to B-### range`, () => {
    const findings = nextRowWarnings(row);
    assert.equal(findings.length, 1, JSON.stringify(findings));
    const [finding] = findings as [Finding];
    assert.equal(finding.line, 6);
    assert.ok(`${finding.message} ${finding.next}`.includes(id), finding.message);
    assert.match(finding.next, /\bremove\b/i);
  });
}

for (const [name, row] of [
  ['a Quick: row whose IDs are all backlog rows', '- Quick: Fix the add errors (B-002, B-003)'],
  ['a Quick: row that names no backlog row', '- Quick: Rename the list header'],
  ['an initiative row whose ID is a backlog row', '- Search: find bookmarks by text (B-005)'],
  ['an initiative row with no mark', '- Search: find bookmarks by text'],
  ['a range whose two ends are backlog rows (B-004 between them is gone)', '- Quick: Fix the add checks (B-003 to B-005)'],
] as const) {
  test(`M-029.AC-01: check prints no warning for ${name}`, () => {
    const root = project();
    write(root, ROADMAP, roadmap(row));
    const result = run(['check'], root);
    assert.equal(result.stdout, 'check: 0 errors, 0 warnings\n', result.stderr);
    assert.equal(result.status, 0);
  });
}

// status: the Roadmap: line of the first ## Next row (M-029.AC-02, D-04).

const NEXT_COMMENT = '<!-- Initiatives to plan next, in order. -->';
const DUE_ROW = '- B-005: Read the Firefox export format (due 2020-01-02) (added 2020-01-01)';

function withNext(rows: string[]): string {
  return `# Roadmap\n\n## Next\n\n${NEXT_COMMENT}\n\n${rows.join('\n')}\n\n## Backlog\n\n- B-001: Fix the list crash on an empty data file (added 2026-01-02)\n${DUE_ROW}\n`;
}

function status(root: string): string[] {
  const result = run(['status'], root);
  assert.equal(result.status, 0, result.stderr);
  return result.stdout.trimEnd().split('\n');
}

for (const [name, rows, line] of [
  ['a Quick: row: the whole row and /specstral:quick', ['- Quick: List and add fixes (B-001, B-002)', '- Tags: group bookmarks by topic'], 'Roadmap: Quick: List and add fixes (B-001, B-002) → /specstral:quick'],
  ['a Quick: row that names no backlog row', ['- Quick: Rename the list header', '- Tags: group bookmarks by topic'], 'Roadmap: Quick: Rename the list header → /specstral:quick'],
  ['an initiative row: its text before the first ": " and /specstral:plan', ['- Tags: group bookmarks by topic: one topic at a time (B-001)', '- Quick: List and add fixes (B-001)'], 'Roadmap: Tags → /specstral:plan'],
  ['an initiative row with no ": ": the whole row and /specstral:plan', ['- Dark mode for the list', '- Quick: List and add fixes (B-001)'], 'Roadmap: Dark mode for the list → /specstral:plan'],
] as const) {
  test(`M-029.AC-02: status prints one Roadmap line for the first Next row, before the Due lines, for ${name}`, () => {
    const root = project();
    write(root, ROADMAP, withNext([]));
    const without = status(root);
    // The fixture: one Due line, then the Next line of the "Otherwise" row.
    assert.match(without.at(-2) ?? '', /^Due: B-005 /, without.join('\n'));
    assert.match(without.at(-1) ?? '', /^Next: \/specstral:plan\b/, without.join('\n'));
    write(root, ROADMAP, withNext([...rows]));
    assert.deepEqual(status(root), [...without.slice(0, -2), line, ...without.slice(-2)]);
  });
}

test('M-029.AC-02: status prints no Roadmap line with an empty ## Next or with no roadmap.md', () => {
  const root = project();
  const none = status(root);
  assert.equal(none.filter((l) => l.startsWith('Roadmap')).length, 0, none.join('\n'));
  write(root, ROADMAP, withNext([]));
  const empty = status(root);
  assert.equal(empty.filter((l) => l.startsWith('Roadmap')).length, 0, empty.join('\n'));
  assert.match(empty.at(-1) ?? '', /^Next: \S/);
});

const QUICK_ROWS = ['- Quick: List and add fixes (B-001)', '- Tags: group bookmarks by topic'];

// Each setup opens a unit or leaves an unmerged branch, with the Next rows committed on main.
for (const [name, next, setup] of [
  [
    'an open milestone',
    'Next: /specstral:build M-001',
    (root: string) => {
      write(root, '.specstral/initiatives/I-001-shop/plan.md', '---\nid: I-001\ntitle: shop\nstatus: active\n---\n\n## Milestones\n\n| ID | Slug | Type | Rigor | Goal | Scope sketch |\n|---|---|---|---|---|---|\n| M-001 | cart | | | → spec.md | |\n');
      write(root, '.specstral/initiatives/I-001-shop/milestones/M-001-cart/spec.md', '---\nid: M-001\ntitle: cart\ntype: feature\nrigor: lean\nuat: no\nstatus: defined\n---\n');
      commitAll(root, 'docs: define the cart');
    },
  ],
  [
    'an open quick',
    'Next: /specstral:quick Q-001',
    (root: string) => {
      write(root, '.specstral/quick/Q-001-typo.md', '---\nid: Q-001\ntitle: typo\ntype: feature\nrigor: lean\nstatus: building\n---\n');
      commitAll(root, 'docs: define the typo fix');
    },
  ],
  [
    'an unmerged unit branch that is not checked out',
    'Next: git switch q-001-typo',
    (root: string) => {
      sh(root, 'switch', '-q', '-c', 'q-001-typo');
      write(root, 'notes.md', 'typo\n');
      commitAll(root, 'docs: draft the typo fix');
      sh(root, 'switch', '-q', 'main');
    },
  ],
  [
    'an explore branch checked out',
    'Next: /specstral:plan',
    (root: string) => {
      sh(root, 'switch', '-q', '-c', 'r-001-explore-tags');
      write(root, 'notes.md', 'tags\n');
      commitAll(root, 'docs: explore tags');
    },
  ],
] as const) {
  test(`M-029.AC-02: status prints no Roadmap line with ${name}`, () => {
    const root = project();
    write(root, ROADMAP, withNext(QUICK_ROWS));
    commitAll(root, 'docs: add the next rows');
    setup(root);
    const lines = status(root);
    assert.equal(lines.filter((l) => l.startsWith('Roadmap')).length, 0, lines.join('\n'));
    assert.equal(lines.at(-1), next, lines.join('\n'));
  });
}

// The roadmap template (M-029.AC-05).

function comment(template: string, section: string): string {
  const match = new RegExp(`^## ${section}\\n\\n(<!--[\\s\\S]*?-->)`, 'm').exec(template);
  assert.ok(match, `no comment under ## ${section}`);
  return match[1] ?? '';
}

test('M-029.AC-05: the ## Next comment of the roadmap template shows a Quick: row with backlog IDs and an initiative row with no mark', () => {
  const next = comment(read(join(ROOT, 'plugin/templates'), 'roadmap.md'), 'Next');
  assert.match(next, /- Quick: [^\n()]+ \(B-\d{3,}(?:, B-\d{3,})+\)/);
  assert.match(next, /- (?!Quick:)[A-Z][^\n:]*: [^\n]+/);
});

test('M-029.AC-05: the ## Backlog comment of the roadmap template says that the milestone of a due field must exist, with a pointer to the due rule of close.md', () => {
  const backlog = comment(read(join(ROOT, 'plugin/templates'), 'roadmap.md'), 'Backlog');
  assert.match(backlog, /\bmilestone\b[^.]*\bmust exist\b/i);
  assert.match(backlog, /\bclose\.md\b/);
});
