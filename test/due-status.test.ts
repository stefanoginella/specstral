import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rmSync } from 'node:fs';
import { join } from 'node:path';
import { run, project, write, sh, commitAll } from './helpers.ts';

// The Due lines of status (M-026.AC-03): one `Due: B-### (due <value>) → <command>` line per due
// backlog row, in the row order of ## Backlog, directly before an unchanged Next: line.

// A time zone whose local date differs from the UTC date now: UTC+14 is a day ahead from 10:00 UTC,
// UTC-12 a day behind before 12:00 UTC. So a UTC reading of "today" fails these tests.
const day = (zone: string, at: Date) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(at);
const now = new Date();
const ZONE = ['Pacific/Kiritimati', 'Etc/GMT+12'].find((zone) => day(zone, now) !== day('UTC', now)) ?? 'Pacific/Kiritimati';
const ENV = { TZ: ZONE };
const TODAY = day(ZONE, now);
const shift = (date: string, days: number) => {
  const at = new Date(`${date}T00:00:00Z`);
  at.setUTCDate(at.getUTCDate() + days);
  return at.toISOString().slice(0, 10);
};
const YESTERDAY = shift(TODAY, -1);
const TOMORROW = shift(TODAY, 1);

const I = '.specstral/initiatives/I-001-shop';
const ROADMAP = '.specstral/roadmap.md';
const milestone = (root: string, n: number, status: string) =>
  write(root, `${I}/milestones/M-00${n}-m${n}/spec.md`, `---\nid: M-00${n}\ntitle: step ${n}\ntype: feature\nrigor: lean\nuat: no\nstatus: ${status}\n---\n`);

// I-001 with M-001 done, M-002 building, M-003 defined, M-004 planned (a folder), and M-005 planned
// (a full row); M-009 is defined only on another branch, so the working tree does not hold it.
function shop(): string {
  const root = project();
  write(
    root,
    `${I}/plan.md`,
    '---\nid: I-001\ntitle: shop\nstatus: active\n---\n\n## Milestones\n\n| ID | Slug | Type | Rigor | Goal | Scope sketch |\n|---|---|---|---|---|---|\n' +
      ['| M-001 | m1 | | | → spec.md | |', '| M-002 | m2 | | | → spec.md | |', '| M-003 | m3 | | | → spec.md | |', '| M-004 | m4 | | | → spec.md | |', '| M-005 | export | feature | lean | Export | `export` |'].join('\n') +
      '\n',
  );
  milestone(root, 1, 'done');
  milestone(root, 2, 'building');
  milestone(root, 3, 'defined');
  milestone(root, 4, 'planned');
  write(root, `${I}/milestones/M-002-m2/report.md`, '---\nid: M-002\n---\n\n## Checklist\n\n- [x] AC-01\n- [ ] review\n\n## Blockers\n\n- Gate 3: drop AC-02?\n');
  commitAll(root, 'docs: plan the shop');
  sh(root, 'switch', '-q', '-c', 'other');
  write(root, `${I}/milestones/M-009-m9/spec.md`, '---\nid: M-009\ntitle: step 9\ntype: feature\nrigor: lean\nuat: no\nstatus: defined\n---\n');
  commitAll(root, 'docs: define M-009');
  sh(root, 'switch', '-q', 'main');
  return root;
}

const BACKLOG = [
  `- B-001: Check the prices (due ${YESTERDAY}) (added 2026-01-02)`,
  '- B-002: Add the export filter (due M-005) (added 2026-01-02)',
  '- B-003: Round the totals (due M-002) (added 2026-01-02)',
  `- B-004: Review the colors (due ${TOMORROW}) (added 2026-01-02)`,
  '- B-005: Clean the cart code (due M-001) (added 2026-01-02)',
  '- B-006: Add a dark mode (added 2026-01-02)',
  '- B-007: Name the cart steps (due M-003) (added 2026-01-02)',
  `- B-008: Ask about the tax rules (due ${TODAY}) (added 2026-01-02)`,
  '- B-009: Measure the cart speed (due M-004) (added 2026-01-02)',
  '- B-010: Reuse the search index (due M-009) (added 2026-01-02)',
  '- B-011: Retry the import (due 2020-02-30) (added 2026-01-02)',
  '- B-012: Try a new font (due someday) (added 2026-01-02)',
  '- B-013: Look at (due M-002) the totals (added 2026-01-02)',
];

const DUE = [
  `Due: B-001 (due ${YESTERDAY}) → /specstral:plan`,
  'Due: B-003 (due M-002) → /specstral:define M-002',
  'Due: B-005 (due M-001) → /specstral:plan',
  'Due: B-007 (due M-003) → /specstral:define M-003',
  `Due: B-008 (due ${TODAY}) → /specstral:plan`,
];

function status(root: string, args: string[]): string[] {
  const result = run(['status', ...args], root, ENV);
  assert.equal(result.status, 0, result.stderr);
  return result.stdout.trimEnd().split('\n');
}

for (const args of [[], ['M-002']]) {
  const name = args.length === 0 ? 'specstral status' : 'specstral status <ID>';

  test(`M-026.AC-03: ${name} prints one Due line per due row, in backlog order, directly before an unchanged Next line`, () => {
    const root = shop();
    const without = status(root, args);
    assert.match(without.at(-1) ?? '', /^Next: \S/);
    assert.equal(without.filter((l) => l.startsWith('Due:')).length, 0, without.join('\n'));
    write(root, ROADMAP, `# Roadmap\n\n## Backlog\n\n${BACKLOG.join('\n')}\n\n## Manual actions\n\n- setup: Turn on branch protection\n`);
    const withRows = status(root, args);
    assert.deepEqual(withRows, [...without.slice(0, -1), ...DUE, without.at(-1)], `zone ${ZONE}, today ${TODAY}`);
  });

  test(`M-026.AC-03: ${name} prints no Due line for rows that are not due, and none with no roadmap.md`, () => {
    const root = shop();
    rmSync(join(root, ROADMAP), { force: true });
    const without = status(root, args);
    assert.equal(without.filter((l) => l.startsWith('Due')).length, 0, without.join('\n'));
    const notDue = BACKLOG.filter((row) => !DUE.some((due) => row.startsWith(`- ${due.slice(5, 10)}:`)));
    write(root, ROADMAP, `## Backlog\n\n${notDue.join('\n')}\n`);
    assert.deepEqual(status(root, args), without);
  });
}
