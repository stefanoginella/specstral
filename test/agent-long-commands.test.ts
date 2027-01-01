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

// M-053 F-66: the lead runs the real checks itself after a fix round, so it holds the line too.
const FILES = ['implementer', 'test-writer', 'checker', 'reviewer', 'verifier', 'review-lead'].map((name) => `agents/${name}.md`);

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

// M-053 F-67: the host moves a command to the background before its limit, and its own text then asks for the end of the turn.
test('M-053 F-67: each agent that runs commands waits in the foreground with short sleep loops for a command in the background, until it has ended, and never starts it again', () => {
  for (const file of FILES) {
    const line = rule(file, '- Long commands:');
    says(line, /\bhost\b[^.]*\bmoved\b|\bmoved\b[^.]*\bhost\b/, /\bwait in the foreground\b/, /`sleep`/, /\bunder 2 minutes\b/, /\buntil\b[^.]*\bend(?:s|ed)?\b/);
    says(line, /\bnever start it (?:again|twice|a second time)\b/);
  }
});

test('M-053 F-67: each agent that runs commands starts a command of more than 10 minutes in the background', () => {
  for (const file of FILES) assert.match(rule(file, '- Long commands:'), /\b(?:more than|over) 10 minutes\b[^.:]*\bin the background\b/, file);
});

// The time limit in minutes of the one sentence that holds every part.
function limit(line: string, ...parts: RegExp[]): number {
  const found = sentences(line).filter((s) => parts.every((part) => part.test(s)));
  assert.equal(found.length, 1, `${found.length} sentences with ${parts.join(' ')} in:\n${line}`);
  const time = /\b(?:(?:an|one|1) (hour)|(\d+) minutes)\b/.exec(found[0]!);
  assert.ok(time, `no time limit in: ${found[0]}`);
  return time[1] ? 60 : Number(time[2]);
}

// M-053 F-69: a command that hangs held its agent for ever, and the lead of an interactive session with it.
// M-053 F-71: with the limit of the lead for a missing agent, the lead could start a second agent beside the first.
test('M-053 F-69: each agent that runs commands waits at most 45 minutes in total for a long command, then stops it and reports it as not run with the reason', () => {
  for (const file of FILES) {
    const line = rule(file, '- Long commands:');
    assert.equal(limit(line, /\b(?:in total|in all|altogether|whole)\b/), 45, file);
    says(line, /\b(?:after|then)\b/i, /\bstop (?:it|(?:the|that) command)\b/, /\bnot run\b/, /\breason\b/);
  }
});

test('M-053 F-71: the limit for a long command is shorter than the time after which the review lead counts a missing agent as one with no result', () => {
  const lead = limit(rule('agents/review-lead.md', '- Waiting:'), /\bmissing\b/, /\bno result\b/);
  for (const file of FILES) {
    const command = limit(rule(file, '- Long commands:'), /\bnot run\b/);
    assert.ok(command < lead, `${file}: ${command} minutes, the lead ${lead}`);
  }
});

test('M-053 F-66: the wait of the review lead for its own long command is an exception to the waiting rule of agents.md too', () => {
  says(rule('agents/review-lead.md', '- Waiting:'), /\bexceptions?\b/, /`agents\.md`/, /\b(?:your|own)\b[^.:]*\bcommands?\b/);
});

// M-053 F-68: with "a file of the brief" in place of the list, a test or a vote file could answer a choice that the user never made.
test('M-053 F-68: only the spec, the plan, the architecture, the constitution, and the request can answer a major HOW choice of the implementer', () => {
  const sources = /^- A major HOW choice that (.*?): do not take it\./.exec(rule('agents/implementer.md', '- A major HOW choice'))?.[1] ?? '';
  assert.deepEqual([...sources.matchAll(/`([^`]+)`/g)].map((m) => m[1]).sort(), ['<architecture>', '<constitution>', '<plan>', '<spec>'], sources);
  assert.match(sources, /\bthe request\b/);
  assert.doesNotMatch(sources, /\bbrief\b/);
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
