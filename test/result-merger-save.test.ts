import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CORRECTNESS, MERGER, SECURITY, addResult, defect, kind, listed, review, reviewProject, reviewQuick, saved } from './helpers.ts';

// `specstral result add <ID> <step> merger` saves the groups of one step and prints them
// (M-049.AC-01, .specstral/architecture/finding-groups.md ## Verb).

// A project whose step review-1 saved one finding per severity: F-01, F-02, and so on.
function step(...severities: string[]): string {
  const root = reviewProject();
  saved(root, CORRECTNESS, review(severities.map((severity, i) => defect(`class-${i + 1}`, { severity }))));
  return root;
}

const M = 'Medium';

for (const [what, severities, input, line] of [
  ['of two findings of equal severity has the lower number as its main finding, in any order of the input', [M, M], ['group: F-02, F-01'], 'saved: F-01 with F-02'],
  ['of three findings has the one with the highest severity as its main finding', ['Low', 'High', M], ['group: F-01, F-02, F-03'], 'saved: F-02 with F-01, F-03'],
  ['puts Critical above High, and prints the other findings in the order of their numbers', ['High', M, 'Low', 'Critical'], ['group: F-03, F-04, F-02, F-01'], 'saved: F-04 with F-01, F-02, F-03'],
  ['of the highest severity twice has the lower one of these numbers as its main finding', ['Low', 'High', 'High'], ['group: F-03, F-02, F-01'], 'saved: F-02 with F-01, F-03'],
] as const) {
  test(`M-049.AC-01: a group ${what}`, () => {
    assert.equal(saved(step(...severities), MERGER, `${input.join('\n')}\n`), line);
  });
}

test('M-049.AC-01: two groups are printed in the order of their main findings, not of the input or of their lowest number', () => {
  // The main finding of F-01, F-03, F-05 is F-05.
  const root = step(M, M, M, M, 'High', M);
  assert.equal(saved(root, MERGER, 'group: F-03, F-05, F-01\ngroup: F-06, F-04\n'), 'saved: F-04 with F-06; F-05 with F-01, F-03');
});

test('M-049.AC-01: the severity that a later report of the step raised decides the main finding', () => {
  const root = step(M, M);
  assert.equal(saved(root, SECURITY, review([defect('class-2', { severity: 'High' })])), 'again: F-02');
  assert.equal(saved(root, MERGER, 'group: F-01, F-02\n'), 'saved: F-02 with F-01');
});

test('M-049.AC-01: "No groups." is saved as no groups', () => {
  assert.equal(saved(step(M, M), MERGER, 'No groups.\n'), 'saved: no groups');
});

for (const [what, input] of [
  ['Windows line ends', 'group: F-01, F-02\r\ngroup: F-03, F-04\r\n'],
  ['blank lines', '\n\ngroup: F-01, F-02\n\n\ngroup: F-03, F-04\n\n'],
  ['one code fence around the whole result', '```\ngroup: F-01, F-02\ngroup: F-03, F-04\n```\n'],
  ['a value in backticks as a whole', 'group: `F-01, F-02`\ngroup: `F-03, F-04`\n'],
] as const) {
  test(`M-049.AC-01: the form of the groups allows ${what}`, () => {
    assert.equal(saved(step(M, M, M, M), MERGER, input), 'saved: F-01 with F-02; F-03 with F-04');
  });
}

test('M-049.AC-01: "No groups." is also read with Windows line ends in a code fence', () => {
  assert.equal(saved(step(M, M), MERGER, '```text\r\nNo groups.\r\n```\r\n'), 'saved: no groups');
});

test('M-049.AC-01: the rotate: lines after the groups are saved, and result list prints them', () => {
  const root = step(M, M);
  assert.equal(saved(root, MERGER, 'group: F-01, F-02\nrotate: SHOP_TOKEN (seen in src/config.ts:3)\nrotate: MAIL_KEY (seen in npm test)\n'), 'saved: F-01 with F-02');
  assert.deepEqual(kind(listed(root), 'rotate'), ['rotate: SHOP_TOKEN (seen in src/config.ts:3)', 'rotate: MAIL_KEY (seen in npm test)']);
});

test('M-049.AC-01: the groups of a quick are saved', () => {
  const root = reviewProject();
  reviewQuick(root);
  saved(root, ['Q-001', 'review-1', 'reviewer', 'combined'], review([defect('class-1'), defect('class-2')]));
  assert.equal(saved(root, ['Q-001', 'review-1', 'merger'], 'group: F-01, F-02\n'), 'saved: F-01 with F-02');
});

test('M-049.AC-01: each step of a unit has groups of its own', () => {
  const root = step(M, M);
  saved(root, MERGER, 'group: F-01, F-02\n');
  saved(root, ['M-001', 'review-2', 'reviewer', 'combined'], review([defect('class-3'), defect('class-4')]));
  assert.equal(saved(root, ['M-001', 'review-2', 'merger'], 'group: F-03, F-04\n'), 'saved: F-03 with F-04');
});

test('M-049.AC-01: the merger takes no argument after its name and no --checks', () => {
  const root = step(M, M);
  for (const extra of [['F-01'], ['--checks', 'F-01']]) {
    const result = addResult(root, [...MERGER, ...extra], 'group: F-01, F-02\n');
    assert.equal(result.status, 2, result.stderr);
    assert.equal(result.stdout, '');
    assert.match(result.stderr, /^usage: /);
  }
  assert.equal(saved(root, MERGER, 'group: F-01, F-02\n'), 'saved: F-01 with F-02');
});
