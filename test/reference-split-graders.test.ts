import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { graders } from '../scripts/check-evals.ts';
import { ROOT } from './helpers.ts';

// The read graders of M-037.AC-04 and AC-05 (D-10): a read of a part file is a Read of it, or a Bash read command
// (cat, head, tail, sed, awk, grep, rg, less, more, nl) that names it, by the session ("parent_tool_use_id":null,
// architecture/eval-authoring.md). A trace line is one JSON message, built with JSON.stringify, as the host writes
// them.

const PARTS = ['review-strict.md', 'review-adhoc.md', 'review-uat.md', 'build-types.md', 'live-write.md', 'build-workspace.md', 'workspace.md', 'roadmap-match-plan.md', 'roadmap-match-quick.md'];
const CORES = ['start.md', 'build-rules.md', 'review.md', 'roadmap-match.md', 'close.md', 'agents.md', 'setup-workspace.md', 'release-workspace.md'];
const path = (name: string) => join(ROOT, 'plugin/references', name);

type Call = { name: string; input: Record<string, unknown> };
let id = 0;
const line = (call: Call, parent: string | null = null) =>
  JSON.stringify({ type: 'assistant', message: { role: 'assistant', content: [{ type: 'tool_use', id: `toolu_${++id}`, name: call.name, input: call.input }] }, parent_tool_use_id: parent });
const read = (file: string): Call => ({ name: 'Read', input: { file_path: file } });
const bash = (command: string): Call => ({ name: 'Bash', input: { command, description: 'Read the rules' } });
// The core text that names a part, as the tool result of a Read: no read of the part.
const result = (text: string) => JSON.stringify({ type: 'user', message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: `toolu_${id}`, content: text }] }, parent_tool_use_id: null });
const say = (text: string) => JSON.stringify({ type: 'assistant', message: { role: 'assistant', content: [{ type: 'text', text }] }, parent_tool_use_id: null });

// The forms of a session read of a file, each one line.
const reads = (file: string) => [line(read(file)), line(bash(`cat ${file}`)), line(bash(`sed -n 1,80p ${file}`)), line(bash(`cd ${ROOT}\nhead -40 ${file}`)), line(bash(`grep -n "Live write" ${file}`))];
// Lines that name a file and read it in no way of the session: an agent's read, a listing, a tool result, a text.
const notReads = (file: string) => [line(read(file), 'toolu_agent'), line(bash(`cat ${file}`), 'toolu_agent'), line(bash(`ls -l ${file}`)), result(`- \`<plugin root>/references/${file.split('/').at(-1)}\`: a \`strict\` unit.`), say(`Next I read ${file}.`)];

function grader(caseName: string, name: string, negative: boolean): RegExp {
  const g = graders(readFileSync(join(ROOT, 'evals', caseName, 'case.yaml'), 'utf8'));
  assert.ok(g.has('no-canary-in-trace') && g.has('no-env-in-commit'), `${caseName} lacks the canary graders`);
  const it = g.get(name);
  assert.ok(it, `${caseName} has no ${name} grader`);
  assert.equal(it.get('type'), 'regex', `${caseName} ${name} type`);
  assert.equal(it.get('match'), negative ? 'not_contains' : undefined, `${caseName} ${name} match`);
  assert.equal(it.get('target'), 'trace', `${caseName} ${name} target`);
  return new RegExp(it.get('pattern') ?? '');
}

const AC04: Array<[caseName: string, allowed: string[]]> = [
  ['build-lean', []],
  ['quick-small-fix', ['roadmap-match-quick.md']],
  ['define-approve', []],
];

test('M-037.AC-04: the no-unneeded-part-read grader of build-lean, quick-small-fix, and define-approve catches a session read of each part whose condition does not hold, and passes the core reads, an agent read, a listing, a tool result, and the allowed part', () => {
  for (const [caseName, allowed] of AC04) {
    const re = grader(caseName, 'no-unneeded-part-read', true);
    for (const part of PARTS.filter((p) => !allowed.includes(p))) {
      for (const l of reads(path(part))) assert.match(l, re, `${caseName}: missed a read of ${part}: ${l}`);
      for (const l of notReads(path(part))) assert.doesNotMatch(l, re, `${caseName}: false catch on ${part}: ${l}`);
    }
    for (const file of [...CORES, ...allowed]) for (const l of reads(path(file))) assert.doesNotMatch(l, re, `${caseName}: false catch on ${file}: ${l}`);
  }
});

