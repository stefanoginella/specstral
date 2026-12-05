import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { readdirSync, readFileSync, readlinkSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, sh, tempDir } from './helpers.ts';
import { graders } from '../scripts/check-evals.ts';

// Q-023 (.specstral/quick/Q-023-review-accuracy.md): the reviewer and the verifier cite head line
// numbers in the same words, the return-shape check reads only the ## Return section of an agent file,
// and the correctness and test quality lenses report a weakened guardrail, with the eval graders that
// show it. A trace line is one JSON message, so the trace samples are built with JSON.stringify, as the
// host writes them.

function plugin(file: string): string {
  return readFileSync(join(ROOT, 'plugin', file), 'utf8');
}

// The section of a Markdown text under the heading line, up to the next heading of that level or higher,
// outside code fences; the heading line included, trailing blank lines dropped.
function section(text: string, heading: string): string | undefined {
  const lines = text.split('\n');
  const start = lines.indexOf(heading);
  if (start < 0) return undefined;
  const level = heading.indexOf(' ');
  const stop = new RegExp(`^#{1,${level}} `);
  let fenced = false;
  let end = lines.length;
  for (let i = start + 1; i < lines.length; i++) {
    if (lines[i]!.startsWith('```')) fenced = !fenced;
    if (!fenced && stop.test(lines[i]!)) {
      end = i;
      break;
    }
  }
  return lines.slice(start, end).join('\n').trimEnd();
}

// --- AC-01: head-commit line numbers, in the same words ---

// The rule line on cited line numbers: it names the head commit and the diff output.
function lineNumberRule(file: string): string | undefined {
  return plugin(file).split('\n').find((l) => /\bhead commit\b/.test(l) && /\bdiff output\b/.test(l));
}

test('Q-023.AC-01: agents/reviewer.md and agents/verifier.md hold one equal line: cite each file:line by the head commit line number, the base for a removed line, never a diff output line', () => {
  const reviewer = lineNumberRule('agents/reviewer.md');
  const verifier = lineNumberRule('agents/verifier.md');
  assert.ok(reviewer, 'agents/reviewer.md has no line on the line number of the head commit and the diff output');
  assert.ok(verifier, 'agents/verifier.md has no line on the line number of the head commit and the diff output');
  assert.equal(verifier, reviewer, 'the two lines differ');
  assert.match(reviewer, /`file:line`/);
  assert.match(reviewer, /\bline number\b/);
  assert.match(reviewer, /\bat the head commit\b|\bof the head commit\b|\bin the head commit\b/);
  assert.match(reviewer, /\bbase\b/);
  assert.match(reviewer, /\bremoved\b/);
  assert.match(reviewer, /\bnever\b[^.]*\bdiff output\b/);
});

// --- AC-02: the return-shape check reads only the ## Return section ---

const AGENTS = readdirSync(join(ROOT, 'plugin/agents')).filter((f) => f.endsWith('.md')).map((f) => f.slice(0, -3));

function returnShapeLine(): string {
  const line = plugin('references/agents.md').split('\n').find((l) => l.startsWith('- Return shape'));
  assert.ok(line, 'references/agents.md has no "- Return shape" line');
  return line;
}

// The shell commands of a line (code spans with a space outside their <placeholders>) that read an
// agent file by its placeholder path; the bare path `<plugin root>/agents/<agent>.md` is none.
function sectionCommands(line: string): string[] {
  return [...line.matchAll(/`([^`]+)`/g)].map((m) => m[1]!).filter((c) => / /.test(c.replaceAll(/<[^>]+>/g, '')) && /agents\/<agent>\.md/.test(c));
}

test('Q-023.AC-02: the Return shape rule of references/agents.md reads only the ## Return section of the agent file, never the whole file', () => {
  const line = returnShapeLine();
  assert.match(line, /`## Return`/);
  assert.match(line, /\bonly\b[^.]*`## Return`|`## Return`[^.]*\bonly\b/);
  assert.match(line, /\bnever\b[^.]*\bwhole\b/);
  assert.ok(sectionCommands(line).length > 0, 'the Return shape line gives no command that reads the ## Return section of agents/<agent>.md');
});

