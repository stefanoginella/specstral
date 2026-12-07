import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { run, project, write, read, ROOT } from './helpers.ts';

// The due field of a ## Backlog row (M-026): `- B-###: <text> (due <YYYY-MM-DD or M-###>) (added <YYYY-MM-DD>)`.
const I = '.specstral/initiatives/I-001-shop';
const ROADMAP = '.specstral/roadmap.md';

// A clean project: I-001 with M-001 (an index row and its folder) and M-002 (a full row), and a
// roadmap.md whose ## Backlog holds the given row on line 3.
function shop(row: string, extra = ''): string {
  const root = project();
  write(
    root,
    `${I}/plan.md`,
    '---\nid: I-001\ntitle: shop\nstatus: active\n---\n\n## Summary\n\nA shop.\n\n## Milestones\n\n| ID | Slug | Type | Rigor | Goal | Scope sketch |\n|---|---|---|---|---|---|\n| M-001 | cart | | | → spec.md | |\n| M-002 | look | feature | lean | The look | colors |\n',
  );
  write(root, `${I}/milestones/M-001-cart/spec.md`, '---\nid: M-001\ntitle: cart\ntype: feature\nrigor: lean\nuat: no\nstatus: planned\n---\n\n## Goal\n\nA cart.\n');
  write(root, ROADMAP, `## Backlog\n\n${row}\n- B-099: Keep the totals (added 2026-01-01)\n${extra}`);
  return root;
}

function check(root: string) {
  return run(['check'], root);
}

for (const value of ['someday', '2026-02-30', '2026-2-3', '2027-02-29', '2026-13-01', 'M-1', 'M-009']) {
  test(`M-026.AC-01: check prints an error on the row's line and exits 1 for the due value ${value}`, () => {
    const result = check(shop(`- B-001: Export the cart (due ${value}) (added 2026-01-02)`));
    assert.equal(result.status, 1, result.stdout);
    const lines = result.stdout.trim().split('\n');
    const errors = lines.filter((l) => l.startsWith('error '));
    assert.ok(errors.length >= 1, result.stdout);
    for (const line of errors) assert.match(line, /^error \.specstral\/roadmap\.md:3 \S/, result.stdout);
    assert.match(lines.at(-1) ?? '', /^check: [1-9]\d* errors, 0 warnings$/, result.stdout);
  });
}

for (const [name, row] of [
  ['a real date', '- B-001: Export the cart (due 2027-03-01) (added 2026-01-02)'],
  ['a leap day', '- B-001: Export the cart (due 2028-02-29) (added 2026-01-02)'],
  ['a known milestone folder', '- B-001: Export the cart (due M-001) (added 2026-01-02)'],
  ['a known milestone row', '- B-001: Export the cart (due M-002) (added 2026-01-02)'],
  ['no due field', '- B-001: Export the cart (added 2026-01-02)'],
  ['a (due …) group elsewhere in the text', '- B-001: Look at (due someday) the totals (added 2026-01-02)'],
  ['a (due …) group elsewhere and a real due field', '- B-001: Look at (due 2026-2-3) the totals (due 2027-03-01) (added 2026-01-02)'],
] as const) {
  test(`M-026.AC-01: check prints no finding for a backlog row with ${name}`, () => {
    const result = check(shop(row));
    assert.equal(result.stdout, 'check: 0 errors, 0 warnings\n', result.stderr);
    assert.equal(result.status, 0);
  });
}

test('M-026.AC-02: check prints no finding for the form of a line of a ## Deferred section', () => {
  const deferred = '\n## Deferred\n\n- Review prices later\n- Check the totals (due someday)\nA line of prose\n- Review the look (due M-002)\n';
  const result = check(shop('- B-001: Export the cart (added 2026-01-02)', deferred));
  assert.equal(result.stdout, 'check: 0 errors, 0 warnings\n', result.stderr);
  assert.equal(result.status, 0);
});

test('M-026.AC-02: the roadmap template has no ## Deferred section', () => {
  const template = read(join(ROOT, 'plugin/templates'), 'roadmap.md');
  assert.match(template, /^## Backlog$/m);
  assert.doesNotMatch(template, /^## Deferred\b/m);
});
