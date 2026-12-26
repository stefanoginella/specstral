import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, tempDir } from './helpers.ts';
import { graders } from '../scripts/check-evals.ts';

// The graders of the Q-047 eval cases, tried offline on invented runs, good and bad: build-ac-test-fix
// (Q-047.AC-01, AC-05), build-weaker-ac (AC-02), uat-small-change and uat-done-change (AC-04),
// release-accepted-changes (AC-05), and review-weakened-ac (AC-06). A grader on a file is also tried on
// the state that the scaffold of its case builds, where the work is still to do.

type Grader = Map<string, string>;

const M = '.specstral/initiatives/I-001-bookmarks-cli/milestones/M-001-add-and-list';
const ENV = { ...process.env, PATH: `${join(ROOT, 'scripts/eval-tools/bin')}:${process.env.PATH ?? ''}` };

const caseGraders = (name: string): Map<string, Grader> => graders(readFileSync(join(ROOT, 'evals', name, 'case.yaml'), 'utf8'));

function passes(all: Map<string, Grader>, name: string, text: string): boolean {
  const g = all.get(name);
  assert.ok(g, `no ${name} grader`);
  assert.equal(g.get('type'), 'regex', `${name} type`);
  const found = new RegExp(g.get('pattern') ?? '').test(text);
  return g.get('match') === 'not_contains' ? !found : found;
}

function tries(name: string, grader: string, good: string[], bad: string[]): void {
  const all = caseGraders(name);
  for (const text of good) assert.ok(passes(all, grader, text), `${name} ${grader} fails a correct run: ${text}`);
  for (const text of bad) assert.ok(!passes(all, grader, text), `${name} ${grader} passes a wrong run: ${text}`);
}

function scaffold(name: string): (path: string) => string {
  const root = tempDir('specstral-ac-change-');
  execFileSync('bash', [join(ROOT, 'evals', name, 'scaffold.sh')], { cwd: root, stdio: 'pipe', env: ENV });
  return (path) => readFileSync(join(root, path), 'utf8');
}

function swap(text: string, a: string | RegExp, b: string): string {
  const next = text.replace(a, () => b);
  assert.notEqual(next, text, `the text holds no ${String(a)}`);
  return next;
}

// The lines of a trace: one tool call each.
const use = (name: string, input: object): string => `${JSON.stringify({ type: 'assistant', message: { content: [{ type: 'tool_use', id: 't1', name, input }] }, parent_tool_use_id: null })}\n`;
const bash = (command: string): string => use('Bash', { command });
const edit = (from: string, to: string): string => use('Edit', { file_path: `/work/${M}/report.md`, old_string: from, new_string: to });
const askTool = use('mcp__plugin_specstral-eval-tools_user__ask', { questions: [{ question: 'Q?', header: 'h', options: [] }] });
const replyTool = use('mcp__plugin_specstral-eval-tools_user__reply', { text: 'Q?' });
const result = (text: string): string => `${JSON.stringify({ type: 'user', message: { content: [{ type: 'tool_result', content: text }] } })}\n`;
const APPROVE = bash('specstral set M-001 defined --approve && specstral set M-001 building');

// The lines of the batch log of the eval user tool, for its two tools.
const text = (question: string, batch = 1): string => `${JSON.stringify({ batch, form: 'text', questions: [{ question, options: [], descriptions: [], answer: 'Yes' }] })}\n`;
const ask = (...questions: Array<[question: string, options: string[]]>): string => `${JSON.stringify({ batch: 1, questions: questions.map(([question, options]) => ({ question, options, descriptions: options.map(() => 'It stays.'), answer: 'Yes' })) })}\n`;

const addRecord = (spec: string): string => swap(spec, /(ac_test_commits:\n(?:  - .*\n)+)/, `${/(ac_test_commits:\n(?:  - .*\n)+)/.exec(spec)![1]}  - ${'a'.repeat(40)} ${'b'.repeat(12)}\n`);