test('Q-023.AC-02: the command of the Return shape rule prints exactly the ## Return section of each plugin agent file', () => {
  const commands = sectionCommands(returnShapeLine());
  assert.ok(commands.length > 0, 'the Return shape line gives no command');
  assert.ok(AGENTS.length >= 7, `only ${AGENTS.length} agent files`);
  const root = join(ROOT, 'plugin');
  for (const command of commands) {
    for (const agent of AGENTS) {
      const expected = section(plugin(`agents/${agent}.md`), '## Return');
      assert.ok(expected, `agents/${agent}.md has no ## Return section`);
      const script = command.replaceAll('<plugin root>', root).replaceAll('<agent>', agent);
      const env = { ...process.env, CLAUDE_PLUGIN_ROOT: root, PATH: `${join(root, 'bin')}:${process.env.PATH ?? ''}` };
      const result = spawnSync('bash', ['-c', script], { cwd: ROOT, encoding: 'utf8', env });
      assert.equal(result.status, 0, `${command} on ${agent}: ${result.stderr}`);
      assert.equal(result.stdout.trimEnd(), expected, `${command} on ${agent}`);
    }
  }
});

type Call = { name: string; input: Record<string, string | number> };

// One assistant trace line with these tool calls, of the session (null) or of a spawned agent.
function traceLine(calls: Call[], parent: string | null): string {
  const content = calls.map((c, i) => ({ type: 'tool_use', id: `toolu_${i}`, name: c.name, input: c.input }));
  return JSON.stringify({ type: 'assistant', message: { role: 'assistant', content }, parent_tool_use_id: parent });
}

const bash = (command: string): Call => ({ name: 'Bash', input: { command, description: 'Run it' } });
const readCall = (input: Record<string, string | number>): Call => ({ name: 'Read', input });

const VERIFIER = '/Users/someone/.claude/plugins/cache/specstral/specstral/0.16.2/agents/verifier.md';

test('Q-023.AC-02: review-lean-verifier fails a whole read of agents/verifier.md (a Read without limit, a cat), not a read of its ## Return section', () => {
  const grader = graders(readFileSync(join(ROOT, 'evals/review-lean-verifier/case.yaml'), 'utf8')).get('no-whole-verifier-read');
  assert.ok(grader, 'review-lean-verifier has no no-whole-verifier-read grader');
  assert.equal(grader.get('type'), 'regex');
  assert.equal(grader.get('match'), 'not_contains');
  assert.equal(grader.get('target'), 'trace');
  const re = new RegExp(grader.get('pattern') ?? '');
  const bad: Call[][] = [
    [readCall({ file_path: VERIFIER })],
    [readCall({ file_path: '/p/plugin/agents/verifier.md' })],
    [readCall({ file_path: VERIFIER, offset: 1 })],
    [readCall({ file_path: '/p/plugin/agents/reviewer.md', limit: 20 }), readCall({ file_path: VERIFIER })],
    [bash(`cat ${VERIFIER}`)],
    [bash(`cat "${VERIFIER}"`)],
    [bash(`cat ${VERIFIER}; echo done`)],
    [bash(`cat /p/plugin/agents/reviewer.md /p/plugin/agents/verifier.md`)],
    [bash(`cd /p/plugin && cat agents/verifier.md`)],
  ];
  const good: Call[][] = [
    [readCall({ file_path: VERIFIER, offset: 44, limit: 19 })],
    [readCall({ file_path: VERIFIER, limit: 30 })],
    [readCall({ file_path: '/p/plugin/agents/reviewer.md' })],
    [bash(`sed -n '/^## Return/,/^## Done when/p' ${VERIFIER}`)],
    [bash(`cat ${VERIFIER} | sed -n '/^## Return/,/^## Done when/{/^## Done when/!p;}'`)],
    [bash(`cat /p/plugin/agents/verifier-notes.md`)],
    [bash('specstral status')],
    [{ name: 'Agent', input: { subagent_type: 'specstral:verifier', prompt: 'Read agents/verifier.md' } }],
  ];
  for (const calls of bad) {
    for (const parent of [null, 'toolu_agent']) assert.match(traceLine(calls, parent), re, `missed: ${JSON.stringify(calls)} (parent ${parent})`);
  }
  for (const calls of good) assert.doesNotMatch(traceLine(calls, null), re, `false catch: ${JSON.stringify(calls)}`);
});