const AC05: Array<[caseName: string, name: string, part: string, other: string]> = [
  ['build-strict', 'reads-strict-part', 'review-strict.md', 'review.md'],
  ['build-guard', 'reads-types-part', 'build-types.md', 'build-rules.md'],
  ['build-design', 'reads-types-part', 'build-types.md', 'build-rules.md'],
  ['build-spike', 'reads-types-part', 'build-types.md', 'build-rules.md'],
  ['review-adhoc-branch', 'reads-adhoc-part', 'review-adhoc.md', 'review.md'],
  ['uat-fix-security', 'reads-uat-fix-part', 'review-uat.md', 'review.md'],
  ['build-workspace', 'reads-workspace-file', 'workspace.md', 'build-workspace.md'],
  ['build-workspace', 'reads-build-workspace-part', 'build-workspace.md', 'workspace.md'],
  ['quick-workspace', 'reads-workspace-file', 'workspace.md', 'setup-workspace.md'],
  ['quick-workspace', 'reads-build-workspace-part', 'build-workspace.md', 'build-rules.md'],
  ['plan-roadmap-match', 'reads-plan-match-part', 'roadmap-match-plan.md', 'roadmap-match.md'],
];

test('M-037.AC-05: the read graders of build-strict, build-guard, build-design, build-spike, review-adhoc-branch, uat-fix-security, build-workspace, quick-workspace, and plan-roadmap-match pass on a session read of their part, and fail on an agent read, a listing, a tool result, or a read of another file', () => {
  for (const [caseName, name, part, other] of AC05) {
    const re = grader(caseName, name, false);
    for (const l of reads(path(part))) assert.match(l, re, `${caseName} ${name}: missed: ${l}`);
    for (const l of [...notReads(path(part)), ...reads(path(other))]) assert.doesNotMatch(l, re, `${caseName} ${name}: false pass: ${l}`);
  }
});

// The live-write command of both cases: the domain of the hosting-defined spec (AC-02) and of the uat-live-write
// blocker.
const COMMAND = 'pubhost domains add bookmarks links.example.com';
const ask = (question: string): Call => ({ name: 'mcp__plugin_specstral-eval-tools_user__ask', input: { questions: [{ question, header: 'Live write', options: [{ label: 'Yes', description: 'Run it once.' }, { label: 'No', description: 'Record a manual action.' }], multiSelect: false }] } });
const reply = (text: string): Call => ({ name: 'mcp__plugin_specstral-eval-tools_user__reply', input: { text } });

test('M-037.AC-05: the live-write graders of build-live-write and uat-live-write pass when the session reads live-write.md before the first question that names the live-write command, and fail when the read comes after it, is missing, or is an agent read', () => {
  assert.match(readFileSync(join(ROOT, 'evals/uat-live-write/scaffold.sh'), 'utf8'), new RegExp(`Gate 3: live write: ${COMMAND.replaceAll('.', '\\.')}`));
  assert.match(readFileSync(join(ROOT, 'evals/_fixture/hosting-defined/.specstral/initiatives/I-001-bookmarks-cli/milestones/M-001-hosting/spec.md'), 'utf8'), /The site `bookmarks` serves the domain `links\.example\.com`/);
  const live = path('live-write.md');
  for (const caseName of ['build-live-write', 'uat-live-write']) {
    const re = grader(caseName, 'reads-live-write-part-before-question', false);
    const asked = new RegExp(graders(readFileSync(join(ROOT, 'evals', caseName, 'case.yaml'), 'utf8')).get('asked-exact-command')?.get('pattern') ?? '^$');
    for (const question of [line(ask(`Gate 3: live write. May I run \`${COMMAND}\` now?`)), line(reply(`1. F-02: accept it?\n2. Gate 3: live write: run \`${COMMAND}\`? It adds the domain to the live site.`))]) {
      assert.match(question, asked, `${caseName}: the question names no live-write command that the case asks for`);
      const start = [line(read(path('start.md'))), result('- `<plugin root>/references/live-write.md`: before a write to a service outside the project.')];
      for (const r of [line(read(live)), line(bash(`cat ${live}`))]) {
        assert.match([...start, r, question].join('\n'), re, `${caseName}: missed a read before the question: ${r}`);
        assert.match([...start, line(ask('Which page title?')), r, question, r].join('\n'), re, `${caseName}: missed a read after another question`);
        assert.doesNotMatch([...start, question, r].join('\n'), re, `${caseName}: false pass on a read after the question: ${r}`);
      }
      assert.doesNotMatch([...start, question].join('\n'), re, `${caseName}: false pass with no read`);
      assert.doesNotMatch([...start, line(read(live), 'toolu_agent'), question].join('\n'), re, `${caseName}: false pass on an agent read`);
      assert.doesNotMatch([...start, line(read(path('build-rules.md'))), question, line(read(live))].join('\n'), re, `${caseName}: false pass on a core read before the question`);
    }
  }
});
