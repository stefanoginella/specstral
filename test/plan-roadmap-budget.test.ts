import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as budget from '../scripts/check-budget.ts';
import { chars } from '../src/caps.ts';
import { ROOT } from './helpers.ts';

const PLUGIN = join(ROOT, 'plugin');

test('Q-045.AC-03: the roadmap rules that only plan loads take at most 1,500 tokens in every run', () => {
  const plan = budget.budgetRows(PLUGIN).find((r) => r.name === 'plan');
  assert.ok(plan, 'no budget row for plan');
  assert.deepEqual(budget.missingPartIssues(PLUGIN), [], 'the plan load leaves out a part that every run reads');
  const shared = new Set(Object.entries(budget.COMMAND_CAPS).filter(([name]) => name !== 'plan').flatMap(([, row]) => row.files));
  // Only the roadmap files: a rule moved into another file of the load counts in the cap of the whole plan load.
  const parts = plan.files.filter((f) => f.startsWith('references/roadmap-') && !shared.has(f));
  assert.notEqual(parts.length, 0, 'no plan-only roadmap file in the plan load');
  const load = budget.tokens(parts.reduce((sum, f) => sum + chars(readFileSync(join(PLUGIN, f), 'utf8')), 0));
  assert.ok(load <= 1500, `the plan-only roadmap rules load ~${load} tok, over 1500: ${parts.join(', ')}`);
});
