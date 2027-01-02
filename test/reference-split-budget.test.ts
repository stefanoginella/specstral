import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import * as budget from '../scripts/check-budget.ts';
import { ROOT, tempDir, write } from './helpers.ts';

// M-037.AC-01 and AC-02: the budget check after the reference split (D-05, D-06, D-09). A command row counts each
// part that a core file of its `## Read first` names with "every `<command>` run"; each other reference file has a
// cap row of its own in REFERENCE_CAPS (paths relative to the plugin folder), the 4th argument of budgetRows and
// budgetIssues.

const PLUGIN = join(ROOT, 'plugin');
type Caps = Record<string, number>;
const issues = (dir: string, commands: Record<string, budget.CommandCap>, agents: Caps, references: Caps): string[] =>
  (budget.budgetIssues as (d: string, c: Record<string, budget.CommandCap>, a: Caps, r: Caps) => string[])(dir, commands, agents, references);
const rows = (dir: string, commands: Record<string, budget.CommandCap>, agents: Caps, references: Caps): budget.BudgetRow[] =>
  (budget.budgetRows as (d: string, c: Record<string, budget.CommandCap>, a: Caps, r: Caps) => budget.BudgetRow[])(dir, commands, agents, references);

// The parts that a core file names in its `## Parts` section, each with its condition.
function parts(text: string): Array<{ part: string; condition: string }> {
  const section = /^## Parts\n([\s\S]*?)(?=^## |(?![\s\S]))/m.exec(text.replaceAll('\r\n', '\n'))?.[1] ?? '';
  return [...section.matchAll(/^- `<plugin root>\/(references\/[A-Za-z0-9_.-]+\.md)`: (.*)$/gm)].map((m) => ({ part: m[1] ?? '', condition: m[2] ?? '' }));
}

// The M-034 loads of the commands whose load this milestone lowers.
const M034_LOADS: Record<string, number> = { build: 22_412, quick: 30_156, uat: 23_912, review: 13_585, define: 14_498, triage: 12_917 };

test('M-037.AC-01: the build, quick, uat, review, define, and triage loads are below their M-034 loads, plan is at or below its cap, and each of the 7 caps is its load rounded up to the next 100 tokens', () => {
  const found = budget.budgetRows(PLUGIN);
  for (const [name, before] of Object.entries(M034_LOADS)) {
    const row = found.find((r) => r.name === name);
    assert.ok(row, `no budget row for ${name}`);
    assert.ok(row.load < before, `${name} loads ~${row.load} tok, not below its M-034 load ${before}`);
  }
  const plan = found.find((r) => r.name === 'plan');
  assert.ok(plan, 'no budget row for plan');
  assert.ok(plan.load <= plan.cap, `plan loads ~${plan.load} tok, over its cap ${plan.cap}`);
  for (const name of [...Object.keys(M034_LOADS), 'plan']) {
    const row = found.find((r) => r.name === name)!;
    assert.equal(row.cap, Math.ceil(row.load / 100) * 100, `${name}: cap ${row.cap}, load ${row.load}`);
  }
});

test('M-037.AC-01: each command row counts every part that a core file of the row names with "every `<command>` run", so a load leaves out no part that each run reads', () => {
  for (const row of budget.budgetRows(PLUGIN).filter((r) => !r.name.startsWith('agents/'))) {
    for (const file of row.files.filter((f) => f.startsWith('references/'))) {
      for (const { part, condition } of parts(readFileSync(join(PLUGIN, file), 'utf8'))) {
        if (condition.includes(`every \`${row.name}\` run`)) assert.ok(row.files.includes(part), `${row.name}: ${part}, which ${file} names for every ${row.name} run, is not in its row`);
      }
    }
  }
  const named = (name: string) => budget.budgetRows(PLUGIN).find((r) => r.name === name)?.files ?? [];
  assert.ok(named('quick').includes('references/roadmap-match-quick.md'), 'the quick row lacks roadmap-match-quick.md');
  assert.ok(named('plan').includes('references/roadmap-match-plan.md'), 'the plan row lacks roadmap-match-plan.md');
  // review-uat.md is in no row: uat reads it only for a fix (M-052.AC-09, test/code-map-rules.test.ts).
  assert.ok(named('review').includes('references/review-adhoc.md'), 'the review row lacks review-adhoc.md');
});

