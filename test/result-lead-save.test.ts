import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DOCS, LEAD, ROOT, addResult, block, defect, findingRow, kind, leadRecord, leadResult, listed, refusal, review, reviewProject, reviewQuick, saved } from './helpers.ts';

// `specstral result add <ID> <step> review-lead` saves the result of the agent that ran a review, and prints one line
// (M-053.AC-02, .specstral/architecture/review-lead.md ## Verb, ## Form).

const ASK = 'F-02: a lock file, or a retry for two writers at once?';
const stopped = (fields = {}) => leadResult({ result: 'stopped', 'to ask': ASK, ...fields });

test('M-053.AC-02: a complete result with nothing found is saved with three zeros', () => {
  const root = reviewProject();
  saved(root, DOCS, review([]));
  assert.equal(saved(root, LEAD, leadResult()), 'saved: review-lead lead-1, complete, fixed: 0, blockers: 0, to ask: 0');
});

test('M-053.AC-02: the line of a complete result counts the fixed findings and the blockers, and not the other entries', () => {
  const root = reviewProject();
  saved(root, DOCS, review([defect('class-1'), defect('class-2'), defect('class-3')]));
  saved(root, ['M-001', 'review-2', 'reviewer', 'docs'], review([]));
  leadRecord(root, [findingRow('F-01', 'Medium', undefined, defect('class-1')), findingRow('F-02', 'Medium', undefined, defect('class-2')), findingRow('F-03', 'Medium', 'blocker', defect('class-3'))], ['- F-03: open after fix round 2']);
  const result = leadResult({
    'skipped lenses': '\n  - performance: no loop\n  - UI/a11y: no UI',
    fixed: 'F-01, F-02',
    blockers: 'F-03: open after fix round 2',
    'AC changes': 'D-07: AC-02 also refuses an empty title',
    'not run': 'npm run e2e: no browser here',
    suggestions: '\n  - a `--json` output for list\n  - a dark page',
  });
  assert.equal(saved(root, LEAD, result), 'saved: review-lead lead-1, complete, fixed: 2, blockers: 1, to ask: 0');
});

test('M-053.AC-02: the line of a stopped result counts its points for the user', () => {
  const root = reviewProject();
  assert.equal(saved(root, LEAD, stopped()), 'saved: review-lead lead-1, stopped, fixed: 0, blockers: 0, to ask: 1');
  assert.equal(saved(root, ['M-001', 'lead-2', 'review-lead'], stopped({ 'to ask': `\n  - ${ASK}\n  - AC-02: may the limit be 1 second?`, blockers: 'Agent: reviewer (review-1): no result' })), 'saved: review-lead lead-2, stopped, fixed: 0, blockers: 1, to ask: 2');
});

test('M-053.AC-02: wrapped lines, Windows line ends, blank lines, and one code fence around the result are no problem, and a wrapped text is joined', () => {
  const root = reviewProject();
  const text = stopped({ 'to ask': '\n  - F-02: a lock file,\n    or a retry for two writers at once?', 'not run': 'npm run e2e:\n    no browser here' }).replace('not run:', '\n\nnot run:');
  assert.equal(saved(root, LEAD, `\`\`\`text\r\n${text.replaceAll('\n', '\r\n')}\`\`\`\r\n`), 'saved: review-lead lead-1, stopped, fixed: 0, blockers: 0, to ask: 1');
  const lines = listed(root, 'lead-1');
  assert.deepEqual(kind(lines, 'to ask'), [`to ask: ${ASK}`]);
  assert.deepEqual(kind(lines, 'not run'), ['not run: npm run e2e | no browser here']);
});

test('M-053.AC-02: a rotate: line after the fields is saved for the record', () => {
  const root = reviewProject();
  saved(root, LEAD, `${stopped()}rotate: SHOP_TOKEN (seen in src/config.ts:3)\n`);
  assert.deepEqual(kind(listed(root, 'lead-1'), 'rotate'), ['rotate: SHOP_TOKEN (seen in src/config.ts:3)']);
});

test('M-053.AC-02: the issues of a uat brief are a field that can be left out, with one entry per issue', () => {
  const root = reviewProject();
  assert.equal(saved(root, LEAD, stopped({ issues: '\n  - issue-1: fixed in 3c4d5e6 (red: 1 failing)\n  - issue-2: open' })), 'saved: review-lead lead-1, stopped, fixed: 0, blockers: 0, to ask: 1');
  assert.deepEqual(kind(listed(root, 'lead-1'), 'issue'), ['issue: issue-1 | fixed in 3c4d5e6 (red: 1 failing)', 'issue: issue-2 | open']);
});

test('M-053.AC-02: the result of a quick is saved under the ID of the quick, against the record of the quick', () => {
  const root = reviewProject();
  reviewQuick(root);
  saved(root, ['Q-001', 'review-1', 'reviewer', 'docs'], review([]));
  assert.equal(saved(root, ['Q-001', 'lead-1', 'review-lead'], leadResult()), 'saved: review-lead lead-1, complete, fixed: 0, blockers: 0, to ask: 0');
  assert.equal(kind(listed(root, 'lead-1', 'Q-001'), 'agent').length, 1);
});

test('M-053.AC-02: the example of ## Return in the agent file has the form that the command takes', () => {
  const section = readFileSync(join(ROOT, 'plugin/agents/review-lead.md'), 'utf8').split('\n## Return\n')[1] ?? '';
  const example = /\n```\n([\s\S]*?\n)```\n/.exec(section)?.[1];
  assert.ok(example, 'review-lead.md ## Return has no example');
  // The form is right, so only the review that no reviewer of this project ran is refused.
  assert.match(refusal(addResult(reviewProject(), LEAD, example)).head, /^result-review: /);
});

test('M-053.AC-02: an argument after the agent, and --checks, are usage errors, and save nothing', () => {
  const root = reviewProject();
  for (const extra of [['combined'], ['--checks', 'F-01']]) {
    const result = addResult(root, [...LEAD, ...extra], stopped());
    assert.equal(result.status, 2, result.stderr);
    assert.equal(result.stdout, '');
    assert.match(result.stderr, /^usage: (?!"review-lead" is no agent)/);
  }
  saved(root, LEAD, stopped());
  assert.equal(kind(listed(root, 'lead-1'), 'agent').length, 1);
});

test('M-053.AC-02: a block of a reviewer is no result of a review lead', () => {
  assert.match(refusal(addResult(reviewProject(), LEAD, `${block(defect('class-1'))}\n`)).head, /^result-form: /);
});
