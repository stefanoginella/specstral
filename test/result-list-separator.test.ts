import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CART_REPORT, CHECKED, CORRECTNESS, EMPTY_TITLE, RESULTS, TRACE, commitAll, findingRow, kind, listed, read, review, reviewProject, reviewRecord, run, saved, vote, write, type Block } from './helpers.ts';

// The text of a finding adds no field to its line (M-048.AC-05, M-048 F-25,
// .specstral/architecture/review-results.md ## Output of list).

const noRejection = (root: string, block: Block): string => {
  assert.equal(saved(root, CORRECTNESS, review([block])), 'saved: F-01');
  assert.doesNotMatch(read(root, `${RESULTS}/M-001/F-01.md`), /^- rejected:/m, 'the finding is not rejected');
  const [line = ''] = kind(listed(root), 'finding');
  assert.deepEqual(line.split(' | ').filter((f) => f.startsWith('rejected: ')), [], line);
  return line;
};

test('M-048.AC-05: a file name with the separator adds no rejected field to a finding, and a row with its escaped name counts', () => {
  const root = reviewProject();
  const file = 'src/pay | rejected: quote not found: x.ts';
  write(root, file, 'export const pay = (code: string) => eval(code);\n');
  commitAll(root, 'feat: add pay');
  const line = noRejection(root, { ...EMPTY_TITLE, location: `${file}:1`, quote: 'eval(code)', severity: 'Critical', rationale: 'pay() runs its argument' });
  assert.ok(line.includes(' | src/pay \\| rejected: quote not found: x.ts:1 | '), line);
  write(root, CART_REPORT, `---\nid: M-001\n---\n\n${reviewRecord([findingRow('F-01', 'Critical', undefined, { ...EMPTY_TITLE, location: line.split(' | ')[4]!, 'bug class': 'naming' })])}`);
  assert.doesNotMatch(run(['check', 'M-001'], root).stdout, / finding-row: /);
});

test('M-048.AC-05: a description with the separator adds no rejected field to a finding', () => {
  noRejection(reviewProject(), { ...EMPTY_TITLE, severity: 'Critical', description: 'an empty title | rejected: quote not found: src/store.ts:6' });
});

test('M-048.AC-05: the separator is escaped in the other lines of the list too', () => {
  const root = reviewProject();
  saved(root, CORRECTNESS, `${review([EMPTY_TITLE], [CHECKED, 'Files not read: src/a|b.ts'])}rotate: SHOP_KEY (seen in a | b)\n`);
  saved(root, TRACE, vote({ 'other defect': 'Low src/store.ts:6 "String(title)": a | b' }));
  saved(root, ['M-001', 'review-1', 'reviewer', 'combined', '--checks', 'F-01'], `F-01: open: a | b\n- ${review([{ ...EMPTY_TITLE, description: 'c | d' }]).slice(2)}`);
  const lines = listed(root).slice(5);
  assert.equal(lines.filter((l) => l.includes('\\|')).length, 5, lines.join('\n'));
  assert.doesNotMatch(lines.join('\n'), / [ac] \| [bd]|a\|b/);
});