// A plugin with one skill `demo`: its Read first lists start.md (always) and design.md (on a condition); later.md
// is in no Read first list. start.md names two parts in its `## Parts`: demo-part.md for every demo run, and
// strict-part.md for a `strict` unit; later.md names later-part.md for every demo run.
function plugin(): string {
  const dir = tempDir('specstral-budget-parts-');
  write(dir, 'skills/demo/SKILL.md', '# Demo\n\n## Read first\n\n- `${CLAUDE_PLUGIN_ROOT}/references/start.md`, and run it.\n- `${CLAUDE_PLUGIN_ROOT}/references/design.md`, only for a `design` milestone.\n\n## Invariants\n\n- Read later.\n');
  write(dir, 'references/start.md', '# Start\n\nThe start.\n\n## Parts\n\n- `<plugin root>/references/demo-part.md`: every `demo` run.\n- `<plugin root>/references/strict-part.md`: a `strict` unit.\n- `<plugin root>/references/other-part.md`: every `other` run.\n\n## Goal\n\nStart.\n');
  write(dir, 'references/design.md', 'x'.repeat(4000));
  write(dir, 'references/later.md', '# Later\n\n## Parts\n\n- `<plugin root>/references/later-part.md`: every `demo` run.\n');
  write(dir, 'references/demo-part.md', 'd'.repeat(800));
  write(dir, 'references/strict-part.md', 's'.repeat(400));
  write(dir, 'references/other-part.md', 'o'.repeat(400));
  write(dir, 'references/later-part.md', 'l'.repeat(400));
  write(dir, 'agents/helper.md', 'y'.repeat(800));
  return dir;
}

// The demo row without and with its part.
const COMMANDS = { demo: { files: ['references/start.md'], cap: 100_000 } };
const WITH_PART = { demo: { files: ['references/start.md', 'references/demo-part.md'], cap: 100_000 } };
const AGENTS = { helper: 200 };
const REFERENCES: Caps = { 'references/design.md': 1000, 'references/later.md': 100, 'references/demo-part.md': 200, 'references/strict-part.md': 100, 'references/other-part.md': 100, 'references/later-part.md': 100 };
const without = (...keys: string[]): Caps => Object.fromEntries(Object.entries(REFERENCES).filter(([k]) => !keys.includes(k)));

test('M-037.AC-02: a reference file that no command row counts and that has no cap row of its own fails and names the file', () => {
  const dir = plugin();
  assert.deepEqual(issues(dir, COMMANDS, AGENTS, REFERENCES), []);
  for (const file of Object.keys(REFERENCES)) {
    const found = issues(dir, COMMANDS, AGENTS, without(file));
    assert.equal(found.length, 1, `${file}: ${found.join(' | ')}`);
    assert.ok(found[0]!.includes(file), found[0]);
  }
});

test('M-037.AC-02: a reference file over its own cap fails and names the file; at its cap it passes', () => {
  const dir = plugin();
  assert.deepEqual(issues(dir, COMMANDS, AGENTS, { ...REFERENCES, 'references/design.md': 1000 }), []);
  const over = issues(dir, COMMANDS, AGENTS, { ...REFERENCES, 'references/design.md': 999 });
  assert.equal(over.length, 1, over.join(' | '));
  assert.ok(over[0]!.includes('references/design.md'), over[0]);
});

test('M-037.AC-02: a part that a Read-first core file names with "every `<command>` run" may sit in that command row and counts in its load; a part of another condition, command, or core may not', () => {
  const dir = plugin();
  assert.deepEqual(issues(dir, WITH_PART, AGENTS, without('references/demo-part.md')), []);
  const skill = readFileSync(join(dir, 'skills/demo/SKILL.md'), 'utf8').length;
  const start = readFileSync(join(dir, 'references/start.md'), 'utf8').length;
  assert.equal(rows(dir, WITH_PART, AGENTS, without('references/demo-part.md')).find((r) => r.name === 'demo')?.load, Math.ceil((skill + start + 800) / 4));
  for (const part of ['references/strict-part.md', 'references/other-part.md', 'references/later-part.md']) {
    const found = issues(dir, { demo: { files: ['references/start.md', 'references/demo-part.md', part], cap: 100_000 } }, AGENTS, without('references/demo-part.md', part));
    assert.ok(found.length > 0, `${part}: no issue`);
    for (const issue of found) assert.ok(issue.includes(part), issue);
  }
});

test('M-037.AC-02: the plugin of this milestone passes, with a REFERENCE_CAPS row for each reference file that no command row counts', () => {
  const caps = (budget as { REFERENCE_CAPS?: Caps }).REFERENCE_CAPS;
  assert.ok(caps && typeof caps === 'object', 'scripts/check-budget.ts exports no REFERENCE_CAPS');
  const counted = new Set(Object.values(budget.COMMAND_CAPS).flatMap((row) => row.files));
  for (const name of readdirSync(join(PLUGIN, 'references')).filter((n) => n.endsWith('.md'))) {
    const file = `references/${name}`;
    if (!counted.has(file)) assert.ok(file in caps, `${file} is in no command row and has no REFERENCE_CAPS row`);
  }
  assert.deepEqual(budget.budgetIssues(PLUGIN), []);
});
