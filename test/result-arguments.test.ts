import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ALL_READ, CHECKED, CORRECTNESS, EMPTY_TITLE, RESULTS, ROOT, TRACE, addResult, refusal, review, reviewProject, run, saved } from './helpers.ts';

// The command lines of `specstral result`, and the lens names that it knows
// (.specstral/architecture/review-results.md ## Verb).

const LENSES = [...readFileSync(join(ROOT, 'plugin/agents/reviewer.md'), 'utf8').split('\n## Lenses\n')[1]!.split('\n## ')[0]!.matchAll(/^### (.+)$/gm)].map((m) => m[1]!);

test('M-048.AC-01: each lens name of the reviewer agent is a lens set of the command line and a lens of a finding', () => {
  const root = reviewProject();
  assert.ok(LENSES.length > 5, LENSES.join(', '));
  for (const [i, lens] of LENSES.entries()) {
    const block = { ...EMPTY_TITLE, lens, 'bug class': `class-${i}`, 'threat model': lens === 'security' ? 'a visitor; the port; none' : undefined };
    const result = addResult(root, ['M-001', 'review-1', 'reviewer', lens], review([block]));
    assert.equal(result.status, 0, result.stderr);
  }
});

test('M-048.AC-02: a lens that the reviewer agent does not have is refused in a finding, and the line shows it', () => {
  const root = reviewProject();
  const { head, problems } = refusal(addResult(root, CORRECTNESS, review([{ ...EMPTY_TITLE, lens: 'bugs' }])));
  assert.equal(head, 'result-form: 1 problem, nothing saved:');
  assert.equal(problems.length, 1);
  assert.match(problems[0]!, /^block 1, lens: "bugs" is not spec\/intent, /);
});

test('M-048.AC-02: a wrong command line is a usage error, shows no raw control character, and saves nothing', () => {
  const root = reviewProject();
  const wrong = [
    ['I-001', 'review-1', 'reviewer', 'combined'],
    ['M-001', 'Review 1', 'reviewer', 'combined'],
    ['M-001', '../review', 'reviewer', 'combined'],
    ['M-001', 'review-1', 'reviewer', 'bugs\n\u001b[31mred'],
    ['M-001', 'review-1', 'reviewer'],
    ['M-001', 'review-1', 'reviewer', 'combined', 'extra'],
    ['M-001', 'review-1', 'implementer', 'combined'],
    ['M-001', 'review-1', 'reviewer', 'combined', '--checks', 'F-01,F-2'],
    ['M-001', 'review-1', 'reviewer', 'combined', '--checks', ''],
    ['M-001', 'review-1', 'verifier', 'F-01'],
    ['M-001', 'review-1', 'verifier', '../F-01', 'trace'],
    ['M-001', 'review-1', 'verifier', 'F-01', '2 trace'],
    [...TRACE, 'extra'],
    [...TRACE, '--checks', 'F-01'],
  ];
  for (const args of wrong) {
    const result = addResult(root, args, review([EMPTY_TITLE]));
    assert.equal(result.status, 2, `${args.join(' ')}: ${result.stderr}`);
    assert.equal(result.stdout, '');
    assert.match(result.stderr, /^usage: [^\n\u001b]* Next: run specstral --help\.\nUsage:\n/);
  }
  assert.equal(existsSync(join(root, RESULTS)), false);
});

test('M-048.AC-01: a re-review can answer a finding that has no saved result', () => {
  const root = reviewProject();
  const answer = ['F-07: closed: npm test passed after the fix', CHECKED, ALL_READ, ''].join('\n');
  assert.equal(saved(root, ['M-001', 'review-2', 'reviewer', 'combined', '--checks', 'F-07'], answer), 'saved: no findings');
});

test('M-048.AC-05: a wrong command line of result list is a usage error', () => {
  const root = reviewProject();
  for (const args of [[], ['M-001'], ['I-001', 'review-1'], ['M-001', '../review'], ['M-001', 'review-1', 'extra'], ['M-001', 'review-1', '--checks', 'F-01']]) {
    const result = run(['result', 'list', ...args], root);
    assert.equal(result.status, 2, `${args.join(' ')}: ${result.stderr}`);
    assert.equal(result.stdout, '');
    assert.match(result.stderr, /^usage: /);
  }
});
