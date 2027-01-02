import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CORRECTNESS, EMPTY_TITLE, SECURITY, addResult, kind, listed, refusal, review, reviewProject, saved } from './helpers.ts';

// What a finding that comes back keeps, beside its severity (M-048.AC-04, M-048 F-09, F-62,
// .specstral/architecture/review-results.md ## Numbers and findings that come back).

test('M-048.AC-04: a second report with confidence high raises the confidence in the list', () => {
  const root = reviewProject();
  const confidence = () => kind(listed(root), 'finding')[0]?.split(' | ')[2];
  saved(root, ['M-001', 'review-1', 'reviewer', 'combined'], review([{ ...EMPTY_TITLE, confidence: 'low' }]));
  saved(root, SECURITY, review([EMPTY_TITLE]));
  assert.equal(confidence(), 'high');
  saved(root, CORRECTNESS, review([{ ...EMPTY_TITLE, confidence: 'medium' }]));
  assert.equal(confidence(), 'high');
});

test('M-048.AC-04: a finding that was rejected for its quote keeps its number when it comes back with the same location and bug class', () => {
  const root = reviewProject();
  const twice = (fields = {}) => {
    const input = review([{ ...EMPTY_TITLE, quote: 'nope', ...fields }]);
    refusal(addResult(root, CORRECTNESS, input));
    return saved(root, CORRECTNESS, input);
  };
  assert.equal(twice(), 'saved: F-01');
  assert.equal(twice({ quote: 'not there either' }), 'again: F-01');
  assert.equal(twice({ 'bug class': 'naming' }), 'saved: F-02');
  assert.equal(twice({ location: 'src/store.ts:7' }), 'saved: F-03');
  // With a quote that is found, it is no rejected finding: a verifier must see it.
  assert.equal(saved(root, CORRECTNESS, review([EMPTY_TITLE])), 'saved: F-04');
});
