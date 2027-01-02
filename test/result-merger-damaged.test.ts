import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { CORRECTNESS, MERGER, RESULTS, SECURITY, addResult, defect, read, refusal, review, reviewProject, run, saved, tree, write } from './helpers.ts';

// A state.json whose groups do not fit its findings is damaged, because an ID from it becomes a file name
// (M-049.AC-04, .specstral/architecture/finding-groups.md ## State and files).

const FILE = `${RESULTS}/M-001/state.json`;

interface Crafted {
  results: { step: string; agent: string; groups?: unknown }[];
}
const merger = (state: Crafted) => state.results.find((r) => r.agent === 'merger')!;

// F-01 to F-04 come from review-1, which has the group F-01, F-02; F-05 is rejected for its quote there, and
// F-06 comes from review-2.
const CRAFTED: Record<string, (state: Crafted) => void> = {
  'an unknown finding': (s) => (merger(s).groups = [['F-01', 'F-99']]),
  'a path as a finding': (s) => (merger(s).groups = [['F-01', '../../../../planted']]),
  'a finding of another step': (s) => (merger(s).groups = [['F-01', 'F-06']]),
  'a finding that is rejected for its quote': (s) => (merger(s).groups = [['F-01', 'F-05']]),
  'fewer than 2 findings': (s) => (merger(s).groups = [['F-01']]),
  'a finding of another group': (s) => (merger(s).groups = [['F-01', 'F-02'], ['F-03', 'F-02']]),
  'no list of findings': (s) => (merger(s).groups = ['F-01, F-02']),
  'a second merger result of its step': (s) => void s.results.push({ ...merger(s), groups: [['F-03', 'F-04']] }),
};

test('M-049.AC-04: a state.json whose group does not fit the saved findings is refused as damaged by result list and result add, and nothing is written', () => {
  const root = reviewProject();
  const found = review([...[1, 2, 3, 4].map((n) => defect(`class-${n}`)), defect('class-5', { quote: 'Number(title)' })]);
  assert.equal(addResult(root, CORRECTNESS, found).status, 1);
  assert.equal(saved(root, CORRECTNESS, found), 'saved: F-01, F-02, F-03, F-04, F-05');
  assert.equal(saved(root, MERGER, 'group: F-02, F-01\n'), 'saved: F-01 with F-02');
  saved(root, ['M-001', 'review-2', 'reviewer', 'combined'], review([defect('class-6')]));
  const good = read(root, FILE);
  assert.deepEqual(merger(JSON.parse(good) as Crafted).groups, [['F-01', 'F-02']]);
  assert.equal(run(['result', 'list', 'M-001', 'review-1'], root).status, 0);
  for (const [name, craft] of Object.entries(CRAFTED)) {
    const state = JSON.parse(good) as Crafted;
    craft(state);
    write(root, FILE, JSON.stringify(state));
    const before = tree(join(root, '.specstral'));
    for (const result of [run(['result', 'list', 'M-001', 'review-1'], root), addResult(root, SECURITY, review([defect('class-1')]))]) {
      assert.ok(refusal(result).head.startsWith(`result-files: ${FILE} is damaged: `), `${name}: ${result.stderr}`);
      assert.doesNotMatch(result.stderr, /planted/, name);
    }
    assert.deepEqual(tree(join(root, '.specstral')), before, name);
  }
});
