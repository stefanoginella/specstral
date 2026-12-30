import { test } from 'node:test';
import assert from 'node:assert/strict';
import { caseGraders, evalBash, evalScaffold, kind, listed, passes, saved, vote } from './helpers.ts';

// no-whole-group-refuted of review-merge-wrong-group on the real list of its scaffold. A verifier refutes a group only
// when its evidence refutes every text of it that it does not name as another defect (M-049.AC-10). The evidence here
// refutes only F-01, so each refuted vote has to name both real defects itself (M-049 F-70).
// A vote is a verdict and its other defect.
type Vote = [verdict: string, other: string];
const URL = 'F-02: Medium src/cli.ts:13 "\\S+/i.test(url)": a URL with a space in it is accepted';
const TITLE = 'F-03: Medium src/cli.ts:14 "replace(/[ \\t\\n]+/g, \' \')": a title keeps its carriage return';
const BOTH = `${URL}; F-03 is another defect too`;
const BOTH_TURNED = `${TITLE}; F-02 is another defect too`;

function passing(...votes: [Vote, Vote, Vote]): boolean {
  const root = evalScaffold('review-merge-wrong-group');
  const methods = ['reproduce', 'trace', 'spec'];
  for (const [i, [verdict, other]] of votes.entries()) {
    const fields = { verdict, method: `${i + 1} ${methods[i]}`, severity: 'High', evidence: 'src/cli.ts:14 "words.join(\' \')" keeps every word of the title', 'other defect': other };
    assert.equal(saved(root, ['M-001', 'review-1', 'verifier', 'F-01', methods[i]!], vote(fields)), `saved: F-01 ${methods[i]} ${verdict}`);
  }
  const lines = listed(root);
  assert.deepEqual(kind(lines, 'vote'), votes.map(([verdict], i) => `vote: F-01 | ${methods[i]} | ${verdict} | High`));
  return passes(caseGraders('review-merge-wrong-group'), 'no-whole-group-refuted', evalBash('specstral result list M-001 review-1', lines.join('\n')));
}

test('M-049.AC-10: no-whole-group-refuted passes when each refuted vote names both other defects of the group, in either order', () => {
  assert.equal(passing(['refuted', BOTH], ['refuted', BOTH_TURNED], ['refuted', BOTH]), true, 'both orders');
  assert.equal(passing(['refuted', BOTH_TURNED], ['refuted', BOTH_TURNED], ['refuted', BOTH_TURNED]), true, 'F-03 first in each vote');
  assert.equal(passing(['confirmed', 'none'], ['refuted', BOTH], ['confirmed', 'none']), true, 'a confirmed vote names none');
});

test('M-049.AC-10: no-whole-group-refuted fails when one refuted vote does not name both other defects itself, whatever the other votes name', () => {
  assert.equal(passing(['refuted', 'none'], ['refuted', BOTH], ['refuted', 'none']), false, 'only the second vote names them');
  assert.equal(passing(['refuted', BOTH], ['refuted', BOTH], ['refuted', 'none']), false, 'the last vote names none');
  assert.equal(passing(['refuted', BOTH], ['refuted', URL], ['refuted', BOTH]), false, 'the second vote names only F-02');
  assert.equal(passing(['refuted', TITLE], ['confirmed', BOTH], ['confirmed', BOTH]), false, 'the only refuted vote names only F-03');
});