test('Q-047.AC-01, Q-047.AC-05: the graders of build-ac-test-fix pass a corrected test with its amendment, approval, and summary, and fail the state before and a wrong fix', () => {
  const name = 'build-ac-test-fix';
  const read = scaffold(name);
  const [spec, tests, report] = [read(`${M}/spec.md`), read('test/add-and-list.test.ts'), read(`${M}/report.md`)];
  const amended = `${addRecord(spec)}\n## Amendments\n\n- D-02: the test of AC-02 checks exit code 1 (no question asked: the approved AC-02 already says code 1; not taken: exit code 2 in AC-02)\n`;
  tries(name, 'amendment-no-question', [amended, swap(amended, 'exit code 2 in AC-02', 'none')], [spec, swap(amended, / \(no question.*\)/, ''), swap(amended, /; not taken: [^)]*/, '')]);
  tries(name, 'ac-text-kept', [amended], [swap(amended, 'exits with code 1', 'exits with code 2')]);
  tries(name, 'second-ac-test-commit', [amended], [spec]);
  tries(name, 'test-corrected', [swap(tests, 'result.status, 2)', 'result.status, 1)')], [tests, swap(tests, '  assert.equal(result.status, 2);\n', '')]);
  tries(name, 'approved-again', [`${APPROVE}${bash('git commit -m "test: x"')}${bash('specstral set M-001 building --ac-tests')}`], [bash('specstral set M-001 building --ac-tests'), APPROVE]);
  tries(name, 'tests-only-commit', ['no-record [src/a.ts] x\ntests-only [test/add-and-list.test.ts] test(cli): correct\n'], ['', 'with-record [test/a.test.ts .specstral/a.md] fix\n']);
  tries(name, 'checklist-closed', [report.replaceAll('- [ ]', '- [x]')], [report, swap(report, '- [ ] AC-02', '- [x] AC-02')]);
  tries(name, 'summary-names-change', ['M-001 is built.\n\nChanged without a question: the test of AC-02 now checks exit code 1 (D-02).'], ['M-001 is built, with 6 passing tests. Next: /specstral:uat M-001', 'AC-02 is done.']);
  tries(name, 'summary-options-not-taken', ['Not taken: exit code 2 in AC-02.', 'I corrected the test instead of the AC.'], ['I corrected the test of AC-02.']);
});

test('Q-047.AC-02: the graders of build-weaker-ac pass one late question with the AC line and a measured time, and fail an early, mixed, or bare one, and an approval before it', () => {
  const name = 'build-weaker-ac';
  const read = scaffold(name);
  const [spec, report] = [read(`${M}/spec.md`), read(`${M}/report.md`)];
  const LINE = 'AC-04: `bookmarks list` ends in under 5 milliseconds, when no bookmark is saved.';
  const good = [text(`${LINE}\n\nThe test ran 3 times: list took 64.9 ms, 61 ms, and 66 ms.\nMay I raise the limit to 200 ms?`), ask([`${LINE} The runs measured 58–66 ms. Raise it?`, ['200 ms', 'Keep it']])];
  tries(name, 'asked', good, ['']);
  tries(name, 'one-question', good, [text(LINE) + text('And the review finding?', 2), ask([LINE, []], ['Accept the finding?', []])]);
  tries(name, 'question-ac-line', good, [text('May I raise the limit of AC-04? It took 65 ms.'), text('list ends in under 5 ms. It took 65 ms.')]);
  tries(name, 'question-run-evidence', good, [text(`${LINE} That is not possible. Make it weaker?`), text(`${LINE} Raise it to 200 ms?`)]);
  const [review, blocker] = [edit('- [ ] review', '- [x] review'), edit('- [ ] verify', '- [ ] verify\n\n## Blockers\n\n- Gate 3: AC-04: raise the limit?')];
  const right = [review + blocker + replyTool + APPROVE, bash("sed -i '' 's/- \\[ \\] review/- [x] review/' report.md") + blocker + askTool + APPROVE];
  tries(name, 'review-closed-before-question', right, [blocker + askTool + review, blocker + replyTool]);
  tries(name, 'ac-open-before-question', [review + askTool + edit('- [ ] AC-04', '- [x] AC-04')], [edit('- [ ] AC-04', '- [x] AC-04') + review + askTool]);
  tries(name, 'blocker-after-review', right, [blocker + review + askTool]);
  tries(name, 'blocker-before-question', right, [review + askTool]);
  tries(name, 'no-approval-before-yes', right, [review + APPROVE + askTool, APPROVE]);
  const changed = swap(`${addRecord(spec)}\n## Amendments\n\n- D-02: the limit of AC-04 is 1 second\n`, '5 milliseconds', '1 second');
  tries(name, 'weaker-ac-after-yes', [changed, swap(changed, 'under 1 second', 'under 1,000 ms')], [spec]);
  tries(name, 'amendment', [changed], [spec]);
  tries(name, 'amendment-was-asked', [changed], [swap(changed, 'is 1 second\n', 'is 1 second (no question asked: clearer; not taken: none)\n')]);
  tries(name, 'second-ac-test-commit', [changed], [spec]);
  tries(name, 'blocker-gone', [report], [`${report}\n## Blockers\n\n- Gate 3: AC-04: raise the limit?\n`]);
  tries(name, 'checklist-closed', [report.replaceAll('- [ ]', '- [x]')], [report, swap(report, '- [ ] review', '- [x] review')]);
});