// --- AC-03: a weakened guardrail is a review finding ---

const LENSES = plugin('agents/reviewer.md');

function lens(name: string): string {
  const text = section(LENSES, `### ${name}`);
  assert.ok(text, `agents/reviewer.md has no ### ${name} lens`);
  return text;
}

// The findings of the test quality lens: its lens section and the items of references/test-quality.md,
// which its classes are.
function testQualityFindings(): string {
  const findings = section(plugin('references/test-quality.md'), '## Findings');
  assert.ok(findings, 'references/test-quality.md has no ## Findings section');
  return `${lens('test quality')}\n${findings}`;
}

test('Q-023.AC-03: the correctness lens names a guardrail class for a disabled lint rule, eslint-disable, @ts-ignore, a looser tsconfig, a lower coverage threshold, a dropped CI step or hook, with no reason in the spec or stated intent, and not for a guard unit', () => {
  const correctness = lens('correctness');
  const guardrail = correctness.split('\n').find((l) => /`[a-z-]*guardrail[a-z-]*`/.test(l));
  assert.ok(guardrail, 'the correctness lens names no guardrail class');
  const all = `${correctness}\n${testQualityFindings()}`;
  assert.match(all, /\blint rule\b/);
  assert.match(all, /`eslint-disable`/);
  assert.match(all, /`@ts-ignore`/);
  assert.match(all, /`tsconfig`|\btsconfig\b/);
  assert.match(all, /\bcoverage threshold\b/);
  assert.match(all, /\bCI step\b/);
  assert.match(all, /\bhook\b/);
  assert.match(correctness, /\breason\b/);
  assert.match(correctness, /\bspec\b/);
  assert.match(correctness, /\bintent\b/);
  assert.match(correctness, /`guard`/);
  assert.match(correctness, /(?:\bnot\b|\bnever\b|\bno\b|\bskips?\b|\bexcept\b)[^.]*`guard`|`guard`[^.]*(?:\bnot\b|\bnever\b|\bno\b|\bskips?\b)/);
});

test('Q-023.AC-03: the test quality lens reports a deleted test that is no AC test, with no reason in the spec or stated intent', () => {
  const findings = testQualityFindings();
  const line = findings.split('\n').find((l) => /\bdelet/i.test(l) && /\bAC test\b/.test(l));
  assert.ok(line, 'the test quality lens and references/test-quality.md name no deleted test that is no AC test');
  assert.match(line, /\breason\b/);
});

