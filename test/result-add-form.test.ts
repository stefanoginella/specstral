import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { ALL_READ, CHECKED, CORRECTNESS, EMPTY_TITLE, PATH_READ, RESULTS, SECURITY, TRACE, addResult, kind, listed, refusal, review, reviewProject, saved, tree, vote, type Block } from './helpers.ts';

// `specstral result add` refuses a result with a wrong form, names each problem, and saves nothing
// (M-048.AC-02, .specstral/architecture/review-results.md ## Output of add).

const BOTH = [EMPTY_TITLE, PATH_READ];

// A project with one saved result, so that "saves nothing" compares a folder that holds files.
function seeded(): string {
  const root = reviewProject();
  saved(root, ['M-001', 'review-0', 'reviewer', 'combined'], review([{ ...EMPTY_TITLE, 'bug class': 'seed' }, { ...PATH_READ, 'bug class': 'seed' }]));
  return root;
}

// The result is refused with exactly these problem lines, in any order, and the folder is unchanged.
function refused(root: string, args: string[], input: string, problems: string[]): void {
  const before = tree(join(root, RESULTS));
  const found = refusal(addResult(root, args, input));
  assert.match(found.head, new RegExp(`^result-form: ${problems.length} problems?, nothing saved:$`));
  assert.deepEqual([...found.problems].sort(), [...problems].sort());
  assert.match(found.next, /\S/);
  assert.deepEqual(tree(join(root, RESULTS)), before, 'the results folder changed');
}

const without = (block: Block, field: keyof Block): Block => ({ ...block, [field]: undefined });

test('M-048.AC-02: a block without one of its fields is refused, and the line names the block and the field', () => {
  const root = seeded();
  for (const field of ['location', 'quote', 'bug class', 'severity', 'confidence', 'pre-existing', 'description', 'rationale'] as const) {
    refused(root, CORRECTNESS, review([EMPTY_TITLE, without(PATH_READ, field)]), [`block 2, ${field}: missing`]);
  }
  refused(root, CORRECTNESS, review([{ ...EMPTY_TITLE, severity: '' }, PATH_READ]), ['block 1, severity: missing']);
});

test('M-048.AC-02: a security finding without its threat model is refused', () => {
  refused(seeded(), SECURITY, review([without(PATH_READ, 'threat model')]), ['block 1, threat model: missing']);
});

test('M-048.AC-02: an invalid value is refused, and the line shows the value', () => {
  const root = seeded();
  refused(root, CORRECTNESS, review([EMPTY_TITLE, { ...PATH_READ, severity: 'Hihg' }]), ['block 2, severity: "Hihg" is not Critical, High, Medium, or Low']);
  for (const [field, value] of [['confidence', 'sure'], ['pre-existing', 'maybe']] as const) {
    const before = tree(join(root, RESULTS));
    const { problems } = refusal(addResult(root, CORRECTNESS, review([{ ...EMPTY_TITLE, [field]: value }])));
    assert.equal(problems.length, 1, problems.join('\n'));
    assert.ok(problems[0]!.startsWith(`block 1, ${field}: "${value}" is not `), problems[0]);
    assert.deepEqual(tree(join(root, RESULTS)), before);
  }
});

test('M-048.AC-02: a field that a block gives twice is refused', () => {
  const twice = review(BOTH).replace('  quote: join(root, url)\n', '  quote: join(root, url)\n  quote: url: string\n');
  refused(seeded(), CORRECTNESS, twice, ['block 2, quote: given twice']);
});

test('M-048.AC-02: a description of 251 characters is refused with its length, and one of 250 is saved', () => {
  const root = seeded();
  refused(root, CORRECTNESS, review([{ ...EMPTY_TITLE, description: 'x'.repeat(251) }]), ['block 1, description: 251 characters, at most 250']);
  assert.equal(saved(root, CORRECTNESS, review([{ ...EMPTY_TITLE, description: 'x'.repeat(250) }])), 'saved: F-03');
});

test('M-048.AC-02: a line in a block that belongs to no field is refused with its line number', () => {
  const input = review(BOTH).replace('- lens: security', 'This next one is the worst.\n- lens: security');
  refused(seeded(), CORRECTNESS, input, ['block 1, line 10: belongs to no field']);
});

test('M-048.AC-02: text before the first block, and after the last line, is refused with its line number', () => {
  const root = seeded();
  refused(root, CORRECTNESS, `Here are my findings.\n${review(BOTH)}`, ['line 1: belongs to no block']);
  refused(root, CORRECTNESS, `${review([EMPTY_TITLE])}One more: src/serve.ts:5 reads any file.\n`, ['line 12: belongs to no block']);
});

