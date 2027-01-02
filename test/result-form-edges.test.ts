import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ALL_READ, CHECKED, CORRECTNESS, EMPTY_TITLE, PATH_READ, TRACE, kind, listed, refusedForm, review, reviewProject, saved, seededResults, vote } from './helpers.ts';

// The rarer forms of a result: which are refused, and which are accepted (M-048.AC-02, M-048 F-53,
// .specstral/architecture/review-results.md ## Verb, ## Output of add).

test('M-048.AC-02: a rotate: line with no place is refused, for a reviewer and for a verifier', () => {
  const root = seededResults();
  const problem = ['rotate: "SHOP_TOKEN" is not <credential name> (seen in <file:line or command>)'];
  refusedForm(root, CORRECTNESS, `${review([EMPTY_TITLE])}rotate: SHOP_TOKEN\n`, problem);
  refusedForm(root, TRACE, `${vote()}rotate: SHOP_TOKEN\n`, problem);
});

test('M-048.AC-02: a last line that a result gives twice is refused', () => {
  const root = seededResults();
  refusedForm(root, CORRECTNESS, review([EMPTY_TITLE], [CHECKED, CHECKED, ALL_READ]), ['Checked: given twice']);
  refusedForm(root, CORRECTNESS, review([EMPTY_TITLE], [CHECKED, ALL_READ, 'Files not read: src/big.ts']), ['Files not read: given twice']);
});

test('M-048.AC-02: a field that a vote gives twice is refused', () => {
  refusedForm(seededResults(), TRACE, vote().replace('severity: Medium\n', 'severity: Medium\nseverity: Low\n'), ['vote, severity: given twice']);
});

test('M-048.AC-02: a vote with only a part of the test path, result, and text is refused, and each missing one is named', () => {
  const root = seededResults();
  const fields = { 'test path': 'test/empty-title.test.ts', 'test result': 'red: 1 failing: the title is "undefined"', 'test text': "\n  test('an empty title', () => {});" };
  for (const only of Object.keys(fields) as Array<keyof typeof fields>) {
    refusedForm(root, TRACE, vote({ [only]: fields[only] }), Object.keys(fields).filter((f) => f !== only).map((f) => `vote, ${f}: missing`));
  }
});

test('M-048.AC-02: one code fence around the whole result of a reviewer or of a verifier is accepted', () => {
  const root = reviewProject();
  assert.equal(saved(root, CORRECTNESS, `\`\`\`\n${review([EMPTY_TITLE, PATH_READ])}\`\`\`\n`), 'saved: F-01, F-02');
  assert.equal(saved(root, TRACE, `\`\`\`text\n${vote()}\`\`\`\n`), 'saved: F-01 trace confirmed');
  assert.deepEqual(kind(listed(root), 'not read'), []);
});