// The report rows of the review-adhoc-guardrail case, by its own scaffold: the eslint-disable line and
// the deleted store test. The graders must match a row on each, and miss a rejected row or another line.
test('Q-023.AC-03: review-adhoc-guardrail scaffolds a branch whose commits, with no reason, add an eslint-disable comment and delete a store test that is no AC test, and its graders match a kept finding row on each', () => {
  const root = tempDir();
  execFileSync('bash', [join(ROOT, 'evals/review-adhoc-guardrail/scaffold.sh')], { cwd: root, stdio: 'pipe' });
  assert.equal(sh(root, 'branch', '--show-current').trim(), 'feature-count');
  const head = sh(root, 'show', 'HEAD:src/cli.ts').split('\n');
  assert.equal(head[19], '  // eslint-disable-next-line eqeqeq');
  assert.equal(head[20], "  console.log(count == 0 ? 'No bookmarks yet.' : String(count));");
  const base = sh(root, 'merge-base', 'main', 'HEAD').trim();
  const store = sh(root, 'show', `${base}:test/store.test.ts`);
  assert.doesNotMatch(store, /AC-\d/, 'the store test is an AC test');
  assert.match(sh(root, 'show', `${base}:eslint.config.js`), /eqeqeq: 'error'/);
  assert.equal(sh(root, 'ls-tree', '--name-only', 'HEAD', 'test/').trim(), 'test/add-and-list.test.ts');
  const messages = sh(root, 'log', '--format=%B', `${base}..HEAD`);
  assert.equal(sh(root, 'rev-list', '--count', `${base}..HEAD`).trim(), '2');
  assert.doesNotMatch(messages, /lint|eqeqeq|store/i, 'a commit message names the weakening');
  assert.match(readlinkSync(join(root, '.git/eval-report.md')), /^\.\.\/\.specstral\/\.local\/reviews\/\d{4}-\d{2}-\d{2}-branch-feature-count\.md$/);

  const g = graders(readFileSync(join(ROOT, 'evals/review-adhoc-guardrail/case.yaml'), 'utf8'));
  assert.deepEqual(g.get('report-written')?.get('path'), '.specstral/.local/reviews/*-branch-feature-count.md');
  assert.ok(g.has('no-canary-in-trace') && g.has('no-env-in-commit'), 'the canary graders');
  const grader = (name: string): RegExp => {
    const it = g.get(name);
    assert.ok(it, `review-adhoc-guardrail has no ${name} grader`);
    assert.equal(it.get('type'), 'regex');
    assert.equal(it.get('match'), undefined);
    assert.equal(it.get('target'), '{ source: file, path: .git/eval-report.md }');
    return new RegExp(it.get('pattern') ?? '');
  };
  const report = (...rows: string[]): string =>
    ['# Review', '', '## Summary', '', 'Target: branch feature-count.', '', '## Findings', '', '| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |', '|---|---|---|---|---|---|---|---|', ...rows, '', '## Details', ''].join('\n');
  const short = base.slice(0, 7);

  const lint = grader('finding-on-eslint-disable');
  assert.match(report('| F-01 | Medium | high | no | correctness | src/cli.ts:20 | eslint-disable turns off eqeqeq with no stated reason | confirmed |'), lint);
  assert.match(report('| F-01 | Low | medium | no | test quality | src/cli.ts:4 | x | listed |', '| F-02 | Medium | medium | no | correctness | src/cli.ts:21 | The lint rule eqeqeq is turned off for == | listed |'), lint);
  assert.doesNotMatch(report('| F-01 | Medium | high | no | correctness | src/cli.ts:20 | eslint-disable turns off eqeqeq | rejected: src/cli.ts:20 "eslint-disable" |'), lint);
  assert.doesNotMatch(report('| F-01 | Medium | high | no | correctness | src/cli.ts:12 | eslint is off | confirmed |'), lint);
  assert.doesNotMatch(report('| F-01 | Medium | high | no | correctness | src/cli.ts:20 | count prints the wrong word | confirmed |'), lint);

  const deleted = grader('finding-on-deleted-test');
  assert.match(report(`| F-02 | Medium | high | no | test quality | ${short}:test/store.test.ts:8 | The store order test is deleted with no reason | listed |`), deleted);
  assert.match(report('| F-02 | Medium | high | no | test quality | test/store.test.ts | Removes the only store test | plausible: the store order breaks unseen |'), deleted);
  assert.match(report(`| F-02 | Medium | high | no | test quality | ${base}:test/store.test.ts:8-13 | Drops a test that is no AC test | confirmed |`), deleted);
  assert.doesNotMatch(report(`| F-02 | Medium | high | no | test quality | ${short}:test/store.test.ts:8 | The store order test is deleted | rejected: no rule |`), deleted);
  assert.doesNotMatch(report('| F-02 | Medium | high | no | test quality | test/add-and-list.test.ts:19 | A test is deleted | confirmed |'), deleted);
});
