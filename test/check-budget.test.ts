import { test } from 'node:test';
import assert from 'node:assert/strict';
import { budgetIssues, budgetRows, missingPartIssues } from '../scripts/check-budget.ts';
import { tempDir, write } from './helpers.ts';

// A plugin with one skill `demo` (Read first: start.md, always; design.md, on a condition) and one agent `helper`.
function plugin(skillReadFirst = '- `${CLAUDE_PLUGIN_ROOT}/references/start.md`, and run it.\n- `${CLAUDE_PLUGIN_ROOT}/references/design.md`, only for a `design` milestone.\n'): string {
  const dir = tempDir('specstral-budget-');
  write(dir, 'skills/demo/SKILL.md', `# Demo\n\n## Read first\n\n${skillReadFirst}\n## Invariants\n\n- Read \${CLAUDE_PLUGIN_ROOT}/references/later.md.\n`);
  write(dir, 'references/start.md', 'x'.repeat(400));
  write(dir, 'references/design.md', 'x'.repeat(4000));
  write(dir, 'references/later.md', 'x'.repeat(40));
  write(dir, 'agents/helper.md', 'y'.repeat(800));
  return dir;
}

const COMMANDS = { demo: { files: ['references/start.md'], cap: 1000 } };
const AGENTS = { helper: 200 };
// The fixture's reference files, each with a cap row of its own (M-037 D-09).
const REFERENCES = { 'references/start.md': 100, 'references/design.md': 1000, 'references/later.md': 100 };

test('M-034.AC-01: a load at its cap passes; a command or agent file over its cap fails and names it, its load in tokens, and its cap', () => {
  const dir = plugin();
  const skill = budgetRows(dir, COMMANDS, AGENTS, REFERENCES).find((r) => r.name === 'demo')!;
  assert.deepEqual(skill.files, ['skills/demo/SKILL.md', 'references/start.md']);
  const load = skill.load;
  assert.deepEqual(budgetIssues(dir, { demo: { files: ['references/start.md'], cap: load } }, AGENTS, REFERENCES), []);
  const over = budgetIssues(dir, { demo: { files: ['references/start.md'], cap: load - 1 } }, { helper: 199 }, REFERENCES);
  assert.deepEqual(over.map((i) => i.split('. Next:')[0]), [`demo loads ~${load} tok, cap ${load - 1}`, 'agents/helper.md loads ~200 tok, cap 199']);
});

test('M-034.AC-02: tokens are characters ÷ 4, rounded up, over the SKILL.md and each listed file', () => {
  const dir = plugin();
  write(dir, 'skills/demo/SKILL.md', `## Read first\n\n- \`\${CLAUDE_PLUGIN_ROOT}/references/start.md\`\n`);
  const chars = `## Read first\n\n- \`\${CLAUDE_PLUGIN_ROOT}/references/start.md\`\n`.length + 400;
  assert.equal(budgetRows(dir, COMMANDS, AGENTS, REFERENCES).find((r) => r.name === 'demo')?.load, Math.ceil(chars / 4));
  write(dir, 'agents/helper.md', 'y'.repeat(801));
  assert.equal(budgetRows(dir, COMMANDS, AGENTS, REFERENCES).find((r) => r.name === 'agents/helper.md')?.load, 201);
});

test('M-034.AC-03: a skill with no cap row fails and names the skill', () => {
  const dir = plugin();
  write(dir, 'skills/other/SKILL.md', '## Read first\n\n- Nothing.\n');
  assert.deepEqual(budgetIssues(dir, COMMANDS, AGENTS, REFERENCES).map((i) => i.split('. Next:')[0]), ['skill other has no cap row']);
});

test('M-034.AC-03: a file of a cap row that is not in the skill\'s Read first list fails and names the skill and the file', () => {
  const dir = plugin();
  const named = (files: string[]) => budgetIssues(dir, { demo: { files, cap: 100_000 } }, AGENTS, REFERENCES).map((i) => i.split('. Next:')[0]);
  assert.deepEqual(named(['references/start.md', 'references/design.md']), []);
  assert.deepEqual(named(['references/later.md']), ['skill demo: plugin/references/later.md of its cap row is not in its ## Read first list']);
  assert.deepEqual(named(['references/gone.md']), ['skill demo: plugin/references/gone.md of its cap row does not exist']);
});

// M-037 F-28, F-29: a command row must count each part that a listed core names for every run of the command, and
// only a condition that is exactly "every `<command>` run" makes a part an every-run part.
test('M-037: a row that leaves out an every-run part fails and names the command and the part; a part of "every `demo` run at `strict`" is no every-run part', () => {
  const dir = plugin();
  write(dir, 'references/start.md', '# Start\n\n## Parts\n\n- `<plugin root>/references/demo-part.md`: every `demo` run.\n- `<plugin root>/references/strict-part.md`: every `demo` run at `strict`.\n');
  write(dir, 'references/demo-part.md', 'd'.repeat(40));
  write(dir, 'references/strict-part.md', 's'.repeat(40));
  const references = { ...REFERENCES, 'references/demo-part.md': 100, 'references/strict-part.md': 100 };
  const row = (files: string[]) => ({ demo: { files: ['references/start.md', ...files], cap: 100_000 } });
  assert.deepEqual(missingPartIssues(dir, row([])).map((i) => i.split('. Next:')[0]), ['skill demo: plugin/references/demo-part.md, which plugin/references/start.md names for every `demo` run, is not in its cap row']);
  assert.deepEqual(missingPartIssues(dir, row(['references/demo-part.md'])), []);
  const strict = budgetIssues(dir, row(['references/demo-part.md', 'references/strict-part.md']), AGENTS, references).map((i) => i.split('. Next:')[0]);
  assert.deepEqual(strict, ['skill demo: plugin/references/strict-part.md of its cap row is not in its ## Read first list']);
});
