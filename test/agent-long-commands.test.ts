import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { formatIssue, lintPlugin } from '../scripts/lint-prompts.ts';
import { ROOT, tempDir } from './helpers.ts';

// M-053 uat: a fix agent ran a long test suite in the background and ended its turn. The host told the review lead
// that the agent waits on its own background work, the lead ended its turn too, and the host ordered it to hand back
// with no saved result (.specstral/architecture/review-lead.md ## Agents of an agent). Only an interactive session
// shows this, so no eval run can, and the test reads the two rules.

const FILES = ['implementer', 'test-writer', 'checker', 'reviewer', 'verifier'].map((name) => `agents/${name}.md`);

// The one line of a real plugin file that starts with the label.
function rule(file: string, label: string): string {
  const found = readFileSync(join(ROOT, 'plugin', file), 'utf8').split('\n').filter((line) => line.startsWith(`${label} `));
  assert.equal(found.length, 1, `${file}: ${found.length} lines "${label}"`);
  return found[0]!;
}

// A period in a file name or a code span ends no sentence.
const sentences = (line: string) => line.split(/(?<=\.) (?=[A-Z])/);
const says = (line: string, ...parts: RegExp[]) => assert.ok(sentences(line).some((s) => parts.every((part) => part.test(s))), `no sentence with ${parts.join(' ')} in:\n${line}`);

test('M-053 uat: each agent that runs commands runs a long one in the foreground with a fitting time limit, and never ends its turn while one runs in the background', () => {
  for (const file of FILES) {
    const line = rule(file, '- Long commands:');
    says(line, /\bminutes\b/, /\btest suite\b/, /\bin the foreground\b/, /\btime limit\b/, /`timeout`/, /\b600000\b/);
    says(line, /\b[Nn]ever end your turn\b/, /\bwhile\b/, /\bin the background\b/);
    says(line, /^Why: /);
  }
});

test('M-053 uat: in an interactive session the review lead ends its turn only while one of its agents runs', () => {
  says(rule('agents/review-lead.md', '- Waiting:'), /\binteractive session\b/, /\b[Ee]nd your turn\b/, /\b(?:while|as long as)\b[^.]*\b(?:runs?|running)\b/);
});

test('M-053 uat: when its agents only wait on their own background work, the review lead keeps its turn open with the loop of a headless session until the list names them', () => {
  const line = rule('agents/review-lead.md', '- Waiting:');
  says(line, /\b[Kk]eep your turn open\b/, /\bheadless\b/, /\bown background work\b/);
  says(line, /\bin the foreground\b/, /`for n in [^`]*\bsleep 10\b[^`]*`/, /\buntil `specstral result list <ID> <step>` names\b/);
  says(line, /\bAfter an hour\b/, /\bno result\b/);
});

const LINE = '- Long commands: run a long command in the foreground.';
const DIFFERS = `# File\n\n${LINE.replace('foreground', 'background')}\n`;
const MISSING = '# File\n\nNo rule here.\n';

// The long-commands issues of a plugin folder where each file holds the line, except the changed one.
function issues(changed: Record<string, string> = {}) {
  const dir = tempDir('specstral-long-commands-');
  for (const file of FILES) {
    mkdirSync(dirname(join(dir, file)), { recursive: true });
    writeFileSync(join(dir, file), changed[file] ?? `# File\n\n${LINE}\n`);
  }
  return lintPlugin(dir).filter((issue) => issue.rule === 'long-commands');
}

test('M-053 uat: a long-commands line that differs or is missing in one agent file fails with the rule long-commands and names that file', () => {
  assert.deepEqual(issues(), []);
  for (const file of FILES) {
    for (const text of [DIFFERS, MISSING]) assert.deepEqual(issues({ [file]: text }).map((i) => `${i.level} ${i.file}`), [`error ${file}`], text);
  }
  assert.match(formatIssue(issues({ 'agents/checker.md': MISSING })[0]!), /^error plugin\/agents\/checker\.md long-commands: /);
});