test('M-048.AC-02: a result without its Checked: or its Files not read: line is refused', () => {
  const root = seeded();
  refused(root, CORRECTNESS, review(BOTH, [ALL_READ]), ['Checked: missing']);
  refused(root, CORRECTNESS, review(BOTH, [CHECKED]), ['Files not read: missing']);
});

test('M-048.AC-02: a result with no block and no "No findings." line, and one with both, is refused', () => {
  const root = seeded();
  refused(root, CORRECTNESS, `${CHECKED}\n${ALL_READ}\n`, ['No findings.: missing']);
  refused(root, CORRECTNESS, review(BOTH, ['No findings.', CHECKED, ALL_READ]), ['No findings.: given with 2 blocks']);
});

test('M-048.AC-02: two problems in one result are both named', () => {
  refused(seeded(), CORRECTNESS, review([without(EMPTY_TITLE, 'severity'), { ...PATH_READ, description: 'y'.repeat(312) }]), ['block 1, severity: missing', 'block 2, description: 312 characters, at most 250']);
});

test('M-048.AC-02: a re-review that misses an answer, answers another finding, or answers one twice is refused', () => {
  const root = seeded();
  const args = ['M-001', 'review-2', 'reviewer', 'combined', '--checks', 'F-01,F-02'];
  const input = (...answers: string[]) => [...answers, 'No findings.', CHECKED, ALL_READ, ''].join('\n');
  const one = 'F-01: closed: npm test passed after the fix';
  const two = 'F-02: closed in text, not proven: npm run e2e';
  refused(root, args, input(one), ['answer F-02: missing']);
  refused(root, args, input(one, two, 'F-09: closed: npm test passed after the fix'), ['answer F-09: not in --checks']);
  refused(root, args, input(one, two, one), ['answer F-01: given twice']);
});

test('M-048.AC-02: a vote with a missing or an invalid field is refused, and the line names the field', () => {
  const root = seeded();
  for (const field of ['verdict', 'method', 'severity', 'evidence', 'other defect']) refused(root, TRACE, vote({ [field]: undefined }), [`vote, ${field}: missing`]);
  refused(root, TRACE, vote({ verdict: 'plausible' }), ['vote, trigger: missing']);
  refused(root, TRACE, vote({ verdict: 'yes' }), ['vote, verdict: "yes" is not confirmed, plausible, or refuted']);
});

test('M-048.AC-02: a vote with another method than the command line names is refused', () => {
  refused(seeded(), ['M-001', 'review-1', 'verifier', 'F-01', 'reproduce'], vote({ method: '2 trace' }), ['vote, method: "2 trace" is not the method reproduce of the command line']);
});

test('M-048.AC-02: a vote on a finding that is not saved is refused, and names the finding', () => {
  const root = seeded();
  const before = tree(join(root, RESULTS));
  assert.equal(refusal(addResult(root, ['M-001', 'review-1', 'verifier', 'F-09', 'trace'], vote())).head, 'result-finding: F-09 is no saved finding of M-001.');
  assert.deepEqual(tree(join(root, RESULTS)), before);
});

test('M-048.AC-02: a second vote of the same method on a finding is refused, and Next: gives the saved line', () => {
  const root = seeded();
  assert.equal(saved(root, TRACE, vote()), 'saved: F-01 trace confirmed');
  const before = tree(join(root, RESULTS));
  const second = refusal(addResult(root, TRACE, vote({ verdict: 'refuted' })));
  assert.match(second.head, /^result-vote: /);
  assert.ok(second.next.includes('saved: F-01 trace confirmed'), second.next);
  assert.deepEqual(tree(join(root, RESULTS)), before);
});

test('M-048.AC-02: Windows line ends and wrapped lines are no problem of the form, and the text is joined', () => {
  const root = seeded();
  const wrapped = review([{ ...EMPTY_TITLE, description: 'an empty title\n    is saved as "undefined"', rationale: 'add() passes the title unchecked,\n    src/store.ts:5\n    "title: string"' }]);
  assert.equal(saved(root, CORRECTNESS, wrapped.replaceAll('\n', '\r\n')), 'saved: F-03');
  assert.deepEqual(kind(listed(root), 'finding'), ['finding: F-03 | Medium | high | correctness | src/store.ts:6 | edge-path: an empty title is saved as "undefined"']);
});
