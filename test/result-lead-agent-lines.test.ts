import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ALL_READ, CHECKED, DOCS, buildResult, kind, leadResult, listed, review, reviewProject, saved } from './helpers.ts';

// The list of a review lead brings the seen credentials and the suggestions of the agents of its review, so a lead that
// lost them in a stop or a compaction hides none (M-053.AC-04, .specstral/architecture/review-lead.md ## List).

const lead = (root: string, step: string, fields = {}, rotate = '') => saved(root, ['M-001', step, 'review-lead'], `${leadResult(fields)}${rotate}`);
const lines = (root: string, step: string) => listed(root, step).filter((line) => /^(?:rotate|suggestion|folder): /.test(line)).map((line) => (line.startsWith('folder') ? 'folder' : line));

test('M-053.AC-04: the list of a lead has each rotate and suggestion line of the agents of its review once, after its own', () => {
  const root = reviewProject();
  saved(root, ['M-001', 'build-1', 'implementer'], `${buildResult({ extras: 'an extra of the build' })}rotate: BUILD_KEY (seen in src/build.ts:1)\n`);
  saved(root, DOCS, review([], [CHECKED, ALL_READ, 'rotate: PAYMENTS_KEY (seen in src/pay.ts:12)', 'rotate: MAIL_KEY (seen in src/mail.ts:3)']));
  saved(root, ['M-001', 'fix-1', 'implementer'], `${buildResult({ extras: ['a `--json` output', 'a shorter help text'] })}rotate: PAYMENTS_KEY (seen in src/pay.ts:12)\n`);
  saved(root, ['M-001', 'review-2', 'reviewer', 'docs'], review([]));
  lead(root, 'lead-1', { suggestions: 'a `--json` output' }, 'rotate: MAIL_KEY (seen in src/mail.ts:3)\n');
  const own = ['suggestion: a `--json` output', 'suggestion: a shorter help text', 'rotate: MAIL_KEY (seen in src/mail.ts:3)', 'rotate: PAYMENTS_KEY (seen in src/pay.ts:12)', 'folder'];
  assert.deepEqual(lines(root, 'lead-1'), own);

  // The next review has only its own lines, and a later result changes no list of an earlier lead.
  saved(root, ['M-001', 'review-3', 'reviewer', 'docs'], review([], [CHECKED, ALL_READ, 'rotate: SHOP_KEY (seen in src/shop.ts:2)']));
  lead(root, 'lead-2');
  assert.deepEqual(lines(root, 'lead-2'), ['rotate: SHOP_KEY (seen in src/shop.ts:2)', 'folder']);
  assert.deepEqual(lines(root, 'lead-1'), own);
});

test('M-053.AC-04: a lead that goes on after a stop shows the lines of the agents from before the stop', () => {
  const root = reviewProject();
  saved(root, DOCS, review([], [CHECKED, ALL_READ, 'rotate: PAYMENTS_KEY (seen in src/pay.ts:12)']));
  lead(root, 'lead-1', { result: 'stopped', 'to ask': 'AC-01: may the limit be 1 second?' });
  saved(root, ['M-001', 'review-2', 'reviewer', 'docs'], review([]));
  lead(root, 'lead-2');
  assert.deepEqual(kind(listed(root, 'lead-2'), 'rotate'), ['rotate: PAYMENTS_KEY (seen in src/pay.ts:12)']);
});

test('M-053.AC-04: the list of a lead has the lines of a fix agent that ran before the first reviewer of its review', () => {
  const fix = (root: string, step: string, key: string) => saved(root, ['M-001', step, 'implementer'], `${buildResult({ extras: `an extra of ${step}` })}rotate: ${key} (seen in src/pay.ts:12)\n`);
  const own = ['suggestion: an extra of fix-2', 'rotate: PAYMENTS_KEY (seen in src/pay.ts:12)', 'folder'];
  // The build review ended with a complete result, or the session closed it after a stop.
  for (const result of ['complete', 'stopped']) {
    const root = reviewProject();
    saved(root, DOCS, review([]));
    fix(root, 'fix-1', 'BUILD_KEY');
    saved(root, ['M-001', 'review-2', 'reviewer', 'docs'], review([]));
    lead(root, 'lead-1', result === 'complete' ? {} : { result, 'to ask': 'AC-01: may the limit be 1 second?' });
    fix(root, 'fix-2', 'PAYMENTS_KEY');
    if (result === 'complete') {
      // A lead that stops before its first reviewer has them too.
      lead(root, 'lead-2', { result: 'stopped', 'to ask': 'issue-1: keep it, or fix it?' });
      assert.deepEqual(lines(root, 'lead-2'), own);
    }
    saved(root, ['M-001', 'uat-1', 'reviewer', 'docs'], review([]));
    lead(root, 'lead-3');
    assert.deepEqual(lines(root, 'lead-3'), own);
  }
});
