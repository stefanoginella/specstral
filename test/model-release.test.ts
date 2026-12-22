import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from './helpers.ts';

// Q-036 (.specstral/quick/Q-036-model-check-5-6.md): the texts of this repo for a new model release: the rule of
// `testing.md` (AC-03), the lines that `prompt-rules.md` asks of a Sonnet agent (AC-04), and the places that name the
// current models for a reader (AC-05). Each rule is found by its content, so a reworded but correct rule passes. The
// stop lines and sizes of the agent files (AC-04) are in test/audit-agents.test.ts, and the models of the eval driver
// (AC-01) in test/eval-suite-run.test.ts.

const read = (file: string): string => readFileSync(join(ROOT, file), 'utf8');

// The text of a `## ` section.
function section(file: string, heading: string): string {
  const lines = read(file).split('\n');
  const from = lines.indexOf(`## ${heading}`);
  assert.ok(from >= 0, `${file} has no ## ${heading}`);
  const next = lines.findIndex((l, i) => i > from && l.startsWith('## '));
  return lines.slice(from + 1, next === -1 ? lines.length : next).join('\n');
}

// The parts of a text that end with `.` or `;`.
const clauses = (text: string): string[] => text.split(/(?<=[.;])\s+/);

// --- AC-03: the rule for a new model release ---

// Each top-level rule of testing.md ## Rules, with its nested lines, that is about a new model release.
function releaseRules(): string {
  const rules = section('.specstral/testing.md', 'Rules').split(/\n(?=- )/).filter((r) => /\bnew model\b/i.test(r));
  assert.ok(rules.length > 0, 'testing.md ## Rules has no rule about a new model');
  return rules.join('\n');
}

function releaseClause(patterns: RegExp[], what: string): void {
  const text = releaseRules();
  assert.ok(clauses(text).some((c) => patterns.every((p) => p.test(c))), `the rule for a new model release does not ${what}: ${text}`);
}

const EVERY_CASE = /\b(?:every|each|all)\b(?: \w+){0,3} cases?\b/i;

test('Q-036.AC-03: at a new model release, testing.md tells the session to run the core cases first, and then every case under the user\'s cost cap', () => {
  releaseClause([/\bcore cases\b[^.;]*\bfirst\b|\bfirst\b[^.;]*\bcore cases\b/i], 'run the core cases first');
  releaseClause([/\bthen\b|\bafter\b/i, EVERY_CASE, /\bcost cap\b/i], 'then run every case under the cost cap');
  const text = releaseRules();
  assert.ok(text.search(/\bcore cases\b/i) < text.search(EVERY_CASE), `the core cases do not come before every case: ${text}`);
});

test('Q-036.AC-03: at a new model release, testing.md tells the session to stop and ask when the core cases show a broad problem', () => {
  releaseClause([/\bstop\b/i, /\bask\b/i, /\bbroad\b/i], 'stop and ask at a broad problem');
});

test('Q-036.AC-03: at a new model release, testing.md names the run to compare with, and the vendor guides to read for habits to look for', () => {
  releaseClause([/\bcompar\w+/i, /\b(?:last|latest|previous)\b[^.;]*\b(?:run|suite)\b|evals\/results\//i], 'name the run to compare with');
  releaseClause([/\bguides?\b/i, /\bvendor\b|\bAnthropic\b|\bprompting\b/i, /\bhabits?\b/i], 'name the vendor guides to read for habits');
});

test('Q-036.AC-03: at a new model release, testing.md names each place that holds a model name to change: the eval driver, AGENTS.md, and the bug report form', () => {
  const text = releaseRules();
  const missing = ['scripts/eval-suite.ts', 'AGENTS.md', 'bug_report.yml'].filter((place) => !text.includes(place));
  assert.deepEqual(missing, [], `the rule for a new model release leaves out a place: ${text}`);
});

// --- AC-04: the lines that prompt-rules.md asks of a Sonnet agent ---

test('Q-036.AC-04: prompt-rules.md asks a read-only Sonnet agent for the scope line and the stop line only, and a Sonnet agent that changes files also for the real-check line', () => {
  // Without the parentheses, which hold what each line says.
  const rule = read('.specstral/architecture/prompt-rules.md').split('\n').filter((l) => /\bSonnet agent\b/.test(l)).join('\n').replace(/\s*\([^()]*\)/g, '');
  const readOnly = /\bread-only\b(?:(?!\b(?:chang|edit|writ)\w*\b)[^.;])*/i.exec(rule)?.[0] ?? '';
  assert.match(readOnly, /\bscope line\b[^.;]*\bstop line\b/, `no rule asks a read-only Sonnet agent for the scope line and the stop line: ${rule}`);
  assert.doesNotMatch(readOnly, /(?<!\b(?:no|not the|without the|without a) )\breal-check line\b/, `the rule asks a read-only Sonnet agent for the real-check line: ${rule}`);
  assert.match(rule, /\b(?:chang|edit|writ)\w*\b[^.;]*\bfiles?\b[^.;]*\breal-check line\b/, `no rule asks a Sonnet agent that changes files for the real-check line: ${rule}`);
});

// --- AC-05: the current models for a reader ---

const OLD_MODEL = /\b(?:Opus|Sonnet) 5\.5\b/;

test('Q-036.AC-05: AGENTS.md ## Agents names Opus 5.6 and Sonnet 5.6 as the agent models, and no 5.5 model', () => {
  const agents = section('AGENTS.md', 'Agents');
  assert.match(agents, /\bOpus 5\.6\b/);
  assert.match(agents, /\bSonnet 5\.6\b/);
  assert.doesNotMatch(agents, OLD_MODEL);
});

test('Q-036.AC-05: the model field of the bug report form names Opus 5.6 and Sonnet 5.6, and no 5.5 model', () => {
  const field = read('.github/ISSUE_TEMPLATE/bug_report.yml').split(/\n(?= {2}- type: )/).find((f) => /^ {4}id: model$/m.test(f));
  assert.ok(field, 'the bug report form has no model field');
  assert.match(field, /\bOpus 5\.6\b/);
  assert.match(field, /\bSonnet 5\.6\b/);
  assert.doesNotMatch(field, OLD_MODEL);
});
