import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ALL_READ, CHECKED, CORRECTNESS, EMPTY_TITLE, RESULTS, TRACE, addResult, commitAll, kind, listed, read, refusal, review, reviewProject, saved, vote, write } from './helpers.ts';

// Lines of a result that are read in more than one way (M-048.AC-01, M-048 F-01, F-16, F-28,
// .specstral/architecture/review-results.md ## Verb).

// A line separator (U+2028, U+2029) in a field line is a character of its text.
for (const [name, sep] of [['U+2028', '\u2028'], ['U+2029', '\u2029']] as const) {
  test(`M-048.AC-01: a quote, a description, an answer, and a vote that hold ${name} are saved`, () => {
    const root = reviewProject();
    const line = `/*${sep}*/ eval(c);`;
    write(root, 'src/bad.ts', `const c = '';\n${line}\n`);
    commitAll(root);
    const finding = { ...EMPTY_TITLE, location: 'src/bad.ts:2', quote: line, rationale: 'eval runs the text' };
    assert.equal(saved(root, CORRECTNESS, review([finding])), 'saved: F-01');
    assert.equal(saved(root, CORRECTNESS, review([{ ...finding, description: `runs a${sep}b` }], [CHECKED, `Files not read: src/a${sep}b.ts`])), 'again: F-01');
    assert.equal(saved(root, TRACE, vote({ evidence: `src/bad.ts:2 "${line}" runs`, 'other defect': `Low src/bad.ts:2 "${line}": it${sep}runs` })), 'saved: F-01 trace confirmed');
    assert.equal(saved(root, ['M-001', 'review-2', 'reviewer', 'combined', '--checks', 'F-01'], `F-01: open: src/bad.ts:2 "${line}"\n${CHECKED}\n${ALL_READ}\nrotate: A${sep}B (seen in npm test)\n`), 'saved: no findings');
  });
}

test('M-048.AC-01: an indented rotate: line below the test text of a vote is listed, and one inside the test is a line of the test', () => {
  const root = reviewProject();
  saved(root, CORRECTNESS, review([EMPTY_TITLE]));
  const test = ['', '  const inner = `', '  rotate: INNER_KEY (seen in src/a.ts:1)', '  `;', '', '  rotate: SHOP_KEY (seen in src/a.ts:3)', '  rotate: MAIL_KEY (seen in npm test)'].join('\n');
  saved(root, TRACE, vote({ 'test path': 'test/a.test.ts', 'test result': 'red: 1 failing', 'test text': test }));
  assert.deepEqual(kind(listed(root), 'rotate'), ['rotate: SHOP_KEY (seen in src/a.ts:3)', 'rotate: MAIL_KEY (seen in npm test)']);
  const text = read(root, `${RESULTS}/M-001/F-01-review-1-trace.md`);
  assert.match(text, /rotate: INNER_KEY/);
  assert.doesNotMatch(text, /SHOP_KEY|MAIL_KEY/);
});

test('M-048.AC-02: --checks names an issue of a uat fix, and its answer is checked and listed like the one of a finding', () => {
  const root = reviewProject();
  const args = ['M-001', 'uat-1', 'reviewer', 'combined', '--checks', 'issue-1,F-04'];
  const answers = (...lines: string[]) => [...lines, CHECKED, ALL_READ, ''].join('\n');
  assert.deepEqual(refusal(addResult(root, args, answers('F-04: closed: npm test', 'issue-2: closed: npm test'))).problems.sort(), ['answer issue-1: missing', 'answer issue-2: not in --checks']);
  assert.deepEqual(refusal(addResult(root, args, answers('F-04: closed: npm test', 'issue-1: open: src/store.ts:6 "nope"'))).problems, ['answer issue-1: quote not found: src/store.ts:6']);
  assert.equal(saved(root, args, answers('issue-1: closed in text, not proven: npm run e2e', 'F-04: closed: npm test')), 'saved: no findings');
  assert.deepEqual(kind(listed(root, 'uat-1'), 'answer'), ['answer: issue-1 | closed in text, not proven: npm run e2e', 'answer: F-04 | closed: npm test']);
  for (const wrong of ['issue-0', 'issue-', 'issue-1x', 'bug-1']) assert.equal(addResult(root, [...args.slice(0, -1), wrong], answers()).status, 2, wrong);
});
