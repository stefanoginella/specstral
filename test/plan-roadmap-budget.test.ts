import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as budget from '../scripts/check-budget.ts';
import { chars } from '../src/caps.ts';
import { ROOT } from './helpers.ts';

const PLUGIN = join(ROOT, 'plugin');
const PART = 'references/roadmap-match-plan.md';

// A line on roadmap rows. Every rule line of the plan part matched it before Q-045.
const ROW_LINE = /roadmap|`Quick:`|B-###|\bdue\b|backlog|## Next|## Later/i;

// The characters of the row lines in each other file of the plan load before Q-045; a file that is not here had none.
const BEFORE: Record<string, number> = {
  'skills/plan/SKILL.md': 1018,
  'references/start.md': 467,
  'references/close.md': 2633,
  'references/writers.md': 1922,
  'references/roadmap-match.md': 5251,
};

test('Q-045.AC-03: the roadmap rules that only plan loads take at most 1,500 tokens in every run, with the row lines that another file of the plan load gained', () => {
  const plan = budget.budgetRows(PLUGIN).find((r) => r.name === 'plan');
  assert.ok(plan, 'no budget row for plan');
  assert.deepEqual(budget.missingPartIssues(PLUGIN), [], 'the plan load leaves out a part that every run reads');
  const read = (file: string): string => readFileSync(join(PLUGIN, file), 'utf8');
  const part = plan.files.includes(PART) ? chars(read(PART)) : 0;
  const gained = plan.files.filter((f) => f !== PART).map((file) => {
    const now = chars(read(file).split('\n').filter((l) => ROW_LINE.test(l)).join('\n'));
    return { file, count: Math.max(0, now - (BEFORE[file] ?? 0)) };
  }).filter((g) => g.count > 0);
  const load = budget.tokens(part + gained.reduce((sum, g) => sum + g.count, 0));
  assert.ok(load <= 1500, `the plan-only roadmap rules load ~${load} tok, over 1500: ${PART} ~${budget.tokens(part)} tok, gained in other files: ${gained.map((g) => `${g.file} ${g.count} chars`).join(', ') || 'none'}`);
});