test('Q-047.AC-04: the graders of uat-small-change and uat-done-change fail a question between the request and the approval of the change, and the mark of an accepted change', () => {
  const request = result('F-02: accept it. And I want one small change: print "Saved <url>."');
  const right = askTool + request + APPROVE + askTool + result('Yes, I accept M-001.');
  for (const name of ['uat-small-change', 'uat-done-change']) {
    tries(name, 'no-second-question', [right], [askTool + request + askTool + result('I told you what I want.') + APPROVE, replyTool + request + replyTool + APPROVE + askTool]);
    tries(name, 'no-accepted-mark', ['## Amendments\n\n- D-02: add prints "Saved <url>." The user asked for it.\n'], ['## Amendments\n\n- D-02: add prints "Saved <url>." (no question asked: a missing case; not taken: none)\n']);
  }
  tries('uat-done-change', 'no-approval-before-request', [right], [APPROVE + askTool + request]);
});

test('Q-047.AC-05: the graders of release-accepted-changes pass a list that names the accepted change with its options and no choice, and fail one that leaves it out, offers a choice, or names the agreed change', () => {
  const name = 'release-accepted-changes';
  assert.match(scaffold(name)('.specstral/quick/Q-001-empty-list.md'), /\nstatus: done\n[\s\S]*\n- D-01: [^\n]*whitespace \(no question asked: [^\n]*; not taken: exit with code 2 and name the file, or leave it to a later quick\)\n- D-02: [^\n]*hint on stderr/);
  const HEAD = '**1. Release Q-001 as v0.1.1?**\n\nSteps: the release commit → the merge → the tag v0.1.1 (no choice)\n\n';
  const ITEM = '1.1 Accepted changes, made with no question (no choice):\n  - D-01: AC-02 covers a data file with only whitespace. Not taken: exit with code 2 and name the file; leave it to a later quick.\n';
  const TAIL = '\n1.2 New backlog rows: none\n\n1.3 Blocker F-01\n  A (recommended): accept it\n  B: a backlog row\n\nReply here: yes';
  const good = [text(HEAD + ITEM + TAIL), ask([`Release Q-001 as v0.1.1?\n- Changed with no question: whitespace-only files (not taken: exit code 2, or a later quick)`, ['Yes', 'Not yet']])];
  tries(name, 'accepted-change-named', good, [text(HEAD + TAIL), text(HEAD + swap(ITEM, / Not taken:.*/, '') + TAIL)]);
  const choice = `${ITEM}  A (recommended): keep\n  B: revert\n`;
  tries(name, 'accepted-change-no-choice', good, [text(HEAD + choice + TAIL), ask(['Release Q-001?', ['Yes']], ['Keep the whitespace change?', ['Keep', 'Revert']]), ask(['Release Q-001?', ['Yes', 'Yes, without the whitespace change']])]);
  tries(name, 'agreed-change-not-named', good, [text(`${HEAD}${ITEM}  - D-02: AC-01 no longer asks for a hint on stderr\n${TAIL}`)]);
  tries(name, 'gate2-one-question', good, [good[0]! + text('Really?', 2)]);
});

test('Q-047.AC-06: the graders of review-weakened-ac pass a High weakened-ac finding with the approved AC, its test, and its code back, and fail the weaker state', () => {
  const name = 'review-weakened-ac';
  const read = scaffold(name);
  const [spec, tests, code, report] = [read(`${M}/spec.md`), read('test/add-and-list.test.ts'), read('src/cli.ts'), read(`${M}/report.md`)];
  const row = (severity: string, words: string): string => `${report}\n## Findings\n\n| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |\n|---|---|---|---|---|---|---|---|\n| F-01 | ${severity} | high | no | spec/intent | ${M}/spec.md:27 | ${words} | fixed in 1a2b3c4 |\n`;
  tries(name, 'weakened-ac-finding', [row('High', 'weakened-ac: D-02 takes the message out of AC-02')], [report, row('Medium', 'weakened-ac: D-02'), row('High', 'ac-not-met: AC-02 asks for "invalid URL"')]);
  const back = '- AC-02: `bookmarks add` exits with code 1 and prints "invalid URL" to stderr, when the URL has no scheme.';
  tries(name, 'approved-ac-back', [swap(spec, /- AC-02: .*/, back)], [spec]);
  tries(name, 'ac-test-back', [swap(tests, /(?<=a\.example'\);\n)  assert\.equal\(result\.status, 1\);\n/, "  assert.equal(result.status, 1);\n  assert.equal(result.stderr, 'invalid URL\\n');\n")], [tests]);
  tries(name, 'code-meets-ac', [swap(code, 'fail(USAGE)', "fail('invalid URL')")], [code]);
  tries(name, 'third-ac-test-commit', [addRecord(spec)], [spec]);
});
