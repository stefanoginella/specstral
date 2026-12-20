import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import * as budget from '../scripts/check-budget.ts';
import { ROOT } from './helpers.ts';

// M-038.AC-05: the budget check after the skill-body move (D-03). The loads and caps of each command row at 4c3c1a1
// (`node scripts/check-budget.ts` on that commit; the spec's `## Scope` names the eight of this milestone).

const PLUGIN = join(ROOT, 'plugin');

const BASE: Record<string, { load: number; cap: number }> = {
  build: { load: 17_320, cap: 17_400 },
  define: { load: 11_757, cap: 11_800 },
  handoff: { load: 3_379, cap: 3_700 },
  plan: { load: 15_531, cap: 15_600 },
  quick: { load: 23_247, cap: 23_300 },
  release: { load: 9_658, cap: 10_100 },
  review: { load: 12_742, cap: 12_800 },
  setup: { load: 13_275, cap: 13_700 },
  status: { load: 2_934, cap: 3_300 },
  triage: { load: 10_244, cap: 10_300 },
  uat: { load: 19_083, cap: 19_100 },
};

// The load checks of `node scripts/check-budget.ts`, through its exports: its always-on step runs `claude plugin
// details`, which the `static` CI job checks and the test shards cannot run (D-13).
test('M-038.AC-05: node scripts/check-budget.ts passes: each command, agent, and reference load is within its cap, and the script reports no issue', () => {
  const rows = budget.budgetRows(PLUGIN);
  for (const name of Object.keys(budget.COMMAND_CAPS)) assert.ok(rows.some((r) => r.name === name), `no budget row for ${name}`);
  for (const name of Object.keys(budget.AGENT_CAPS)) assert.ok(rows.some((r) => r.name === `agents/${name}.md`), `no budget row for agents/${name}.md`);
  for (const file of Object.keys(budget.REFERENCE_CAPS)) assert.ok(rows.some((r) => r.name === file), `no budget row for ${file}`);
  for (const row of rows) assert.ok(row.load <= row.cap, `${row.name} loads ~${row.load} tok, over its cap ${row.cap}`);
  assert.deepEqual(budget.budgetIssues(PLUGIN), []);
  assert.deepEqual(budget.missingPartIssues(PLUGIN), []);
});

test('M-038.AC-05: no command load is above its cap at 4c3c1a1, each cap whose load dropped equals its new load rounded up to the next 100 tokens, and each other cap is its 4c3c1a1 cap (D-03)', () => {
  const rows = budget.budgetRows(PLUGIN).filter((r) => !r.name.includes('/'));
  assert.deepEqual(rows.map((r) => r.name).sort(), Object.keys(BASE).sort());
  for (const row of rows) {
    const base = BASE[row.name]!;
    assert.ok(row.load <= base.cap, `${row.name} loads ~${row.load} tok, over its 4c3c1a1 cap ${base.cap}`);
    const want = row.load < base.load ? Math.ceil(row.load / 100) * 100 : base.cap;
    assert.equal(row.cap, want, `${row.name}: cap ${row.cap}, load ${row.load} (4c3c1a1: load ${base.load}, cap ${base.cap})`);
  }
});

test('M-038.AC-05: the define and triage loads drop below their 4c3c1a1 loads, as their moved text goes to files that only some runs read (D-03, D-05)', () => {
  const rows = budget.budgetRows(PLUGIN);
  for (const name of ['define', 'triage']) {
    const row = rows.find((r) => r.name === name);
    assert.ok(row, `no budget row for ${name}`);
    assert.ok(row.load < BASE[name]!.load, `${name} loads ~${row.load} tok, not below its 4c3c1a1 load ${BASE[name]!.load}`);
  }
});
